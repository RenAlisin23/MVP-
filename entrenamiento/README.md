# Entrenamiento del modelo

Cómo se construyó el modelo que usa CreditPulse AI, a partir del reto **Data League 2026 — Reto 1: Anticipa quién
tomará un crédito**. Objetivo: estimar la probabilidad de que un cliente reciba un nuevo crédito de consumo el mes
siguiente (en cualquier entidad). Métrica del reto: ROC AUC.

- Entrenamiento: cortes de mayo a agosto 2025 (~272 mil registros).
- Predicción: corte de septiembre 2025 (68 248 clientes), para octubre.

Los notebooks se suben sin salidas y los datos del reto no están en el repositorio.

## Preparar

```
pip install -r requirements.txt
```

Descargar los datos del concurso (cuenta de Kaggle con las reglas aceptadas) a `entrenamiento/datos/`:

```python
import kagglehub, shutil
from pathlib import Path
ruta = kagglehub.competition_download("data-league-2026-reto-1-anticipa-quien-tomara-un-credito")
shutil.copytree(ruta, Path("datos"), dirs_exist_ok=True)
```

Deben quedar `datos/entrenamiento.csv`, `datos/prueba.csv` y `datos/plantilla_envio.csv`. Los notebooks se corren
desde esta carpeta.

## Notebooks

| Notebook | Qué hace | Genera |
|---|---|---|
| `00_datos` | Exploración: cortes, tasa de crédito por mes, vacíos y valores raros. | — |
| `01_preprocesamiento` | Limpieza, julio corregido, variables de negocio (crecimiento de deuda, uso de tarjeta, concentración) e historia del cliente. | `procesado/datos.pkl` |
| `02_poder_predictivo` | Poder de cada variable (IV, WoE, Gini) y estabilidad entre meses (PSI). | — |
| `03_modelo` | LightGBM con validación temporal. | `modelo/parametros.json` |
| `04_envio` | Reentrena con todos los meses y escribe la predicción de septiembre. | `envios/*.csv` |
| `05_afinar_y_mezclar` | Ajuste de LightGBM con Optuna y mezcla con CatBoost y XGBoost. | `modelo/mezcla.json` |
| `06_final_recencia` | Prueba de dar más peso a los meses recientes (no mejoró) y envío final con 10 semillas. | `envios/*.csv` |
| `comparar_modelos.py` | Regresión logística con WoE vs. LightGBM e importancia de variables. | `modelo/comparacion.json` |

Para el envío del reto: **01 → 05 → 06**.

## Decisiones clave

- **Validación temporal.** Se entrena con meses pasados y se mide en un mes posterior (may–jun → agosto), nunca
  mezclando meses al azar.
- **Julio corregido.** Su tasa de crédito (28.4 %) salía muy por encima del resto (18–19 %) por una etiqueta
  contaminada. Los casos dudosos pasan a una etiqueta parcial y la tasa queda en 18.9 %.
- **Sin información del futuro.** Las variables solo usan datos disponibles al cierre de cada corte.
- **Mezcla final.** LightGBM 0.5, CatBoost 0.3 y XGBoost 0.2, combinados por ranking (`modelo/mezcla.json`).

## Resultados

| Modelo | AUC | Dónde se midió |
|---|---|---|
| Regresión logística con WoE | 0.7135 | agosto 2025, entrenado may–jun (`modelo/comparacion.json`) |
| LightGBM ajustado | 0.7262 | agosto 2025, entrenado may–jun (`modelo/comparacion.json`) |
| Mezcla LightGBM + CatBoost + XGBoost | 0.7264 | agosto 2025, entrenado may–jun (notebook 05) |
| Mezcla, tabla pública de Kaggle | 0.7277 | 30 % de septiembre |
| Mezcla, tabla privada de Kaggle | 0.7326 | 70 % de septiembre, 6.º lugar |

## El modelo de la app

La app usa un solo LightGBM **sin la historia del cliente**, porque al cargar un mes suelto no hay mes anterior con
qué comparar. Lo entrena `servicio/entrenar.py`, que:

1. aplica a los datos crudos el mismo procesamiento del notebook 01 (`servicio/preparar.py`) y comprueba que
   coincide variable por variable;
2. usa los parámetros de LightGBM de `modelo/mezcla.json`;
3. lo valida (may–jun → agosto) y lo reentrena con todos los meses;
4. guarda `servicio/modelo/lgbm.txt` y `servicio/modelo/meta.json`.

Validación de ese modelo: AUC 0.7218. El 20 % de clientes con mayor probabilidad reúne al 41.4 % de los que sí
tomaron crédito, unas dos veces lo que se lograría llamando al azar.

```
py ../servicio/entrenar.py   # necesita datos/ y procesado/datos.pkl (correr antes el 01)
```
