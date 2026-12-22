# CLAUDE.md — Sitio web de Appunto

Contexto del proyecto para sesiones de Claude Code. Complementa (no reemplaza) las preferencias globales del usuario.

## Qué es esto

Sitio web corporativo de **Appunto MX, S.A. de C.V.** — consultoría de negocio y tecnología en Querétaro, México. Su línea principal son las **implementaciones de IA** (desde nov 2026), sobre **Odoo** (ERP) y **Qlik** (integración y analítica de datos).

- Producción: <https://appunto.mx> (también `appunto-web.vercel.app`)
- CTA principal en todo el sitio: `https://appunto-mx.odoo.com/book/EU30` ("Agenda un diagnóstico gratuito")
- Contacto: contacto@appunto.mx · WhatsApp `https://wa.me/524464066544` (Business simple). La landing `jornada/` usa el WhatsApp integrado con Meta y Odoo, `https://wa.me/524429253989`, para que los leads de campaña lleguen al CRM; así lo pidió Eduardo el 19 nov 2026.

## Stack

**Sitio estático puro. No hay build, no hay framework, no hay `package.json`.**

- HTML plano, un archivo por página.
- **Tailwind CSS vía CDN** (`https://cdn.tailwindcss.com`) con la config de tema **inline en el `<head>` de cada página**. No hay `tailwind.config.js`.
- Fuentes: Manrope (headline) + Inter (body) + Material Symbols Outlined, desde Google Fonts.
- JS: `chatbot.js` (widget del asistente, vanilla JS) cargado con `defer` en todas las páginas.
- Backend: dos funciones serverless de Vercel en `api/` (CommonJS, `module.exports = async function handler(req, res)`).
- Deploy: Vercel, **auto-deploy en cada `git push` a `master`**. `vercel.json` sirve la raíz tal cual (`outputDirectory: "."`, sin build command).

- Medición: GA4 (`G-GDXKBMMKZ9`) inline en cada página + **Meta Pixel en [meta-pixel.js](meta-pixel.js)**, cargado con `<script async src="/meta-pixel.js">` justo debajo de GA4 en las 9 páginas (jornada incluida). El ID vive solo en ese archivo; con `PIXEL_ID` vacío no carga nada. Manda `PageView`, `Schedule` (clic a la agenda), `Contact` (WhatsApp/mailto) y `Lead` (formulario de jornada, en su `<script>`). El aviso de privacidad (§6) lo menciona; si se agrega otra herramienta de rastreo, agrégala ahí también.

⚠️ `css/styles.css` y `js/main.js` son **legacy y no están enlazados por ninguna página**. No los edites esperando que afecten el sitio.

## Estructura

```
index.html              Home
soluciones.html         Soluciones (IA + Qlik + Odoo)
industrias.html         6 industrias atendidas
nosotros.html           Quiénes somos
contacto.html           Contacto (email, WhatsApp, booking). NO tiene formulario
odoo/index.html         Landing de Odoo (+ carpetas con videos/imágenes por módulo)
qlik/index.html         Landing de Qlik
ia/index.html           Implementaciones de IA (línea principal desde nov 2026)
jornada/index.html      Landing de campaña: registro electrónico de jornada (reforma LFT). Ver abajo
webinar/                Webinar del 10 dic 2026, RETIRADO: redirige a /jornada/. Quedan img/ y el .ics. Ver abajo
avisodeprivacidad/      Aviso de Privacidad Integral (LFPDPPP)
api/contact.js          Crea lead en Odoo CRM. Lo usan los formularios de jornada/ y webinar/
api/chat.js             Proxy a OpenAI gpt-4o-mini para el chatbot
chatbot.js              Widget del chatbot (frontend)
logos/ images/ img_industrias/   Assets
*.md                    Documentación y copy de referencia (no se publican)
```

**Rutas:** las páginas de raíz usan rutas relativas (`soluciones.html`, `logos/…`); las de subcarpeta usan `../` (`../soluciones.html`, `../chatbot.js`). Los assets globales (`/favicon.svg`, `/avisodeprivacidad`) sí usan raíz absoluta. Respeta el patrón según dónde vive el archivo.

## Convenciones al editar

1. **Todo cambio de layout/estilo se hace en el HTML con clases Tailwind**, no en CSS externo.
2. **La consistencia entre páginas es manual.** Nav, footer, GA4, favicon y chatbot están duplicados en los 9 HTML (las 8 de siempre + `ia/`; `jornada/` va aparte). Si tocas uno de esos bloques, tócalos **todos** — verifica con `grep -l` antes de declarar terminado.
3. Paleta (definida en el `tailwind.config` inline de cada página):
   - `primary` `#31728D` (Calypso) · `primary-container` `#215c75`
   - `tertiary` `#991199` (Violet Eggplant) — solo para acentos y overlines
   - `surface` `#F4F1ED` · `surface-container-low` `#ebe6e0` · `surface-container-lowest` `#ffffff`
   - `on-surface` `#191c1e` · `on-surface-variant` `#404547` · `outline-variant` `#cad1d6`
4. Guía de diseño completa en [DESIGN.md](DESIGN.md). Regla clave: **evitar bordes 1px sólidos** para separar secciones; usar cambios de superficie.
5. Copy de referencia (el texto "oficial" de cada sección) en [contenido-web.md](contenido-web.md), [odoo/contenido-web-odoo.md](odoo/contenido-web-odoo.md) y [qlik/contenido-web-qlik.md](qlik/contenido-web-qlik.md).
6. Tono del copy: tutea, directo, lenguaje de negocio (no de software vendor), sin emojis ni superlativos vacíos.
7. **Al publicar o retirar una página, actualiza [sitemap.xml](sitemap.xml)** — es manual, no hay build que lo regenere. La `<lastmod>` de cada archivo sale de `git log -1 --format=%cs -- <archivo>`.
8. **El JSON-LD de la organización está duplicado a propósito**: vive en [organization.jsonld](organization.jsonld) (servido por Link header, para agentes) y también inline en el `<head>` de [index.html](index.html) (para Google, que no sigue `rel="describedby"`). Sin build no hay forma de generarlo de uno solo. **Si cambias uno, cambia el otro.** Las demás páginas no lo repiten: lo referencian por `@id` `https://appunto.mx/#organization`.
9. **Las preguntas frecuentes estan duplicadas dentro de cada pagina**: el texto vive en el `<details>` visible y otra vez en el nodo `FAQPage` del JSON-LD. Sin build no hay forma de generar uno del otro. **Si cambias una respuesta, cambia las dos** — y revisa tambien el copy de referencia y el `SYSTEM_PROMPT` de [api/chat.js](api/chat.js), porque el chatbot vive en la misma pagina y contradecirlo se nota. Corre `node verificar-contenido.test.js` (sin credenciales, sin costo): comprueba que todo JSON-LD parsea, que cada pregunta y respuesta del `FAQPage` aparece en el texto visible, que las referencias por `@id` resuelven, y que el rango de tamano de empresa es el mismo en todo el sitio.
10. La imagen de Open Graph es `images/og-appunto.png` (1200×630), una sola para todo el sitio. Se regenera con Pillow desde el logo horizontal y la paleta; no la edites a mano si puedes rehacerla.

### `middleware.js` — negociación de Markdown

Edge Middleware que devuelve Markdown cuando la petición trae `Accept: text/markdown`. Cualquier otra petición sale por el camino rápido en las primeras dos líneas y recibe el HTML normal.

Dos cosas verificadas empíricamente que conviene no re-descubrir:

1. **Los `rewrites` de `vercel.json` NO se disparan sobre rutas con archivo estático** — el sistema de archivos se resuelve antes. Por eso es middleware y no un rewrite.
2. Devolver `undefined` desde el middleware continúa al manejo normal. El sitio queda intacto.

El Markdown se genera **al vuelo desde el propio HTML**, no de archivos `.md` guardados. Es deliberado: sin build, unas copias `.md` a mano se desincronizarían, y servirle contenido viejo a un motor de respuesta propaga información falsa sobre la empresa. Si cambias el marcado de las páginas de forma importante, revisa que el conversor siga produciendo algo sensato.

**Ojo:** el middleware corre en *todas* las peticiones. Un error ahí tumba el sitio completo, no una página. Pruébalo siempre en el preview del PR antes de mergear.

### Qué mide (y qué no) el escáner de isitagentready.com

Es la herramienta con la que se audita este sitio. **Mide si el sitio es consumible por agentes autónomos, no AEO.** No revisa JSON-LD, canonicals, Open Graph, estructura de encabezados ni marcado `FAQPage` — justo las palancas clásicas de posicionamiento en motores de respuesta. Un score alto ahí no implica buen AEO, y viceversa. Úsalo como un insumo, no como la definición de "listo".

De sus 22 checks, para un sitio de marketing como este solo aplican unos pocos. Los que exigen `apiCatalog`, `oauthDiscovery`, `oauthProtectedResource`, `authMd`, `mcpServerCard`, `a2aAgentCard`, `agentSkills`, `webMcp` y `ard` presuponen que el sitio **es** un servicio consumible por agentes (servidor MCP, agente A2A, APIs con OAuth). Appunto no lo es; pasarlos exigiría construir esa infraestructura, no configurarla.

### Content Signals: política declarada

`robots.txt` declara `search=yes, ai-input=yes, ai-train=yes`. Decidido con el usuario en sept 2026. `ai-input` es la que importa para el objetivo del sitio: cubre RAG y grounding, o sea el uso del contenido al generar respuestas. `search` solo cubre índices y enlaces con extractos, no resúmenes de IA.

### DNS-AID: decidido NO implementar (sept 2026)

El escáner de isitagentready reporta `dnsAid: fail` y lo seguirá reportando. **Es intencional, no un pendiente.** Razones:

1. DNS-AID (`draft-mozleywilliams-dnsop-dnsaid`) es un borrador individual del IETF, sin adoptar. El propio documento dice que "no está respaldado por el IETF y no tiene posición formal en el proceso de estándares".
2. Los registros bajo `_agents` anuncian **un agente que habla MCP o A2A**, con su endpoint y capacidades. Appunto no tiene ninguno; publicarlos sería anunciar una puerta inexistente.
3. **No aporta al AEO.** Los motores de respuesta llegan por HTTP rastreando; no consultan registros DNS `_agents`.
4. El DNS lo opera Akky (`dns1-4.akkyhosting13.mx`), **sin DNSSEC** (no hay registros DS), y el borrador insiste en DNSSEC. Los paneles de registradores mexicanos con frecuencia no permiten crear registros SVCB.

Reconsiderar solo si se construye un servidor MCP real que exponga la información de Appunto. Ahí los registros apuntarían a algo que existe.

### Servicios: qué se puede afirmar públicamente

Desde el 19 nov 2026 (Team Back, confirmado por Erik) la línea principal son las **implementaciones de IA**, con página propia en [ia/index.html](ia/index.html) y declaradas en el JSON-LD de la organización, las FAQ del home, `llms.txt` y el `SYSTEM_PROMPT`. La postura es "la IA acelera, el proceso es el que dirige": se parte de un sistema de código abierto con procesos probados (Odoo) y la IA lo adapta. **Odoo** (ERP) y **Qlik** (gestión de datos) siguen como líneas de servicio, más la solución de reforma laboral en `jornada/`. No afirmes casos de cliente, cifras ni capacidades de IA que no estén en esa página: los motores de respuesta citan lo que encuentran.

### `jornada/` — landing de campaña

Landing del registro electrónico de jornada (reforma a la LFT; obligatorio por etapas según las disposiciones de la STPS, DOF 16 dic 2026: 251 o más personas, 1 may 2027; 51 a 250, 1 ene 2029; 11 a 50, 1 ene 2030; 1 a 10, exceptuadas). Rehecha en nov 2026 a partir de una versión en Netlify; el copy legal (fechas, multas, FAQ) viene de esa versión. **Es independiente del resto del sitio a propósito:** CSS propio escrito a mano en el `<head>` (no Tailwind CDN), nav y footer propios, sin `chatbot.js` (su prompt no conoce esta oferta). Las reglas de "tócalos todos" del nav y footer **no** aplican aquí.

- **Lector (dic 2026, a pedido de Cinthya):** gerente de Recursos Humanos de una empresa de más de 250 personas, la primera etapa del registro. Hero, lista "Para Recursos Humanos", FAQ y cierre le hablan a ese perfil; lo que se afirma de las reglas sale de las disposiciones Cuarta a Décima Primera del DOF.
- Cuenta regresiva al `2027-05-01T00:00:00-06:00` (primera etapa, 251 personas o más); pasada esa fecha muestra "Ya es obligatorio". Después de mayo hay que reescribir el hero. La jornada máxima de 46 horas sí empieza el 1 de enero de 2027.
- El selector "Elige cómo checa tu equipo" y el tablero del hero son datos de ejemplo en el `<script>` (objeto `OPS` y arreglo `eventos`), marcados como ilustrativos.
- `jornada/sim.js` dibuja las caritas de empleados (SVG, `window.Caras`) y la simulación que imita a Odoo en "Elige cómo checa tu equipo" (`window.SimOdoo`, una escena por pestaña). Las 4 pestañas son **modos de registro** (computadora, kiosco en tablet, lector biométrico, app móvil) con el uso ideal como subtítulo; así lo pidió Eduardo en nov 2026. **No son capturas reales**: personas ficticias, nada del Odoo de Appunto. El Odoo de la empresa no se toca para esta página.
- Botón flotante `.flota` (agenda + WhatsApp): aparece al salir del hero, baja por la orilla derecha con el scroll y se inclina con la velocidad; en móvil queda fijo abajo. Se oculta en la sección de cierre.
- Las fotos de los módulos llevan filtro gris con tinte Calypso para que combinen con el video del hero.
- `jornada/img/`: fotos de las cartas de módulos y el fondo del hero (`hero.webp` como póster + `hero.mp4` en bucle, sin audio). Generadas con IA en Higgsfield en nov 2026; las personas no son reales. El video no se carga con movimiento reducido ni con ahorro de datos.
- `jornada/infografias/`: 4 PDF "10 cosas que debes saber de la reforma de 40 horas", uno por tamaño de empresa. 7 puntos comunes + 3 por tamaño. Se generan con `herramientas/infografias-jornada.py` + `herramientas/infografias-jornada-pdf.js` (la carpeta no se publica); si cambia la ley o salen los lineamientos de la STPS, hay que rehacerlos.
- El formulario manda un lead a `/api/contact` con `reto` = qué pidió + tamaño de empresa y, al terminar, muestra el botón de descarga del PDF que corresponde al tamaño elegido. Los PDF son públicos por URL: el formulario es para captar el lead, no una barrera real.
- Las FAQ siguen la regla del punto 9: `<details>` visible y `FAQPage` deben decir lo mismo (`verificar-contenido.test.js` ya incluye esta página).
- Menciona IA como parte de la implementación (recordatorios por WhatsApp y alertas). Desde el Team Back del 19 nov 2026 el hero abre con la obligación legal ("La reforma a la Ley Federal del Trabajo obliga..."), luego las multas y luego la introducción de Odoo con IA; el mensaje prellenado de WhatsApp dice "registro electrónico de asistencia".

### `webinar/` — landing del webinar de la reforma laboral (RETIRADA)

**Retirada en dic 2026** a pedido de Eduardo (Team Back del 21 dic 2026): lo que decía sobre las reglas ya no está vigente. `vercel.json` manda `/webinar`, `/webinar/` y `/webinar/index.html`, y la raíz de `webinar.appunto.mx`, a `/jornada/` con 307 (temporal, para poder reusar las URL en otro webinar). `webinar/index.html` se borró (está en el historial de git, última versión en `2675a64`), junto con la reescritura del subdominio en `middleware.js`. Siguen publicados `webinar/img/` (los usan `herramientas/` y quizá correos ya enviados) y el `.ics`. El aviso de privacidad propio del webinar vivía solo en esa página. La campaña `webinar-reforma-laboral-2027` sigue en `api/contact.js`, sin consumidor. Lo que sigue describe la página como era, por si se rehace.

Webinar "Reforma laboral: de la obligación a la oportunidad" con Lexat y RPG Global, jueves 10 de diciembre de 2026, 1:00 a 2:00 PM hora CDMX (Erik corrigió la fecha del plan original, que decía miércoles 9). Panel: Karina Herrera (Socia de LEXAT | Socia de la Práctica Legal Laboral y Seguridad Social; cargo exacto que pidió ella), Grisel García (RPG Global, RRHH) y Eduardo Ulloa (Appunto, Sistemas / Tecnología); modera **Cinthya Flores** (con "y"). Fuente del copy: el flyer de Cinthya de dic 2026; la página repite sus frases a propósito. Independiente como `jornada/`: CSS propio, sin chatbot, rutas absolutas `/webinar/...`.

- **Lo que se acordó en el Team Back del 1 dic 2026** (no lo reviertas sin preguntar): título "Reforma laboral" sin 2027 (reemplazado el 2 dic 2026, a pedido de Karina Herrera, por "Prepara a tu empresa para el año 2027 de cara a la reciente reforma laboral en materia de reducción de jornadas laborales" con el subtítulo "De la obligación a la oportunidad: retos jurídicos, organizacionales y tecnológicos"; el h1 lleva la primera parte y el resto va en un `<small>`); formulario en la primera pantalla (cabe a 1366×768); CTA rosa `#991199`, grande; las tres tarjetas del panel en el mismo azul; la página dice solo "en línea", **nunca Google Meet** (tampoco en FAQ, calendario ni `.ics`); "RRHH", no "RH"; multas de 250 a 5,000 UMA (desde el 2 dic 2026, por las observaciones de Karina Herrera, se acota a "los incumplimientos que prevé el artículo 994, fracción IV Bis, de la LFT", porque no aplica a todo incumplimiento de jornada); sin agenda, sin diagnóstico 360°, sin enlace a appunto.mx ni a la agenda de diagnóstico; el campo de WhatsApp sin número de ejemplo.
- El formulario manda a `/api/contact` nombre, correo, WhatsApp (`+52` + 10 dígitos), empresa, `campana: 'webinar-reforma-laboral-2027'`, `empleados` (1-10, 11-50, 51-200, 201+) y, en `reto`, la etiqueta `[ReformaLaboral2027] [Lead-Webinar]`, puesto, rango y el consentimiento. Con `campana`, `api/contact.js` pone en la oportunidad el origen (`source_id`) "Webinar" y las etiquetas "Webinar Reforma Laboral 2027" y "Empleados X" (lista cerrada `CAMPANAS`; si no existen, las crea, así que el usuario de la API necesita permiso de crear en `utm.source` y `crm.tag`; si falla, crea el lead sin ellas y lo deja en el log). La etapa "Webinar: Registrado" se haría con una automatización de Odoo que filtre por esa etiqueta.
- **Aviso de privacidad propio del webinar**: `<dialog id="aviso">` al final del HTML, fuera de menús; se abre solo desde la casilla de consentimiento y el pie (`[data-aviso-abrir]`). Dice que los datos se comparten con Lexat y RPG Global para sus comunicaciones comerciales. Redactado con IA a partir de `/avisodeprivacidad/`; **pendiente de revisión de Lexat**.
- **Subdominio `webinar.appunto.mx`**: `middleware.js` reescribe solo la raíz `/` de ese host a `/webinar/` (tabla `SUBDOMINIOS`; la URL no cambia) y `api/_ratelimit.js` acepta ese origen. El dominio está dado de alta en Vercel y el CNAME `webinar` existe en el cPanel de Akky (dic 2026); mientras el dominio esté ligado a una rama de preview, las variables `ODOO_*` deben existir también en Preview. En Odoo ya existen el origen "Webinar" y las etiquetas de campaña y de empleados. Hero (v9, 2 dic 2026): las tres caritas encimadas se volvieron fotos de 104 px con nombre y "empresa · área" (`.ponentes`) y "Modera" aparte, a pedido de Erik; para que quepa el formulario se quitaron las dos viñetas del hero (repetían las cifras de retos) y en escritorio el h1 va en dos renglones. Sección de retos (v7, Erik dijo que la v6 "se veía IA"): sobria, al estilo de las páginas de Odoo; tres cifras con icono en círculo de color, "oportunidades" encerrada en un círculo a mano (`.circulo`) y la nota del DOF/STPS con la misma letra y tamaño que los textos de arriba y subrayado de pincel turquesa (Eduardo pidió quitar la letra manuscrita) (`.subrayado`, SVG en línea).
- La cuota del formulario es de 3 envíos por hora por IP (compartida con jornada/): varias personas de una misma oficina pueden toparla.
- Página de gracias: botón de Google Calendar armado en el `<script>` y `webinar/reforma-laboral-2027.ics` (alerta 15 min antes). **Sala:** `https://meet.google.com/vum-bsgz-wbq`, del evento que se creó en el Google Calendar de Erik el 2 dic 2026 (sin invitados; los invitados no ven la lista ni invitan a otros). Está en `MEET_URL` del `<script>` (la página de gracias lo muestra; el resto de la página sigue diciendo solo "en línea") y en el `.ics`. Opciones de la sala: administración del anfitrión activada, los colaboradores no comparten pantalla ni actividades, chat abierto, acceso "De confianza" con solicitud para externos. Bloquear micrófonos y cámaras de los asistentes se hace en los controles del anfitrión dentro de la reunión, no desde Calendar. Los correos y WhatsApp con el enlace dependen de las automatizaciones de Odoo, no de esta página.
- Estados por hora (zona -06:00): antes, cuenta regresiva; de 1 a 2 PM, "En vivo ahora"; después, el formulario se vuelve "Pide la grabación".
- Las fotos de los ponentes y los logos de Lexat y RPG se recortaron del flyer (baja resolución; los ponentes no mandarán originales). El logo de Lexat va sin la leyenda "AUDIT·TAX·LEGAL". `og-webinar.png` es el banner del evento a 1200×630; se renderiza con `W=1200 H=630 node herramientas/og-webinar.js . herramientas/og-webinar.html webinar/img/og-webinar.png` (Playwright, misma tipografía que la página; `DPR=2` para una versión de alta resolución, `H=675` para 16:9).
- **Contenido jurídico (2 dic 2026):** Karina Herrera (Lexat) revisó el copy y pidió validar con ella cualquier referencia legal antes de publicarla. Sus correcciones: valor probatorio del registro en el art. 132 fr. XXXIV (no el 58); límites semanales de horas extra en el art. 66 (no el 68); recargos de 100% y 200% (pago doble y triple); la multa del art. 994 fr. IV Bis no aplica a todo incumplimiento; la reforma no invalida el papel o el Excel ni obliga a usar biométricos; no presentar recomendaciones como requisitos legales.
- Mide `generate_lead` en GA4 y `CompleteRegistration` + `Lead` en el Meta Pixel.
- Diseño (v4, 1 dic 2026): fondo casi negro con retícula y manchas de luz Calypso (y una rosa abajo a la izquierda), Archivo condensado con `font-stretch`, pocos colores (azules de Appunto + rosa solo en botones). En el hero, el Ángel de la Independencia sobre Paseo de la Reforma (`webinar/img/hero-angel*.webp`, guiño a "Reforma"), **generado con IA en Higgsfield, no es foto real**; ocupa todo el fondo con el ángel a la derecha, detrás del formulario (v5, a pedido de Erik), y el formulario es un panel de vidrio oscuro (`backdrop-filter`, con respaldo opaco si el navegador no lo soporta). Tarjetas de ponentes con la foto sobre panel blanco, como en el banner. Historia: la v1 "se veía muy IA", la v2 (póster de Pinterest) quedó cargada de color, la v3 se ajustó en el Team Back y la v4 tomó el estilo del banner que Erik aprobó.
- Fecha duplicada en: texto visible, JSON-LD `Event`, `INICIO`/`FIN` del script, enlace de Google Calendar, `.ics`, `og-webinar.png` y `llms.txt`. Si cambia, cámbialas todas. Después del evento, retira la página del sitemap o déjala como página de grabación.

## Backend y secretos

Variables de entorno **configuradas en el dashboard de Vercel**, nunca en el repo (`.env` está en `.gitignore`):

- `ODOO_URL`, `ODOO_DB`, `ODOO_USER`, `ODOO_API_KEY` → usadas por `api/contact.js` (formulario de `jornada/`). Si solo existen en el entorno Production de Vercel, el formulario falla en los previews con un mensaje que manda a WhatsApp; si existen también en Preview, las pruebas en un preview crean leads reales.
- `OPENAI_API_KEY` → usada por `api/chat.js`
- `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` → contadores del rate limit de `api/chat.js`. **Opcionales**: sin ellas el endpoint sigue vivo con un contador en memoria, que es mucho más débil. Ver [CHATBOT.md](CHATBOT.md) § Control de gasto y abuso.

Ambos endpoints de `api/` comparten `api/_ratelimit.js`: lista blanca de orígenes y cuotas por IP más un tope global diario. **Los headers CORS no son la defensa** —solo deciden qué páginas pueden leer la respuesta desde el navegador; `curl` los ignora—, la cuota sí. Las cuotas son distintas por endpoint: el chat admite 10 mensajes por minuto, el formulario 3 envíos por hora, porque escribe leads en el CRM de producción.

`api/contact.js` se publica desde que existe el formulario de `jornada/`. Escribe en el CRM de producción: cualquier cambio a sus campos se verifica en el preview del PR antes de mergear.

Si tocas `api/_ratelimit.js`, corre `node api/_ratelimit.test.js` — no necesita credenciales ni cuesta nada, simula Upstash, OpenAI y Odoo.

El `SYSTEM_PROMPT` del chatbot vive **server-side** en `api/chat.js` (nunca llega al navegador). Documentación del chatbot en [CHATBOT.md](CHATBOT.md). Si cambia la oferta de servicios, industrias o el link de booking, **actualiza también ese prompt** o el bot dará información desactualizada.

## Deploy

**`master` es rama protegida: no acepta `push` directo, solo Pull Requests.**

Flujo: rama → `git push -u origin <rama>` → `gh pr create --base master`. Vercel publica una **URL de preview** en un comentario del PR; úsala para verificar antes de mergear (es la única forma de probar `robots.txt`, `.vercelignore`, headers o cualquier cosa que dependa del servidor). El merge a `master` despliega a producción en ~1 min.

`deploy.bat` y la task de VS Code hacen `add + commit + push` directo — **ya no funcionan** con la protección de rama.

**Pide confirmación al usuario antes de mergear un PR** — eso es lo que va a producción.

## Estado conocido / deuda técnica

- **URLs duplicadas: redirigidas solo en parte.** `vercel.json` manda `/index.html`, `/odoo/index.html`, `/qlik/index.html` y `/avisodeprivacidad/index.html` a su forma con `/` final (308 permanente, que Google trata igual que un 301). Siguen respondiendo 200 sin redirigir las variantes sin barra (`/odoo`, `/qlik`, `/avisodeprivacidad`): una regla `/odoo` → `/odoo/` en `redirects` puede hacer bucle porque el matcher de Vercel trata la barra final como opcional, y `trailingSlash: true` cambia el comportamiento de todo el sitio. Probarlo en un preview antes de añadirlo. La declaración (`sitemap.xml`, `canonical`, enlaces internos) ya apunta a la forma con barra.
- **Formularios:** el único es el de la infografía en `jornada/`, que llama a `api/contact.js` (publicado desde nov 2026; ya no está en `.vercelignore`). `contacto.html` sigue sin formulario: solo email, WhatsApp y el booking.
- **`www.appunto.mx` no resuelve** (fallo de conexión, no redirección). Quien lo teclee ve un error.
- `AGENTS.md` (contexto para otros agentes) y este `CLAUDE.md` se solapan a propósito: `AGENTS.md` es la versión corta con las zonas prohibidas; este archivo es la referencia completa.
- **Menú:** desde el 19 nov 2026 el nav es Inicio · Soluciones ▾ · Industrias · Nosotros · Contacto. Qlik y Odoo ya no van arriba: Soluciones es un desplegable (hover y foco, solo CSS con `group-hover`/`group-focus-within`) con Implementaciones de IA (`ia/`), ERP (`odoo/`), Gestión de datos (`qlik/`) y Reforma laboral (`jornada/`); el texto "Soluciones" sigue enlazando a `soluciones.html`. En odoo/, qlik/ e ia/ se marca Soluciones como activo y la subopción lleva `aria-current`. La columna "Soluciones" del footer lista las mismas cuatro. Bajo 1024px el nav muestra el logo y un botón (`#menu-movil-boton`, SVG en línea, no Material Symbols porque tres páginas no cargan esa fuente) que abre `#menu-movil` con los enlaces (las cuatro soluciones sangradas bajo Soluciones) y el CTA. El JS es un `<script>` corto dentro del `<nav>`; cierra con Escape y al pasar a escritorio. El nav es idéntico en las 9 páginas salvo el prefijo `../` y el enlace activo.
- Assets pesados versionados en git: `OdooAppuntoDemoComercial.mp4` (~10 MB) y `qlik_espanol.mp4` (~11 MB).

## Git

Repo remoto en GitHub bajo la cuenta **erikmoreno-create** (la cuenta diaria del usuario es `erikjmm14` — usar `gh auth switch` si hace falta). Rama principal: `master`.
