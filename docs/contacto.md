# Configurar el formulario de contacto

El formulario usa Cloudflare Turnstile para frenar envíos automatizados, un
Cloudflare Worker como intermediario y Google Apps Script para entregar el
correo. Los secretos se configuran en los paneles de los servicios; nunca se
incluyen en el JavaScript público del sitio.

## 1. Crear el servicio de Google Apps Script

1. Crea un proyecto en [script.google.com](https://script.google.com/).
2. Copia `apps-script/Code.gs` en el editor y guarda.
3. En **Configuración del proyecto → Propiedades del script**, agrega:
   - `CONTACT_TO_EMAIL`: el correo donde quieres recibir los mensajes.
   - `CONTACT_SHARED_SECRET`: una cadena aleatoria larga y privada.
4. En **Implementar → Nueva implementación**, selecciona **Aplicación web**.
   Configura **Ejecutar como: yo** y el acceso necesario para recibir
   solicitudes públicas. Apps Script solicitará autorización para enviar correo
   desde tu cuenta de Google.
5. Implementa y copia la URL de la aplicación web. No la publiques en el sitio.

El script limita a 10 mensajes cada 10 minutos y usa el cupo de correo diario de
Google Apps Script. La cuota puede cambiar; revisa la [documentación oficial de
cuotas](https://developers.google.com/apps-script/guides/services/quotas).

## 2. Crear el widget de Turnstile

1. En Cloudflare, crea un widget Turnstile para `leobarrantes.dev` y
   `www.leobarrantes.dev`.
2. Guarda la **Site key**; es pública y se configurará como variable de build.
3. Guarda la **Secret key**; es privada y solo se configura como secreto del
   Worker.

## 3. Desplegar el Worker

1. Crea un Worker desde el panel de Cloudflare y copia `cloudflare/contact-worker.js`.
2. Configura estos bindings como secretos:
   - `TURNSTILE_SECRET_KEY`: Secret key de Turnstile.
   - `APPS_SCRIPT_URL`: URL de la aplicación web de Apps Script.
   - `CONTACT_SHARED_SECRET`: el mismo valor configurado en las propiedades de
     Apps Script.
   - `BLOCKED_WORDS` (opcional): palabras que no se aceptan en el mensaje, separadas
     por comas. No las escribas en el repositorio, que es público.
3. Despliega y copia la URL pública del Worker.
   Añade `/contact` al final de esa URL para crear el endpoint del formulario.

El Worker acepta solicitudes solo desde el dominio del portafolio, verifica el
token Turnstile, limita el tamaño y valida los campos antes de contactar Apps
Script. El honeypot y el límite de Apps Script son defensas adicionales, no
sustituyen Turnstile.

## 4. Conectar el sitio

En **Settings → Secrets and variables → Actions → Variables** del repositorio,
crea estas variables:

- `PUBLIC_CONTACT_API_URL`: URL del Worker.
- `PUBLIC_TURNSTILE_SITE_KEY`: Site key de Turnstile.

En `PUBLIC_CONTACT_API_URL` usa la URL completa, incluido el sufijo `/contact`.
El workflow de GitHub Pages las pasa al build. Ejecuta el workflow de despliegue
o publica un commit en `main`. Si las variables no existen, el formulario
permanece deshabilitado y muestra que está en configuración.

## 5. Comprobar el flujo

Después de desplegar, envía un mensaje de prueba con datos ficticios desde
`https://leobarrantes.dev`. La página debe mostrar la confirmación en el mismo
formulario y debe llegar un correo a la dirección de `CONTACT_TO_EMAIL`. No compartas
las claves secretas ni las añadas al repositorio.
