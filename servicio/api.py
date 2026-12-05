"""Servicio HTTP del modelo (librería estándar + lightgbm). Uso: py api.py [puerto] [host]

POST /cartera    CSV del mes (columnas del reto) -> {corte, resumen, columnas, filas}: ficha + probabilidad, ordenados
POST /razones    {"corte": "...", "ids": [...]}  -> {"razones": {id: [frases]}}  (se calcula solo para esos ids)
POST /predecir   JSON {"clientes": [...]}        -> igual que /cartera, con razones incluidas (pocos clientes)
GET  /contactos   historial de contactos;  POST /contactos {"cliente","canal","resultado","nota"} agrega uno
POST /demo        cartera de demostración (datos/demo.csv), misma respuesta que /cartera
POST /contactos/anular {"id"}  marca un registro equivocado como anulado (no se borra)
POST /agente     {"pregunta", "cliente", "razones", "historial"} -> {"respuesta"}  (Claude Code de esta PC)
GET  /salud, /modelo
"""
import io, json, sys, threading, uuid
from collections import OrderedDict
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import numpy as np, pandas as pd, lightgbm as lgb
from preparar import preparar, faltantes, ORIGINALES
import agente, contactos, negocio

AQUI = Path(__file__).resolve().parent
META = json.loads((AQUI / "modelo" / "meta.json").read_text(encoding="utf-8"))
BOOSTER = lgb.Booster(model_file=str(AQUI / "modelo" / "lgbm.txt"))
FEATURES = META["features"]
MAX_BYTES = 60 * 1024 * 1024
DEMO = AQUI / "datos" / "demo.csv"  # muestra de clientes para la demostración (fuera de git)
MAX_IDS = 500
CORTES_EN_MEMORIA = 2  # shortcut: cortes en RAM del proceso; con varios servidores o reinicios, pasar a Redis/disco

_cortes, _candado = OrderedDict(), threading.Lock()


def segmento(p):
    return np.where(p >= META["corte_alta"], "alta", np.where(p >= META["corte_media"], "media", "baja"))


def puntuar(crudo):
    df = preparar(crudo, META["categorias"])
    df.index = crudo["ID_REGISTRO"].astype(str).to_numpy()
    prob = BOOSTER.predict(df[FEATURES])
    clientes = negocio.ficha(df)
    clientes.insert(0, "SEGMENTO", segmento(prob))
    clientes.insert(0, "PROBABILIDAD", prob.round(6))
    clientes.insert(0, "ID_REGISTRO", df.index)
    return df, clientes.sort_values("PROBABILIDAD", ascending=False)


def calcular_razones(df, ids):
    filas = df.loc[ids]
    aporte = BOOSTER.predict(filas[FEATURES], pred_contrib=True)[:, :-1]
    return {i: negocio.razones(filas.iloc[k], aporte[k], FEATURES) for k, i in enumerate(ids)}


def resumen(clientes):
    seg = clientes.SEGMENTO.value_counts()
    return {"clientes": len(clientes), "esperados": round(float(clientes.PROBABILIDAD.sum()), 1),
            **{f"segmento_{k}": int(seg.get(k, 0)) for k in ("alta", "media", "baja")}}


def guardar_corte(df):
    corte = uuid.uuid4().hex[:12]
    with _candado:
        _cortes[corte] = df
        while len(_cortes) > CORTES_EN_MEMORIA:
            _cortes.popitem(last=False)
    return corte


def leer_csv(cuerpo):
    """CSV con comas y punto decimal, o el de Excel en español (punto y coma y coma decimal); UTF-8 o Windows-1252."""
    try:
        texto = cuerpo.decode("utf-8-sig")
    except UnicodeDecodeError:
        texto = cuerpo.decode("cp1252")
    encabezado = texto.split("\n", 1)[0]
    excel = encabezado.count(";") > encabezado.count(",")
    return pd.read_csv(io.StringIO(texto), sep=";" if excel else ",", decimal="," if excel else ".",
                       dtype={"ID_REGISTRO": str})


def leer_tabla(ruta, cuerpo):
    if ruta == "/cartera":
        return leer_csv(cuerpo)
    datos = json.loads(cuerpo)
    filas = datos.get("clientes", datos) if isinstance(datos, dict) else datos
    return pd.DataFrame(filas if isinstance(filas, list) else [filas])


class Handler(BaseHTTPRequestHandler):
    def _enviar(self, codigo, cuerpo):
        datos = json.dumps(cuerpo, ensure_ascii=False, allow_nan=False, separators=(",", ":")).encode("utf-8")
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
            return self._enviar(200, {"ok": True, "version": META["version"], "agente": agente.disponible()})
        if self.path == "/contactos":
            return self._enviar(200, {"contactos": contactos.listar()})
        if self.path == "/modelo":
            return self._enviar(200, {k: META[k] for k in ("version", "modelo", "validacion", "arboles")} |
                                {"columnas_requeridas": ORIGINALES})
        self._enviar(404, {"error": "ruta no existe"})

    def do_POST(self):
        largo = int(self.headers.get("Content-Length", 0))
        if largo > MAX_BYTES:
            return self._enviar(413, {"error": "archivo muy grande"})
        cuerpo = self.rfile.read(largo)
        ruta = self.path.split("?")[0]
        try:
            if ruta == "/razones":
                pedido = json.loads(cuerpo)
                ids = [str(i) for i in pedido.get("ids", [])][:MAX_IDS]
                with _candado:
                    df = _cortes.get(pedido.get("corte"))
                if df is None:
                    return self._enviar(404, {"error": "la cartera ya no está en memoria; vuelve a subirla"})
                ids = [i for i in ids if i in df.index]
                return self._enviar(200, {"razones": calcular_razones(df, ids) if ids else {}})
            if ruta == "/contactos/anular":
                return self._enviar(200, contactos.anular(json.loads(cuerpo).get("id")))
            if ruta == "/agente":
                p = json.loads(cuerpo)
                if not isinstance(p.get("cliente"), dict):
                    return self._enviar(400, {"error": "falta la ficha del cliente"})
                try:
                    texto = agente.responder(p.get("pregunta"), p["cliente"], p.get("razones") or [], p.get("historial") or [])
                except RuntimeError as e:
                    return self._enviar(503, {"error": str(e)})
                return self._enviar(200, {"respuesta": texto})
            if ruta == "/contactos":
                pedido = json.loads(cuerpo)
                return self._enviar(201, contactos.registrar(pedido.get("cliente"), pedido.get("canal"),
                                                             pedido.get("resultado"), pedido.get("nota", "")))
            if ruta == "/demo":
                if not DEMO.exists():
                    return self._enviar(404, {"error": "no hay datos de demostración en este servicio"})
                ruta, cuerpo = "/cartera", DEMO.read_bytes()
            if ruta not in ("/cartera", "/predecir"):
                return self._enviar(404, {"error": "ruta no existe"})
            crudo = leer_tabla(ruta, cuerpo)
            falta = faltantes(crudo) + ([] if "ID_REGISTRO" in crudo else ["ID_REGISTRO"])
            if falta:
                return self._enviar(400, {"error": "faltan columnas", "columnas": falta})
            if crudo.ID_REGISTRO.astype(str).duplicated().any():
                return self._enviar(400, {"error": "hay ID_REGISTRO repetidos"})
            df, clientes = puntuar(crudo)
            if ruta == "/predecir":
                filas = clientes.to_dict("records")
                rz = calcular_razones(df, list(clientes.ID_REGISTRO))
                for f in filas:
                    f["RAZONES"] = rz[f["ID_REGISTRO"]]
                return self._enviar(200, {"resumen": resumen(clientes), "clientes": filas})
            # en columnas: 68 mil clientes como registros pesan ~3 veces más
            self._enviar(200, {"corte": guardar_corte(df), "resumen": resumen(clientes),
                               "columnas": list(clientes.columns), "filas": clientes.to_numpy().tolist()})
        except KeyError as e:
            self._enviar(404 if ruta == "/contactos/anular" else 400, {"error": str(e).strip("'")})
        except (ValueError, TypeError, json.JSONDecodeError, pd.errors.ParserError) as e:
            self._enviar(400, {"error": str(e)})


if __name__ == "__main__":
    puerto = int(sys.argv[1]) if len(sys.argv) > 1 else 8000
    host = sys.argv[2] if len(sys.argv) > 2 else "127.0.0.1"
    print(f"modelo {META['version']}  ->  http://{host}:{puerto}")
    ThreadingHTTPServer((host, puerto), Handler).serve_forever()
