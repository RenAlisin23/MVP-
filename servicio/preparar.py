"""Mismo procesamiento del 01 (secciones 3, 3b, 4 y 4b) para datos nuevos de un solo mes.
No incluye la historia del cliente (sección 5): necesita meses anteriores."""
import numpy as np
import pandas as pd

ORIGINALES = [
    "MESES_PENDIENTES_MAX", "AVANCE_MONTO_MAX", "NRO_CUO_PAG_MIN", "MESES_VIG_CREORI_MIN", "AVANCE_CUO_TOT",
    "ANTIGUEDAD_PRIMER_DESEM_ENT", "NRO_MESES_ACTIVO_ENT_ULT60M", "PEOR_CALIFICACION_RCC_ULT12M", "ANTIGUEDAD_SF",
    "MONTO_DESEMBOLSADO_ENT", "TASA_MIN_ENT", "PLAZO_PROM_MESES_ENT", "TASA_MAX_ENT", "SALDO_STDDEV_ENT_ULT6M",
    "SALDO_STDDEV_ENT_ULT12M", "SALDO_STDDEV_ENT_ULT24M", "SALDO_STDDEV_ENT_ULT60M", "SALDO_COEF_VAR_ENT_ULT6M",
    "SALDO_COEF_VAR_ENT_ULT12M", "SALDO_COEF_VAR_ENT_ULT24M", "SALDO_COEF_VAR_ENT_ULTTOTAL",
    "TICKET_PROMEDIO_DESEM_ENT_ULTTOTAL", "NRO_DESEMBOLSOS_ENT_ULT60M", "NRO_PRODUCTOS_ENT_ULTTOTAL",
    "NRO_CREDITOS_ACTUAL_ENT", "PLAZO_MESES_MIN_ORI", "SALDO_VIGENTE", "TASA_MAXIMA_ACTUAL_ENT",
    "NROENT_USO_TARJ_RCC", "NROENT_TOT_RCC", "SOW_ENT", "SALCAP_TOT_RCC", "NROENT_DIR_CONSUMO_RCC_3M",
    "MTOUSO_TARJETA_RCC", "RATIOSALDO_RCC_3M", "PEOR_ATRASO_RCC", "SALDO_CMAC_ENTRE_SALDOTOT",
    "SALDO_CMAC_ENTRE_SALDOTOT_3M", "PROM_INC_RCC_ULT60M", "INGRESO", "GENERO", "EDAD", "ESTADO_CIVIL",
    "TIPO_VIVIENDA", "NIVEL_EDUCATIVO", "SALDO_CONVENIO_PROM_RCC_ULT12M", "SALDO_CONSUMO_PROM_RCC_ULT3M",
]
CATEGORICAS = ["GENERO", "ESTADO_CIVIL", "TIPO_VIVIENDA", "NIVEL_EDUCATIVO"]
PORCENTAJES = ["AVANCE_MONTO_MAX", "AVANCE_CUO_TOT", "SOW_ENT", "SALDO_CMAC_ENTRE_SALDOTOT",
               "SALDO_CMAC_ENTRE_SALDOTOT_3M"]
RATIOS = {
    "DEUDA_INGRESO": ("SALCAP_TOT_RCC", "INGRESO"),
    "SALDO_INGRESO": ("SALDO_VIGENTE", "INGRESO"),
    "SALDO_SOBRE_DESEMBOLSADO": ("SALDO_VIGENTE", "MONTO_DESEMBOLSADO_ENT"),
    "TARJETA_SOBRE_DEUDA": ("MTOUSO_TARJETA_RCC", "SALCAP_TOT_RCC"),
    "CONSUMO_SOBRE_DEUDA": ("SALDO_CONSUMO_PROM_RCC_ULT3M", "SALCAP_TOT_RCC"),
    "TICKET_SOBRE_INGRESO": ("TICKET_PROMEDIO_DESEM_ENT_ULTTOTAL", "INGRESO"),
    "CUOTAS_FALTANTES_RATIO": ("MESES_PENDIENTES_MAX", "PLAZO_MESES_MIN_ORI"),
}


def dividir(a, b):
    return (a / b).replace([np.inf, -np.inf], np.nan)


def faltantes(df):
    df = df.rename(columns={c: c.replace("Ü", "U") for c in df.columns})
    return [c for c in ORIGINALES if c not in df.columns]


def preparar(crudo, categorias):
    """crudo: columnas originales del concurso. categorias: {columna: [categorías del entrenamiento]}."""
    df = crudo.rename(columns={c: c.replace("Ü", "U") for c in crudo.columns}).copy()
    falta = [c for c in ORIGINALES if c not in df.columns]
    if falta:
        raise ValueError(f"faltan columnas: {falta}")
    num = [c for c in ORIGINALES if c not in CATEGORICAS + ["PEOR_CALIFICACION_RCC_ULT12M"]]
    df[num] = df[num].apply(pd.to_numeric, errors="coerce")

    # 3. limpieza
    df.loc[df.AVANCE_MONTO_MAX < 0, "AVANCE_MONTO_MAX"] = np.nan
    df["PLAZO_MESES_MIN_ORI"] = df.PLAZO_MESES_MIN_ORI / 30.4375
    cal = df.PEOR_CALIFICACION_RCC_ULT12M.astype(str).str.split(".").str[0]
    cal = pd.to_numeric(cal, errors="coerce")
    df["PEOR_CALIFICACION_RCC_ULT12M"] = cal.where(cal < 8)
    for c in CATEGORICAS:
        df[c] = pd.Categorical(df[c], categories=categorias[c])  # categoría nueva -> nulo

    # 3b. imposibles y señales
    for c in PORCENTAJES:
        df.loc[~df[c].between(0, 100) & df[c].notna(), c] = np.nan
    df.loc[df.PEOR_ATRASO_RCC > df.ANTIGUEDAD_SF * 30.4375 + 31, "PEOR_ATRASO_RCC"] = np.nan
    df.loc[df.PLAZO_MESES_MIN_ORI <= 0, "PLAZO_MESES_MIN_ORI"] = np.nan
    df["ENTIDADES_SALIDAS_3M"] = (df.NROENT_DIR_CONSUMO_RCC_3M - df.NROENT_TOT_RCC).clip(lower=0)
    df["PRIMER_DESEM_ANTES_SF"] = (df.ANTIGUEDAD_PRIMER_DESEM_ENT > df.ANTIGUEDAD_SF + 1).astype(int)
    df["NULOS_N"] = df[ORIGINALES].isna().sum(axis=1)

    # 4. ratios y 4b. comportamiento
    for nuevo, (a, b) in RATIOS.items():
        df[nuevo] = dividir(df[a], df[b])
    df["DESEMBOLSOS_POR_ANIO"] = dividir(df.NRO_DESEMBOLSOS_ENT_ULT60M,
                                         np.minimum(60, df.ANTIGUEDAD_PRIMER_DESEM_ENT)) * 12
    df["SALDO_SOBRE_TICKET"] = dividir(df.SALDO_VIGENTE, df.TICKET_PROMEDIO_DESEM_ENT_ULTTOTAL)
    df["CUOTA_ESTIMADA"] = dividir(df.SALDO_VIGENTE, df.MESES_PENDIENTES_MAX)
    df["CUOTA_INGRESO"] = dividir(df.CUOTA_ESTIMADA, df.INGRESO)
    df["DEUDA_FUERA"] = df.SALCAP_TOT_RCC * (1 - df.SOW_ENT / 100)
    df["TARJETA_INGRESO"] = dividir(df.MTOUSO_TARJETA_RCC, df.INGRESO)
    df["VOLATILIDAD_RECIENTE"] = dividir(df.SALDO_STDDEV_ENT_ULT6M, df.SALDO_STDDEV_ENT_ULT24M)
    df["SPREAD_TASA"] = df.TASA_MAX_ENT - df.TASA_MIN_ENT
    df["PESO_RELACION"] = dividir(df.ANTIGUEDAD_PRIMER_DESEM_ENT, df.ANTIGUEDAD_SF)
    df["CRECIMIENTO_DEUDA"] = dividir(df.PROM_INC_RCC_ULT60M, df.SALCAP_TOT_RCC)
    return df
