# Portafolio de Leo Barrantes

Mi sitio personal: quién soy, mi experiencia, mis proyectos y un formulario para escribirme.

**[Ver el sitio: leobarrantes.dev](https://leobarrantes.dev)** · [LinkedIn](https://www.linkedin.com/in/leo-barrantes-928aa122a) · [CV en español](https://leobarrantes.dev/cv/leo-cv-espanol.pdf) · [CV in English](https://leobarrantes.dev/cv/leo-cv-ingles.pdf) · [English summary](#english-summary)

![Portada del sitio en tema oscuro, con el saludo "Hola, soy Leo Barrantes" sobre un fondo de ceros y unos](docs/capturas/portada-oscuro.jpg)

| Tema claro | Celular |
| --- | --- |
| ![Sección Mis Proyectos en tema claro](docs/capturas/proyectos-claro.jpg) | <img src="docs/capturas/celular.jpg" alt="Portada del sitio en un celular" width="240"> |

## Qué tiene

- **Español e inglés.** Detecta el idioma del navegador y recuerda el que elijas.
- **Tema claro y oscuro.** El cambio cae por la pantalla como una lluvia de números, hecha con View Transitions y Canvas.
- **Fondo animado** de ceros y unos, y un efecto que descifra los textos letra por letra. Lo programé sin librerías de animación.
- **Galería de proyectos** con filtro por proyectos con cliente y propios.
- **Formulario de contacto propio** con verificación contra bots, selector de país para el teléfono y filtro de mensajes ofensivos.
- **Accesibilidad.** Se puede recorrer con teclado y lector de pantalla, y respeta la opción "reducir movimiento" del dispositivo.

## Tecnologías

| Parte | Con qué está hecha |
| --- | --- |
| Sitio | [Astro 5](https://astro.build), TypeScript y JavaScript, Tailwind CSS 3 |
| Idiomas | i18next |
| Formulario | intl-tel-input, Cloudflare Turnstile, Cloudflare Workers y Google Apps Script |
| Publicación | GitHub Actions y GitHub Pages, con dominio propio |

## Cómo funciona el formulario

El sitio es estático, así que los mensajes pasan por dos servicios antes de llegar a mi correo:

```mermaid
flowchart LR
    A[Formulario] -->|mensaje y token de Turnstile| B[Cloudflare Worker]
    B -->|verifica el token y valida los campos| C[Google Apps Script]
    C -->|limita los envíos| D[Correo]
```

El Worker solo acepta solicitudes desde el dominio del sitio. Los secretos viven en los paneles de cada servicio, nunca en este repositorio. La configuración completa está en [docs/contacto.md](docs/contacto.md).

## Correrlo en tu computadora

Necesitas Node.js 22 y npm.

```sh
git clone https://github.com/leo0994/Portafolio.git
cd Portafolio
npm install
npm run dev
```

El sitio queda en `http://localhost:4321`. Sin las variables del formulario todo funciona igual, pero el botón de enviar aparece desactivado.

| Comando | Qué hace |
| --- | --- |
| `npm run dev` | Servidor local con recarga automática |
| `npm run build` | Genera el sitio en `dist/` |
| `npm run preview` | Muestra el resultado de `dist/` |

Cada cambio en `main` se publica solo con [GitHub Actions](.github/workflows/static.yml).

## Estructura

```text
src/
├── pages/index.astro     La página
├── layouts/Layout.astro  Cabecera, idiomas, temas y efectos
├── components/           Portada, Experiencia, Proyectos, Contacto, fondo y pie
├── js/                   Efecto de letras y filtro de mensajes
└── styles/               Temas y estilos
public/locales/           Textos en español e inglés
cloudflare/               Worker que recibe el formulario
apps-script/              Script que envía el correo
```

## English summary

Personal website of Leo Barrantes, a Full Stack Developer from San José, Costa Rica. It is a static site built with Astro, TypeScript and Tailwind CSS, available in Spanish and English, with light and dark themes. The background, the text effect and the theme transition are written without animation libraries. The contact form goes through Cloudflare Turnstile, a Cloudflare Worker and Google Apps Script. The site works with a keyboard and a screen reader, and it respects the "reduce motion" setting.

**[Visit leobarrantes.dev](https://leobarrantes.dev)** · [CV in English](https://leobarrantes.dev/cv/leo-cv-ingles.pdf) · [LinkedIn](https://www.linkedin.com/in/leo-barrantes-928aa122a)
