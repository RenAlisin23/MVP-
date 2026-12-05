"""Servicio HTTP del modelo (solo librería estándar + lightgbm). Uso: py api.py [puerto] [host]"""
import io, json, sys
from urllib.parse import urlparse, parse_qs
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import numpy as np, pandas as pd, lightgbm as lgb
from preparar import preparar, faltantes, ORIGINALES

AQUI = Path(__file__).resolve().parent
META = json.loads((AQUI / "modelo" / "meta.json").read_text(encoding="utf-8"))
BOOSTER = lgb.Booster(model_file=str(AQUI / "modelo" / "lgbm.txt"))
FEATURES = META["features"]
MAX_BYTES = 60 * 1024 * 1024
NOMBRES = {
    "NROENT_DIR_CONSUMO_RCC_3M": "Entidades con deuda de consumo (3 meses)",
    "NROENT_TOT_RCC": "Entidades con las que tiene deuda",
    "NROENT_USO_TARJ_RCC": "Entidades donde usa tarjeta",
    "CRECIMIENTO_DEUDA": "Cuánto suele crecer su deuda frente a lo que debe",
    "PROM_INC_RCC_ULT60M": "Crecimiento promedio de su deuda (5 años)",
    "DESEMBOLSOS_POR_ANIO": "Créditos por año en el banco",
    "MTOUSO_TARJETA_RCC": "Monto usado en tarjetas",
    "TARJETA_INGRESO": "Uso de tarjeta frente a su ingreso",
    "TARJETA_SOBRE_DEUDA": "Peso de la tarjeta en su deuda",
    "DEUDA_FUERA": "Deuda en otros bancos",
    "SOW_ENT": "% de su deuda que está en el banco",
    "MESES_PENDIENTES_MAX": "Meses que le faltan de su crédito",
    "SALDO_SOBRE_DESEMBOLSADO": "Saldo pendiente frente a lo prestado",
    "SALDO_CONVENIO_PROM_RCC_ULT12M": "Deuda por convenio",
    "ENTIDADES_SALIDAS_3M": "Dejó de deber en otras entidades",
    "PEOR_ATRASO_RCC": "Peor atraso (días)",
    "ANTIGUEDAD_SF": "Antigüedad en el sistema (meses)",
    "RATIOSALDO_RCC_3M": "Cómo cambió su deuda en 3 meses",
    "INGRESO": "Ingreso", "EDAD": "Edad",
}


def segmento(p):
    return "alta" if p >= META["corte_alta"] else "media" if p >= META["corte_media"] else "baja"


def semaforo(d):
    """Capacidad de pago (regla propia): calificación SBS, peor atraso y cuota/ingreso."""
    cal, atraso, carga = d.PEOR_CALIFICACION_RCC_ULT12M, d.PEOR_ATRASO_RCC, d.CUOTA_INGRESO
    rojo = (cal >= 2) | (atraso > 30) | (carga > 0.5)
    ambar = (cal == 1) | (atraso > 8) | (carga > 0.3)
    return np.where(rojo, "Rojo", np.where(ambar, "Ámbar", "Verde"))


def ficha_crm(d):
    """Campos que la app espera, sacados de la cartera. Lo que la base no tiene va como 'Sin dato' o null."""
    monto = d.TICKET_PROMEDIO_DESEM_ENT_ULTTOTAL.fillna(d.INGRESO * 3).fillna(0).round(-2)
    plazo = (d.PLAZO_PROM_MESES_ENT / 6).round().clip(lower=1).mul(6).fillna(12)
    compra = (d.DEUDA_FUERA > 0) & (d.SOW_ENT < 50)
    num = lambda s: s.round(2).to_numpy()
    ficha = pd.DataFrame({
        "RUBRO_COMPRA_PRINCIPAL": "Consumo general",
        "PCT_COMPRAS_EN_CUOTAS": None,
        "TASA_ACTUAL_TARJETA_TEA": num(d.TASA_MAXIMA_ACTUAL_ENT),
        "TASA_OFERTA_PREFERENCIAL": num(d.TASA_MIN_ENT),  # su mejor tasa histórica en el banco
        "MONTO_PREAPROBADO_SOLES": monto.to_numpy(),
        "PLAZO_SUGERIDO_MESES": plazo.astype(int).to_numpy(),
        "PRODUCTO_SUGERIDO": np.where(compra, "Compra de Deuda", "Préstamo Personal"),
        "CONSULTAS_BURO_ULT15D": None,
        "PCT_CUOTAS_PAGADAS_ACTUAL": num(d.AVANCE_CUO_TOT),
        "CANAL_PREFERIDO": "Sin dato",
        "MEJOR_HORARIO_CONTACTO": "Sin dato",
        "SEMAFORO_CAPACIDAD_PAGO": semaforo(d),
    }, index=d.index)
    return ficha.astype(object).where(ficha.notna(), None)  # NaN no es JSON válido


def puntuar(crudo, n_factores=3, con_crm=False, explicar=None):
    """explicar=N: factores solo para los N de mayor probabilidad (pred_contrib es lo lento)."""
    df = preparar(crudo, META["categorias"])
    X = df[FEATURES]
    prob = BOOSTER.predict(X)
    filas = np.argsort(-prob)[:explicar] if explicar else np.arange(len(df))
    aporte = {}
    if n_factores and len(filas):  # contribución de cada variable (log-odds)
        aporte = dict(zip(filas, BOOSTER.predict(X.iloc[filas], pred_contrib=True)[:, :-1]))
    crm = ficha_crm(df).to_dict("records") if con_crm else None
    ids = crudo["ID_REGISTRO"].astype(str).tolist() if "ID_REGISTRO" in crudo else [str(i) for i in range(len(df))]
    salida = []
    for i in range(len(df)):
        a = aporte.get(i)
        top = np.argsort(-np.abs(a))[:n_factores] if a is not None else []
        salida.append({
            "ID_REGISTRO": ids[i],
            "probabilidad": round(float(prob[i]), 6),
            "segmento": segmento(prob[i]),
            "factores": [{"variable": FEATURES[j], "nombre": NOMBRES.get(FEATURES[j], FEATURES[j]),
                          "valor": None if pd.isna(X.iat[i, j]) else str(X.iat[i, j]),
                          "efecto": "sube" if a[j] > 0 else "baja",
                          "peso": round(float(a[j]), 4)} for j in top],
        })
        if con_crm:
            salida[-1]["crm"] = {"ID_REGISTRO": ids[i], **crm[i]}
    return salida


def resumen(salida):
    p = np.array([s["probabilidad"] for s in salida])
    return {"clientes": len(p), "esperados": round(float(p.sum()), 1),
            **{f"segmento_{k}": sum(s["segmento"] == k for s in salida) for k in ("alta", "media", "baja")}}


class Handler(BaseHTTPRequestHandler):
    def _enviar(self, codigo, cuerpo):
        datos = json.dumps(cuerpo, ensure_ascii=False, allow_nan=False).encode("utf-8")
        self.send_response(codigo)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Content-Length", str(len(datos)))
        self.end_headers()
        self.wfile.write(datos)

    def do_OPTIONS(self):
        self.send_response(204)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.end_headers()

    def do_GET(self):
        if self.path == "/salud":
            return self._enviar(200, {"ok": True, "version": META["version"]})
        if self.path == "/modelo":
            return self._enviar(200, {k: META[k] for k in ("version", "modelo", "validacion", "arboles")} |
                                {"columnas_requeridas": ORIGINALES})
        self._enviar(404, {"error": "ruta no existe"})

    def do_POST(self):
        largo = int(self.headers.get("Content-Length", 0))
        if largo > MAX_BYTES:
            return self._enviar(413, {"error": "archivo muy grande"})
        cuerpo = self.rfile.read(largo)
        url = urlparse(self.path)
        try:
            q = parse_qs(url.query)
            n = min(max(int(q.get("factores", ["3"])[0]), 0), 10)
            con_crm = q.get("crm", ["0"])[0] == "1"
            explicar = int(q["explicar"][0]) if "explicar" in q else None
            if url.path == "/predecir":
                datos = json.loads(cuerpo)
                filas = datos.get("clientes", datos) if isinstance(datos, dict) else datos
                crudo = pd.DataFrame(filas if isinstance(filas, list) else [filas])
            elif url.path == "/predecir-csv":
                crudo = pd.read_csv(io.BytesIO(cuerpo))
            else:
                return self._enviar(404, {"error": "ruta no existe"})
            falta = faltantes(crudo)
            if falta:
                return self._enviar(400, {"error": "faltan columnas", "columnas": falta})
            salida = sorted(puntuar(crudo, n, con_crm, explicar), key=lambda s: -s["probabilidad"])
            self._enviar(200, {"resumen": resumen(salida), "clientes": salida})
        except (ValueError, json.JSONDecodeError, pd.errors.ParserError) as e:
            self._enviar(400, {"error": str(e)})


if __name__ == "__main__":
    puerto = int(sys.argv[1]) if len(sys.argv) > 1 else 8000
    host = sys.argv[2] if len(sys.argv) > 2 else "127.0.0.1"
    print(f"modelo {META['version']}  ->  http://{host}:{puerto}")
    ThreadingHTTPServer((host, puerto), Handler).serve_forever()
