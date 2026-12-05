"""Logística con WoE vs LightGBM (may–jun -> ago) e importancia de variables. Guarda modelo/comparacion.json."""
import json, warnings
from pathlib import Path
import numpy as np, pandas as pd, lightgbm as lgb
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import roc_auc_score
from sklearn.inspection import permutation_importance

warnings.filterwarnings("ignore")
RAIZ = Path(__file__).resolve().parent
df = pd.read_pickle(RAIZ / "procesado" / "datos_antes_3b.pkl")  # el procesamiento del envío
P = json.loads((RAIZ / "modelo" / "mezcla.json").read_text(encoding="utf-8"))["PARAMS"]["lgbm"]
NO = ("ID_REGISTRO", "FECHA", "TARGET", "TARGET_LIMPIO", "parte", "CLIENTE")
F = [c for c in df.columns if c not in NO]
tr, va = df.FECHA.isin(["2025-05-31", "2025-06-30"]), df.FECHA.eq("2025-08-31")
y_tr, y_va = df.loc[tr, "TARGET"].astype(int), df.loc[va, "TARGET"].astype(int)


def woe(x_tr, y, x_va, tramos=10):
    """WoE por tramos aprendidos solo en entrenamiento; nulos y categorías en su propio tramo."""
    if isinstance(x_tr.dtype, pd.CategoricalDtype) or x_tr.nunique() <= tramos:
        t_tr, t_va = (s.astype(object).where(s.notna(), "NA").astype(str) for s in (x_tr, x_va))
    else:
        cortes = np.unique(np.nanquantile(x_tr, np.linspace(0, 1, tramos + 1)[1:-1]))
        f = lambda s: pd.Series(np.where(s.isna(), -1, np.searchsorted(cortes, s, side="left")), index=s.index)
        t_tr, t_va = f(x_tr), f(x_va)
    tab = pd.crosstab(t_tr.to_numpy(), y.to_numpy()).reindex(columns=[0, 1], fill_value=0) + 0.5
    w = np.log((tab[1] / tab[1].sum()) / (tab[0] / tab[0].sum()))
    return t_tr.map(w).astype(float), t_va.map(w).fillna(0).astype(float)


W_tr, W_va = pd.DataFrame(index=y_tr.index), pd.DataFrame(index=y_va.index)
for c in F:
    W_tr[c], W_va[c] = woe(df.loc[tr, c], y_tr, df.loc[va, c])
log = LogisticRegression(C=0.1, max_iter=2000).fit(W_tr, y_tr)
auc_log = roc_auc_score(y_va, log.predict_proba(W_va)[:, 1])

m = lgb.LGBMClassifier(**P, n_estimators=5000, random_state=0, verbose=-1)
m.fit(df.loc[tr, F], y_tr, eval_set=[(df.loc[va, F], y_va)], eval_metric="auc",
      callbacks=[lgb.early_stopping(200, verbose=False)])
p = m.predict_proba(df.loc[va, F])[:, 1]
auc_lgb = roc_auc_score(y_va, p)

muestra = df.loc[va, F].sample(20000, random_state=0).index
imp = permutation_importance(m, df.loc[muestra, F], y_va.loc[muestra], scoring="roc_auc", n_repeats=3,
                             random_state=0, n_jobs=1)
top = pd.Series(imp.importances_mean, index=F).sort_values(ascending=False).head(12)
filas = []
for c in top.index:  # dirección: tasa de TARGET en el 20 % más bajo vs el 20 % más alto
    x = df.loc[va, c]
    if isinstance(x.dtype, pd.CategoricalDtype):
        bajo = alto = None
    else:
        r = x.rank(pct=True)
        bajo, alto = y_va[r <= 0.2].mean(), y_va[r > 0.8].mean()
    filas.append({"variable": c, "baja_AUC": round(float(top[c]), 4),
                  "tasa_20_bajo": None if bajo is None else round(float(bajo), 3),
                  "tasa_20_alto": None if alto is None else round(float(alto), 3)})

out = {"AUC_logistica_woe": round(auc_log, 4), "AUC_lightgbm": round(auc_lgb, 4), "importancia": filas}
(RAIZ / "modelo" / "comparacion.json").write_text(json.dumps(out, indent=1, ensure_ascii=False), encoding="utf-8")
print(json.dumps(out, indent=1, ensure_ascii=False))
