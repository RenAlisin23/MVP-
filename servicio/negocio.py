"""Reglas de negocio sobre la cartera preparada: ficha comercial de cada cliente y razones del puntaje."""
import numpy as np
import pandas as pd

UMBRAL_COMPRA_DEUDA_SOW = 50  # % de su deuda en el banco; por debajo, la mayor parte está en otros bancos
UMBRAL_FUGA_SOW = 20         # fuga: casi toda su deuda afuera...
UMBRAL_FUGA_CONSUMO = 2      # ...y créditos de consumo en 2+ entidades en los últimos 3 meses (~14 % de la cartera)


def _soles(v):
    return f"S/ {v:,.0f}".replace(",", " ")


# variable del modelo -> (tema, frase con el dato real del cliente). Un tema aparece una sola vez por cliente.
RAZONES = {
    "CRECIMIENTO_DEUDA": ("deuda", lambda d: "Su deuda en el sistema viene creciendo"),
    "PROM_INC_RCC_ULT60M": ("deuda", lambda d: "Su deuda en el sistema viene creciendo"),
    "RATIOSALDO_RCC_3M": ("deuda", lambda d: f"Su deuda {'subió' if d.RATIOSALDO_RCC_3M >= 100 else 'bajó'} "
                                             f"{abs(d.RATIOSALDO_RCC_3M - 100):.0f} % en 3 meses"),
    "NROENT_USO_TARJ_RCC": ("tarjeta_n", lambda d: f"Usa tarjeta en {d.NROENT_USO_TARJ_RCC:.0f} entidades"),
    "MTOUSO_TARJETA_RCC": ("tarjeta_monto", lambda d: f"Tiene {_soles(d.MTOUSO_TARJETA_RCC)} usados en tarjetas"),
    "TARJETA_INGRESO": ("tarjeta_monto", lambda d: f"Lo usado en tarjetas equivale a {d.TARJETA_INGRESO:.1f} veces su ingreso"),
    "TARJETA_SOBRE_DEUDA": ("tarjeta_monto", lambda d: f"Las tarjetas son el {100 * d.TARJETA_SOBRE_DEUDA:.0f} % de su deuda"),
    "NROENT_DIR_CONSUMO_RCC_3M": ("consumo", lambda d: f"Tuvo créditos de consumo en {d.NROENT_DIR_CONSUMO_RCC_3M:.0f} entidades (3 meses)"),
    "NROENT_TOT_RCC": ("entidades", lambda d: f"Tiene deuda en {d.NROENT_TOT_RCC:.0f} entidades"),
    "ENTIDADES_SALIDAS_3M": ("entidades", lambda d: f"Terminó de pagar en {d.ENTIDADES_SALIDAS_3M:.0f} entidades (3 meses)"),
    "DEUDA_FUERA": ("fuera", lambda d: f"Debe {_soles(d.DEUDA_FUERA)} en otros bancos"),
    "SOW_ENT": ("fuera", lambda d: f"El {d.SOW_ENT:.0f} % de su deuda está con el banco"),
    "DESEMBOLSOS_POR_ANIO": ("frecuencia", lambda d: f"Saca {d.DESEMBOLSOS_POR_ANIO:.1f} créditos al año con el banco"),
    "NRO_DESEMBOLSOS_ENT_ULT60M": ("frecuencia", lambda d: f"Sacó {d.NRO_DESEMBOLSOS_ENT_ULT60M:.0f} créditos con el banco en 5 años"),
    "MESES_PENDIENTES_MAX": ("credito", lambda d: f"Le faltan {d.MESES_PENDIENTES_MAX:.0f} meses de su crédito actual"),
    "AVANCE_CUO_TOT": ("credito", lambda d: f"Ya pagó el {d.AVANCE_CUO_TOT:.0f} % de sus cuotas"),
    "SALDO_SOBRE_DESEMBOLSADO": ("credito", lambda d: f"Le queda el {100 * d.SALDO_SOBRE_DESEMBOLSADO:.0f} % de su crédito por pagar"),
    "INGRESO": ("ingreso", lambda d: f"Ingreso de {_soles(d.INGRESO)} al mes"),
}


def razones(fila, aporte, features, n=3):
    """Frases de los n temas que más subieron el puntaje del cliente. fila: Serie preparada; aporte: log-odds por variable."""
    salida, temas = [], set()
    for j in np.argsort(-aporte):
        if aporte[j] <= 0 or len(salida) == n:
            break
        regla = RAZONES.get(features[j])
        if regla is None or regla[0] in temas or pd.isna(fila[features[j]]):
            continue
        temas.add(regla[0])
        salida.append(regla[1](fila))
    return salida


def semaforo(d):
    """Capacidad de pago: calificación SBS, peor atraso (días) y cuota estimada / ingreso."""
    cal, atraso, carga = d.PEOR_CALIFICACION_RCC_ULT12M, d.PEOR_ATRASO_RCC, d.CUOTA_INGRESO
    rojo = (cal >= 2) | (atraso > 30) | (carga > 0.5)
    ambar = (cal == 1) | (atraso > 8) | (carga > 0.3)
    return np.where(rojo, "Rojo", np.where(ambar, "Ámbar", "Verde"))


def perfil(d):
    return np.select(
        [d.NROENT_TOT_RCC >= 3, d.MTOUSO_TARJETA_RCC > 0, d.SOW_ENT >= 90],
        ["Multibanco", "Usuario de tarjeta", "Exclusivo del banco"], default="Tradicional")


def ficha(d):
    """Ficha comercial por cliente, solo con datos de la cartera. Vacíos -> None."""
    compra_deuda = (d.DEUDA_FUERA > 0) & (d.SOW_ENT < UMBRAL_COMPRA_DEUDA_SOW)
    fuga = (d.SOW_ENT < UMBRAL_FUGA_SOW) & (d.NROENT_DIR_CONSUMO_RCC_3M >= UMBRAL_FUGA_CONSUMO)
    f = pd.DataFrame({
        "PERFIL": perfil(d),
        "PRODUCTO_SUGERIDO": np.where(compra_deuda, "Compra de deuda", "Préstamo personal"),
        "MONTO_SUGERIDO": d.TICKET_PROMEDIO_DESEM_ENT_ULTTOTAL.fillna(d.INGRESO * 3).round(-2),
        "PLAZO_SUGERIDO_MESES": (d.PLAZO_PROM_MESES_ENT / 6).round().clip(lower=1).mul(6).fillna(12),
        "TASA_OFERTA": d.TASA_MIN_ENT.round(2),               # su mejor tasa histórica en el banco
        "TASA_ACTUAL": d.TASA_MAXIMA_ACTUAL_ENT.round(2),
        "INGRESO": d.INGRESO.round(0),
        "DEUDA_TOTAL": d.SALCAP_TOT_RCC.round(0),
        "DEUDA_OTROS_BANCOS": d.DEUDA_FUERA.round(0),
        "PCT_DEUDA_BANCO": d.SOW_ENT.round(1),
        "PCT_CUOTAS_PAGADAS": d.AVANCE_CUO_TOT.round(1),
        "ENTIDADES": d.NROENT_TOT_RCC,
        "SEMAFORO": semaforo(d),
        "ALERTA_FUGA": fuga.to_numpy(),
    }, index=d.index)
    return f.astype(object).where(f.notna(), None)  # NaN no es JSON válido


if __name__ == "__main__":  # autocomprobación de reglas
    d = pd.DataFrame({"RATIOSALDO_RCC_3M": [120.0], "NROENT_USO_TARJ_RCC": [4], "DEUDA_FUERA": [12300.0],
                      "SOW_ENT": [30.0]}).iloc[0]
    feats = ["RATIOSALDO_RCC_3M", "NROENT_USO_TARJ_RCC", "DEUDA_FUERA", "SOW_ENT"]
    r = razones(d, np.array([0.5, 0.3, -0.2, 0.1]), feats)
    assert r == ["Su deuda subió 20 % en 3 meses", "Usa tarjeta en 4 entidades", "El 30 % de su deuda está con el banco"], r
    print("ok", r)
