"""Entrena el modelo del servicio (LightGBM, sin historia del cliente) y lo guarda en servicio/modelo/."""
import json
from datetime import datetime
from pathlib import Path
import numpy as np, pandas as pd, lightgbm as lgb
from sklearn.metrics import roc_auc_score
from preparar import preparar, CATEGORICAS

AQUI = Path(__file__).resolve().parent
RAIZ = AQUI.parent / "entrenamiento"
SALIDA = AQUI / "modelo"
SALIDA.mkdir(exist_ok=True)

crudo = pd.concat([pd.read_csv(RAIZ / "datos" / "entrenamiento.csv"), pd.read_csv(RAIZ / "datos" / "prueba.csv")],
                  ignore_index=True)
ref = pd.read_pickle(RAIZ / "procesado" / "datos.pkl")  # salida del 01: categorías y TARGET_LIMPIO
assert (ref.ID_REGISTRO.values == crudo.ID_REGISTRO.values).all()
categorias = {c: list(ref[c].cat.categories) for c in CATEGORICAS}
df = preparar(crudo, categorias)
FEATURES = [c for c in df.columns if c not in ("ID_REGISTRO", "FECHA", "TARGET")]

# autocomprobación: igual que el 01
for c in FEATURES:
    a, b = df[c], ref[c]
    if c in CATEGORICAS:
        assert (a.astype(object).fillna("NA") == b.astype(object).fillna("NA")).all(), c
    else:
        assert np.allclose(a.to_numpy(float), b.to_numpy(float), equal_nan=True), c
print(f"preparar() = 01 en {len(FEATURES)} variables")

P = json.loads((RAIZ / "modelo" / "mezcla.json").read_text(encoding="utf-8"))
PARAMS, FACTOR_ITER = P["PARAMS"]["lgbm"], P["FACTOR_ITER"]
q = ref.TARGET_LIMPIO.to_numpy(float)


def expandir(m):
    """Etiqueta fraccional q -> 1 con peso q y 0 con peso 1 − q (julio, ver 01)."""
    X, qq = df.loc[m, FEATURES], q[m]
    e = (qq == 0) | (qq == 1)
    X2 = pd.concat([X[e], X[~e], X[~e]], ignore_index=True)
    return X2, np.r_[qq[e], np.ones((~e).sum()), np.zeros((~e).sum())], np.r_[np.ones(e.sum()), qq[~e], 1 - qq[~e]]


# validación may–jun -> ago
tr, va = df.FECHA.isin(["2025-05-31", "2025-06-30"]).to_numpy(), df.FECHA.eq("2025-08-31").to_numpy()
X, y, w = expandir(tr)
m = lgb.LGBMClassifier(**PARAMS, n_estimators=10000, random_state=0, verbose=-1)
m.fit(X, y, sample_weight=w, eval_set=[(df.loc[va, FEATURES], q[va])], eval_metric="auc",
      callbacks=[lgb.early_stopping(200, verbose=False)])
p_va = m.predict_proba(df.loc[va, FEATURES])[:, 1]
auc = roc_auc_score(q[va], p_va)
orden = np.argsort(-p_va)
captura20 = q[va][orden[: len(orden) // 5]].sum() / q[va].sum()
print(f"validación ago: AUC {auc:.4f}   captura top 20 % {100 * captura20:.1f} %   iter {m.best_iteration_}")

# final: todos los meses con etiqueta
n_iter = int(round(m.best_iteration_ * FACTOR_ITER))
X, y, w = expandir(ref.TARGET.notna().to_numpy())
final = lgb.LGBMClassifier(**PARAMS, n_estimators=n_iter, random_state=0, verbose=-1).fit(X, y, sample_weight=w)
final.booster_.save_model(str(SALIDA / "lgbm.txt"))

# cortes de segmento con la distribución de septiembre (la cartera más reciente)
p_sep = final.predict_proba(df.loc[ref.TARGET.isna().to_numpy(), FEATURES])[:, 1]
meta = {
    "version": datetime.now().strftime("%Y-%m-%d %H:%M"),
    "modelo": "LightGBM sin historia del cliente",
    "features": FEATURES,
    "categorias": categorias,
    "validacion": {"entrena": "may–jun 2025", "mide": "ago 2025", "AUC": round(auc, 4),
                   "captura_top20": round(float(captura20), 4)},
    "arboles": n_iter,
    "corte_alta": float(np.quantile(p_sep, 0.8)),   # 20 % más alto
    "corte_media": float(np.quantile(p_sep, 0.5)),  # 30 % siguiente
}
(SALIDA / "meta.json").write_text(json.dumps(meta, indent=1, ensure_ascii=False), encoding="utf-8")
print(f"guardado {SALIDA}   {n_iter} árboles")
