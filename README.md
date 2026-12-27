# Consultas que se ordenan solas

 **Video de la demo:** https://youtu.be/VPqGmmFnzzA

Demo de automatización con n8n para **Panadería La Espiga**, un negocio **ficticio** de Bahía Blanca.

## El problema

Un negocio recibe consultas por formulario y se le pierden entre mails y mensajes. Los reclamos quedan mezclados con todo lo demás.

## Qué hace

Cada consulta se clasifica (**pedido**, **consulta** o **reclamo**), queda como fila "Pendiente" en Google Sheets y le llega por mail al dueño; los reclamos, marcados como **URGENTE**. Los lunes a las 9 llega un resumen.

```mermaid
flowchart LR
  A[POST /consulta<br>con header secreto] --> B{¿Datos completos?}
  B -- no --> C[400]
  B -- sí --> D[Clasificar] --> E[(Google Sheets)] --> F[200] --> G{¿Reclamo?}
  G -- sí --> H[Mail URGENTE]
  G -- no --> I[Mail de aviso]
  J[Lunes 9 hs] --> K[(Leer planilla)] --> L[Mail con resumen]
```

![Flujo de consultas](docs/flujo-consultas.png)

![Flujo del resumen semanal](docs/flujo-resumen.png)

## Cómo levantarlo

Necesitás Docker Desktop abierto. En PowerShell, dentro de esta carpeta:

```powershell
docker compose up -d
```

Entrá a http://localhost:5678 y creá el usuario local (queda solo en tu PC). La primera vez puede tardar uno o dos minutos.

## 1. Planilla

Creá una planilla en Google Sheets, renombrá la pestaña a **Consultas** y poné en la fila 1:

`Fecha | Nombre | Contacto | Mensaje | Tipo | Estado`

(o importá `plantillas/consultas.csv`). El **ID** es la parte de la URL entre `/d/` y `/edit`.

## 2. Credenciales de Google

En [Google Cloud Console](https://console.cloud.google.com/):

1. Creá un proyecto.
2. En **APIs y servicios → Biblioteca**, habilitá **Google Sheets API**, **Google Drive API** y **Gmail API**.
3. Configurá la pantalla de consentimiento (usuarios **externos**) y agregate como usuario de prueba.
4. En **Credenciales → Crear → ID de cliente de OAuth**, tipo **Aplicación web**, con este URI de redirección: `http://localhost:5678/rest/oauth2-credential/callback`
5. En n8n: **Credentials → Create** → `Google Sheets OAuth2 API`, pegá el Client ID y el Client Secret y conectá tu cuenta. Repetí con `Gmail OAuth2 API`.

> Con la app en estado **Testing**, Google vence el acceso a los 7 días y el resumen del lunes falla. Para que dure, pasá la app a **In production** y volvé a conectar (va a avisar que la app no está verificada; es tu propia app).

## 3. Header secreto

En n8n: **Credentials → Create → Header Auth**

- Name: `X-Webhook-Secret`
- Value: un texto largo al azar. Para generarlo: `[guid]::NewGuid().ToString("N")`

Guardá el mismo valor para el script de prueba:

```powershell
Copy-Item .env.example .env
notepad .env
```

## 4. Importar los workflows

Por cada archivo de `workflows/`: creá un workflow nuevo, abrí el menú **⋯ → Import from file** y elegilo. Después:

| Nodo | Qué completar |
|---|---|
| Recibir consulta | Credencial Header Auth |
| Guardar en planilla / Leer planilla | Credencial de Sheets y `TU_ID_DE_PLANILLA` |
| Aviso urgente / Aviso al duenio / Enviar resumen | Credencial de Gmail y `TU_EMAIL` |

Guardá y tocá **Publish** en los dos.

## 5. Probarlo

```powershell
.\scripts\enviar-prueba.ps1
```

Si Windows bloquea el script: `powershell -ExecutionPolicy Bypass -File .\scripts\enviar-prueba.ps1`

Resultado esperado: 2 pedidos, 2 consultas y 1 reclamo; 5 filas en la planilla y 5 mails, uno URGENTE. Para ver el resumen sin esperar al lunes, abrí ese workflow y tocá **Execute workflow**.

Respuestas del webhook: `200` con el tipo, `400` si faltan datos, `403` sin el secreto.

## Cambiar las palabras clave

Abrí el nodo **Validar y clasificar**: las listas están al principio del código. Van en minúsculas y sin tildes. Gana reclamo, después pedido y, si no coincide nada, es consulta.

## Tests

Con Node.js instalado, `node --test` prueba el código que está dentro de los JSON exportados (clasificación, validación y resumen).

## Límites de la demo

- La clasificación es por palabras clave: entiende frases comunes, no ironías ni errores de tipeo.
- n8n corre en tu PC: si está apagada el lunes a las 9, ese resumen no sale.
- El puerto está abierto solo para tu máquina. Para recibir consultas desde internet hace falta n8n Cloud o un servidor con HTTPS.
- Los JSON exportados no incluyen credenciales ni mails. Antes de subir una versión editada desde tu n8n, revisá que no hayan quedado tu mail ni el ID de tu planilla.

Probado con n8n 3.7.6 (versión fijada en `docker-compose.yml`), con Google Sheets y Gmail simulados.
