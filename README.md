
# Norte Rock Radio

Proyecto radial, musical y de actualidad.



## Logo
[![Logo de Norte Rock Radio](img/logo_norte_rock.png)](index.html)

## Estructura del sitio

| Archivo | Página |
| --- | --- |
| `index.html` | Inicio (reproductor en vivo) |
| `noticias.html` | Noticias musicales y actualidad |
| `novedades.html` | Novedades y estrenos |
| `acerca.html` | Acerca de la emisora |
| `privacidad.html` | Políticas de privacidad |
| `terminos.html` | Términos del servicio |
| `admin.html` | Panel privado (`noindex`) |
| `404.html` | Página de error (`noindex`) |
| `sitemap.xml` / `robots.txt` | Archivos para los buscadores |

### Cambiar la URL de la transmisión (stream)

La URL del stream vive en un solo archivo: **`js/stream.js`** (se carga antes que `js/app.js`).

Cada vez que ejecutas `~/iniciar-radio.sh`, Cloudflare genera un túnel nuevo. Copia la URL
que imprime el script en `STREAM_URL`:

```js
// js/stream.js
const STREAM_URL = "https://TU-TUNNEL.trycloudflare.com/stream";
```

Los metadatos (`status-json.xsl`) y el estado del badge se derivan automáticamente de esa
misma URL, así que no hay que tocar ningún HTML.

## SEO aplicado

- **Metadatos por página**: `<title>` único y descriptivo, `meta description`, `meta robots`, `theme-color` y `rel="canonical"`.
- **Compartición social**: etiquetas **Open Graph** y **Twitter/X Card** en todas las páginas públicas.
- **Datos estructurados (JSON-LD)**: `WebSite` + `Organization` + `RadioStation` en el inicio; `CollectionPage`, `AboutPage` y `WebPage` con `BreadcrumbList` en el resto.
- **Indexación**: `sitemap.xml` y `robots.txt`; `admin.html` y `404.html` marcados con `noindex, nofollow`.
- **SEO on-page**: un solo `<h1>` por página, jerarquía de encabezados sin saltos, enlaces internos, migas de pan visibles (`breadcrumbs`) y enlace "Saltar al contenido principal".
- **Rendimiento (Core Web Vitals)**: fuentes con `preconnect` (sin `@import`), logo comprimido de **2,26 MB → 272 KB**, `width`/`height` en todas las imágenes, `loading="lazy"` en logos del pie y `fetchpriority="high"` en el logo principal.
- **Accesibilidad**: `alt` descriptivos, `aria-label`, `aria-current="page"` y `lang="es"`.

### Cambiar la URL de producción

Todos los enlaces canónicos, Open Graph, JSON-LD, `sitemap.xml` y `robots.txt` apuntan a
`https://norterockradiov1.vercel.app/`. Si despliegas en otro dominio, reemplaza esa
cadena en todos los archivos:

```bash
grep -rl "norterockradiov1.vercel.app" . --include="*.html" --include="*.xml" --include="*.txt" \
  | xargs sed -i "s|https://norterockradiov1.vercel.app|https://TU-DOMINIO.com|g"
```

### Después de desplegar (Vercel)

1. Despliega el repositorio en [Vercel](https://vercel.com) como proyecto **estático**
   (*Framework Preset*: *Other*, *Output Directory*: `.`) y verifica que
   `https://norterockradiov1.vercel.app/sitemap.xml` responde **200**.
2. Registra el sitio en [Google Search Console](https://search.google.com/search-console) y envía `sitemap.xml`.
3. Registra también en [Bing Webmaster Tools](https://www.bing.com/webmasters) (incluye la verificación automática con Search Console).
4. Comparte alguna página en [Facebook Sharing Debugger](https://developers.facebook.com/tools/debug/) y en [Twitter/X Card Validator](https://cards-dev.twitter.com/validator) para validar las tarjetas.
5. Ejecuta [PageSpeed Insights](https://pagespeed.web.dev/) para comprobar el rendimiento en móvil y escritorio.
