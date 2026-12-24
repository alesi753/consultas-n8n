# Guion del video (1 minuto)

Antes de grabar: planilla vacía (solo encabezados), bandeja de entrada filtrada, sin otros mails ni datos personales a la vista. Grabá con la Herramienta Recortes de Windows.

| Tiempo | Pantalla | Qué decir |
|---|---|---|
| 0:00 a 0:10 | Planilla vacía | "Un negocio recibe consultas y se le pierden. Esto las ordena solo." |
| 0:10 a 0:20 | Flujo en n8n | "Cada consulta se valida, se clasifica, se guarda y avisa por mail." |
| 0:20 a 0:40 | PowerShell y planilla lado a lado | Corré `.\scripts\enviar-prueba.ps1`: "Mando cinco consultas de prueba." |
| 0:40 a 0:50 | Gmail | "El reclamo llega marcado como urgente." |
| 0:50 a 1:00 | Mail de resumen | "Y los lunes llega el resumen de la semana." |

Subilo a YouTube como **no listado** y cargá el link en `NEXT_PUBLIC_VIDEO_URL` en Vercel (después, Redeploy).
