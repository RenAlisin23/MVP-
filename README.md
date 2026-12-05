# CreditPulse AI

Herramienta para que un banco decida **a quién ofrecer primero un nuevo crédito de consumo**. Se carga la tabla de
clientes del mes; el modelo calcula la probabilidad de cada uno y con eso se arma la campaña: a quién llamar, por
qué, qué ofrecerle, cómo le fue al contactarlo y cuánto deja la campaña.

## Qué hace

- **Campaña:** clientes ordenados por probabilidad, con el porqué en lenguaje de banco, ficha comercial, guion,
  objeciones, registro de contactos (llamada, WhatsApp, SMS, correo) y asistente con IA. La respuesta del cliente
  ajusta su probabilidad.
- **Resumen gerencial:** créditos esperados, ganancia frente a contactar al azar, utilidad neta, treemap de la
  ganancia por perfil y producto, curva de utilidad, avance de contactos y simulador de cuota.
- **Cartera y gobernanza:** distribución de probabilidades y clientes protegidos por capacidad de pago.

## Estructura

```
src/            app web (React + Vite + Tailwind)
  services/     llamadas al servicio
  domain/       reglas de la campaña y de contactos
  hooks/        estado derivado (campaña, contactos, razones)
  components/   piezas reutilizables
  features/     pestañas: campaign, management, governance
servicio/       API del modelo (Python): preparación, puntaje, reglas de negocio, contactos y asistente
entrenamiento/  notebooks y parámetros con los que se entrenó el modelo
demo_jurado.py  demostración en la red local con QR
```

## Correr

Requisitos: Node 20.19+ o 22.12+ (probado con 24) y Python con `pip install -r servicio/requirements.txt` (probado con 3.14).

```
npm install
py servicio/api.py 8000      # servicio del modelo
npm run dev                  # app en http://localhost:5173
```

La app llega al servicio por `/api` (proxy de Vite). Para el asistente con IA, la PC del servicio necesita
Claude Code instalado y con sesión iniciada.

**Demostración por QR** (celulares en la misma WiFi): `py demo_jurado.py`. Detalles en `servicio/README.md`.

## Formato de entrada

CSV con las mismas columnas que los datos del reto (`ID_REGISTRO` y las variables de cada cliente). Acepta comas o
punto y coma (Excel en español) y UTF-8 o Windows-1252.

## Modelo

LightGBM entrenado con los cortes de mayo a agosto 2025 y validado en un mes posterior. Validación en agosto 2025:
AUC 0.7218; el 20 % de clientes con mayor probabilidad reúne al 41.4 % de los que tomaron crédito. Cómo se
entrenó: [`entrenamiento/README.md`](entrenamiento/README.md).
