# Servicio del modelo

Modelo LightGBM del reto (sin historia del cliente). Validación may–jun → ago: AUC 0.7218; llamando al 20 % con
mayor puntaje se encuentra al 41 % de los que sacan crédito.

## Arrancar

```
cd servicio
py api.py 8000                # solo esta PC
py api.py 8000 0.0.0.0        # para que otra PC de la red lo llame
```

Requiere Python con `pandas`, `numpy` y `lightgbm` (`pip install -r requirements.txt`). El modelo ya viene entrenado en `modelo/`.
`entrenar.py` es para reentrenar y necesita los datos del reto (no están en este repo).

## Rutas

| Método | Ruta | Envía | Devuelve |
|---|---|---|---|
| GET | `/salud` | — | `{"ok": true}` |
| GET | `/modelo` | — | AUC de validación y columnas requeridas |
| POST | `/predecir` | JSON `{"clientes": [ {...}, ... ]}` | resumen + clientes ordenados |
| POST | `/predecir-csv` | el CSV tal cual (mismas columnas que `prueba.csv`) | resumen + clientes ordenados |

Cada cliente vuelve con `probabilidad`, `segmento` (`alta` = 20 % más alto, `media`, `baja`) y los 3 `factores`
que más movieron su puntaje (`efecto`: sube o baja).

Si faltan columnas responde 400 con la lista. `?factores=0` devuelve solo la probabilidad (más rápido); la app lo usa así.

## Con la app (rama `integracion-modelo`)

1. `cd servicio && py api.py 8000`
2. En otra terminal: `npm install && npm run dev`
3. En "1. Predicciones" sube la cartera del mes (mismas columnas que `prueba.csv`): la app la manda al modelo.
   Un CSV que ya trae `PROBABILIDAD` se carga como antes.

Otra URL del modelo: variable `VITE_API_URL` en un `.env`.

## Desde React

```js
const API = "http://localhost:8000";

// subir CSV
async function predecirCsv(file) {
  const r = await fetch(`${API}/predecir-csv`, { method: "POST", headers: { "Content-Type": "text/csv" }, body: file });
  return r.json(); // { resumen, clientes }
}

// un cliente
async function predecirCliente(cliente) {
  const r = await fetch(`${API}/predecir`, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ clientes: [cliente] }),
  });
  return r.json();
}
```
