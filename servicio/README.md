# Servicio del modelo

Modelo LightGBM de propensión a nuevo crédito de consumo (Data League 2026, Reto 1). Validación may–jun → ago:
AUC 0.7218; contactando al 20 % con mayor probabilidad se encuentra al 41 % de los que toman un crédito.

## Arrancar

```
cd servicio
pip install -r requirements.txt
py api.py 8000                # solo esta PC
py api.py 8000 0.0.0.0        # para que otra PC de la red lo llame (sin autenticación: solo red interna)
```

El asistente IA necesita Claude Code instalado y con sesión iniciada en la PC del servicio (`claude` en el PATH;
otra ruta: variable `CLAUDE_CLI`; otro modelo: `CLAUDE_MODELO`). Usa la cuenta de esa PC.

Volver a entrenar: `py entrenar.py`. Necesita los datos del reto y la salida del notebook 01 en `entrenamiento/` (ver `entrenamiento/README.md`).

## Archivos

| Archivo | Qué hace |
|---|---|
| `api.py` | HTTP: rutas, validación de la entrada, cortes en memoria |
| `preparar.py` | Limpieza y variables nuevas (igual al notebook 01) |
| `negocio.py` | Ficha comercial, semáforo de capacidad de pago, riesgo de fuga y razones en frases |
| `contactos.py` | Historial de contactos (SQLite en `datos/contactos.db`, fuera de git); nada se borra: lo equivocado se anula |
| `agente.py` | Asistente IA: llama al Claude Code instalado en la PC (`claude -p`, sin herramientas) con la ficha del cliente |
| `modelo/` | Modelo entrenado (`lgbm.txt`) y metadatos (`meta.json`) |

## Rutas

| Método | Ruta | Envía | Devuelve |
|---|---|---|---|
| POST | `/cartera` | CSV del mes (mismas columnas que los datos del reto) | `corte`, `resumen`, `columnas` + `filas`: ficha y probabilidad, de mayor a menor |
| POST | `/razones` | `{"corte": "...", "ids": [...]}` (máx. 500) | `{"razones": {id: [frases]}}` |
| POST | `/predecir` | JSON `{"clientes": [...]}` | resumen + clientes con razones (para pocos clientes) |
| GET | `/contactos` | — | `{"contactos": [...]}` todo el historial |
| POST | `/contactos` | `{"cliente", "canal", "resultado", "nota"}` | el registro guardado, con fecha |
| POST | `/demo` | — | igual que `/cartera`, con la muestra de `datos/demo.csv` |
| POST | `/contactos/anular` | `{"id"}` | el registro con su fecha de anulación (deja de contar) |
| POST | `/agente` | `{"pregunta", "cliente", "razones", "historial"}` | `{"respuesta"}` (tarda ~10–15 s) |
| GET | `/salud`, `/modelo` | — | estado y datos del modelo |

Canales: `llamada`, `whatsapp`, `sms`, `correo`. Resultados: `no_contesto`, `contesto`, `interesado`, `no_interesado`,
`cerrado`. La app ajusta la probabilidad del modelo según el último resultado (factores en `src/config.js`,
supuestos iniciales a recalibrar con este mismo historial).

El CSV puede venir con comas y punto decimal, o como lo guarda Excel en español (punto y coma y coma decimal),
en UTF-8 o Windows-1252. No hace falta limpiarlo: `preparar.py` aplica la misma limpieza del notebook 01.

Las razones se calculan solo para los clientes que se piden (los que se ven en pantalla), por eso la carga es rápida.
El servicio guarda los 2 últimos cortes en memoria; si se reinicia, hay que volver a subir el CSV.

## Demostración para el jurado (QR)

`py demo_jurado.py` (en la raíz del repo) crea `datos/demo.csv` (400 clientes al azar de prueba.csv, fuera de git),
levanta el servicio y la app en la red local y guarda `QR jurado CreditPulse.png` en el Escritorio. El QR abre
`http://<IP de la PC>:5173/?demo`, que entra directo a la demostración. El celular debe estar en la misma WiFi;
el servicio sigue escuchando solo en la PC (la app le reenvía las consultas por `/api`). Si la PC tiene varias
redes: `py demo_jurado.py --ip <IP de la WiFi>`.
