# Portfolio — Alberto García Ríos

Portfolio personal de Alberto García Ríos, desarrollador full-stack .NET & React.

- **Producción:** <https://albertogrdev.netlify.app/>
- **Stack:** React 19, TypeScript, Vite 8, Tailwind CSS 4 y React Router 7.
- **Formulario:** Supabase Edge Function (Deno) + Resend. Sin SDK de Supabase en el navegador.
- **Asistente:** AI Portfolio Assistant flotante con Gemini + Supabase Edge Function. La API key de Gemini vive solo en los secretos de Supabase.

## Requisitos

- Node.js 22 LTS o superior.
- npm.

## Desarrollo

```bash
npm install
cp .env.example .env   # PowerShell: Copy-Item .env.example .env
npm run dev
```

Rellena `.env` con las variables de la siguiente sección. Sin las variables de
Supabase el sitio funciona, pero el formulario de contacto muestra que el envío
no está disponible.

## Variables de entorno

| Variable                   | Obligatoria | Uso                                                                 |
| -------------------------- | ----------- | ------------------------------------------------------------------- |
| `VITE_SUPABASE_URL`        | Sí          | URL del proyecto de Supabase que atiende el formulario.              |
| `VITE_SUPABASE_ANON_KEY`   | Sí          | Clave pública (`anon`) usada como cabecera del gateway.              |
| `VITE_GA_MEASUREMENT_ID`   | No          | ID de GA4 (`G-XXXXXXXXXX`). Sin él no se carga analítica.            |

Las variables `VITE_*` se incrustan en el bundle durante el build: si cambias
una, vuelve a desplegar. No pongas secretos aquí; la `service_role` solo vive en
los secretos de la Edge Function.

El asistente virtual reutiliza `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`:
no necesita variables nuevas en el frontend. La clave de Gemini **nunca** va en
`.env` ni en una variable `VITE_*`.

## Scripts

| Script              | Qué hace                                            |
| ------------------- | --------------------------------------------------- |
| `npm run dev`       | Servidor de desarrollo con HMR.                     |
| `npm run build`     | Comprueba tipos y genera `dist/`.                   |
| `npm run preview`   | Sirve el build de producción en local.              |
| `npm run lint`      | ESLint sobre todo el proyecto.                      |
| `npm run screenshots` | Capturas de las rutas con Playwright.             |
| `npm run seed:knowledge` | Sincroniza `knowledge/*.md` con Supabase.       |
| `npm run test:e2e`  | Pruebas Playwright (incluye el asistente).           |

## Formulario de contacto

Flujo: navegador → Edge Function `send-contact-email` → Supabase (tabla
`portfolio.mensajes`) + Resend (aviso por correo). La función guarda y envía de
forma independiente: si falla una parte, la otra se intenta igualmente.

### Puesta en marcha en Supabase

1. Crea un proyecto en [supabase.com](https://supabase.com).
2. Aplica la migración `supabase/migrations/001_contact_messages_rls.sql` desde
   el SQL Editor o con `npx supabase db push`.
3. Expón el esquema `portfolio` en **Project Settings → API → Exposed schemas**.
   En local, añade `"portfolio"` a `api.schemas` en `supabase/config.toml`.
4. Configura Resend: crea una API key y verifica el dominio remitente. Mientras
   no tengas dominio verificado, `onboarding@resend.dev` solo puede enviar a la
   cuenta propietaria.
5. Despliega la función y define sus secretos:

```bash
npx supabase login
npx supabase link --project-ref <project-ref>
npx supabase functions deploy send-contact-email
npx supabase secrets set \
  RESEND_API_KEY=re_xxxxxxxxx \
  RESEND_TO_EMAIL=tu@correo.com \
  RESEND_FROM_EMAIL="Portfolio <contacto@tudominio.com>" \
  ALLOWED_ORIGIN=https://albertogrdev.netlify.app
```

`SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY` los inyecta Supabase
automáticamente en la función. `ALLOWED_ORIGIN` acepta varios orígenes separados
por comas; si se omite, CORS queda abierto.

## Asistente virtual (AI Portfolio Assistant)

Flujo: navegador → Edge Function `portfolio-assistant` → Supabase
(`portfolio.ai_*`) + Gemini. El navegador no usa el SDK de Supabase ni conoce la
API key de Gemini.

```
React (botón + ventana de chat)
   │  POST /functions/v1/portfolio-assistant
   ▼
Edge Function (Deno)
   ├─ valida la sesión anónima y aplica rate limit
   ├─ lee el conocimiento y los últimos mensajes de Supabase
   ├─ llama a Gemini con la clave guardada como secreto
   └─ guarda el turno y devuelve la respuesta
```

### Tablas y seguridad

Las migraciones `002_ai_assistant.sql` y `003_ai_knowledge_first_person.sql`
crean y actualizan:

| Tabla | Uso |
| --- | --- |
| `portfolio.ai_knowledge` | Información profesional verificada y editable |
| `portfolio.ai_conversations` | Sesión anónima: id, hash del token, idioma y caducidad |
| `portfolio.ai_messages` | Mensajes de cada conversación |
| `portfolio.ai_rate_limits` | Límites por IP hasheada, conversación y globales |

- RLS activo y **sin políticas para `anon`/`authenticated`**: se revocan sus
  privilegios. Solo `service_role`, dentro de la Edge Function, accede a los
  datos.
- La función genera un token aleatorio de 256 bits. El navegador lo guarda en
  `sessionStorage`; en la base de datos solo se guarda su SHA-256.
- Las conversaciones caducan a los 30 días y se borran al pulsar **Nueva
  conversación**.
- Para el rate limit se guarda un hash de la IP con sal, nunca la IP en claro.
- El asistente no analiza ofertas ni hace tareas ajenas al perfil. Si no tiene
  un dato verificado, lo dice y remite al formulario de contacto.

### Puesta en marcha

1. Aplica las migraciones (o `npx supabase db push`):

   ```bash
   npx supabase link --project-ref <project-ref>
   npx supabase db push
   ```

2. Expón el esquema `portfolio` en **Project Settings → API → Exposed schemas**.
   En local, añade `"portfolio"` a `api.schemas` en `supabase/config.toml`.

3. Define los secretos. No los pegues en el chat ni en el repositorio:

   ```bash
   npx supabase secrets set \
     GEMINI_API_KEY="TU_API_KEY" \
     GEMINI_MODEL="gemini-3.5-flash-lite" \
     ALLOWED_ORIGINS="https://albertogrdev.netlify.app,http://localhost:5173,http://localhost:4173"
   ```

   `SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY` los inyecta Supabase
   automáticamente. Límites opcionales (valores por defecto entre paréntesis):

   ```bash
   npx supabase secrets set \
     AI_GLOBAL_RPM=6 AI_GLOBAL_RPD=800 \
     AI_IP_RPM=4 AI_IP_RPD=30 AI_SESSION_RPH=15 \
     AI_HISTORY_IP_RPM=20
   ```

   Ajusta los RPM/RPD a los que te muestre AI Studio para tu proyecto. El plan
   gratuito de Gemini puede usar el contenido para mejorar sus productos; está
   avisado en el chat y en `/privacidad`.

4. Despliega la función:

   ```bash
   npx supabase functions deploy portfolio-assistant
   ```

5. Para probar la función en local:

   ```bash
   # supabase/functions/.env está gitignored
   supabase functions serve portfolio-assistant --env-file supabase/functions/.env
   ```

### Actualizar el conocimiento

El contenido vive en `knowledge/*.md`, separado por secciones `##`. Para
sincronizarlo con Supabase, usa la `service_role` solo en tu terminal:

```powershell
$env:SUPABASE_URL="https://<ref>.supabase.co"
$env:SUPABASE_SERVICE_ROLE_KEY="<service-role-key>"
npm run seed:knowledge
```

El script hace upsert por `(category, title)` y no borra entradas retiradas. Para
desactivar una entrada, pon `enabled = false` desde el SQL Editor o bórrala.

### Idioma

La interfaz detecta `navigator.languages` (ES/EN, español por defecto) y no
muestra selector de idioma: el visitante no tiene que elegirlo. La IA responde
siempre en el idioma del último mensaje, aunque el historial o la interfaz estén
en otro idioma, y mantiene el contexto con los últimos mensajes guardados.

El asistente habla en primera persona: el conocimiento de `knowledge/*.md` está
redactado como si fuera Alberto, y el prompt convierte a primera persona
cualquier ficha que llegue en tercera persona.

## Despliegue en Netlify

El repositorio está pensado para Netlify:

- **Build command:** `npm run build`
- **Publish directory:** `dist`
- **Node:** 22 LTS

`public/_redirects` contiene la regla de SPA (`/* /index.html 200`), necesaria
para que rutas como `/projects/berta` funcionen al entrar directamente. Define
las variables `VITE_*` en **Site configuration → Environment variables** antes
de desplegar.

> Si cambias de hosting, replica la regla de SPA. En GitHub Pages además hay que
> ajustar `base` en Vite y `basename` en el Router.

## Analítica y privacidad

- Google Analytics 4 solo se inicializa en builds de producción
  (`import.meta.env.PROD`) y después de que el usuario acepte el aviso de
  cookies.
- La elección se guarda en `localStorage` con la clave
  `portfolio-analytics-consent`.
- `/privacidad` documenta el tratamiento de datos y el botón **Cookies** del pie
  permite cambiar o retirar el consentimiento. Al retirarlo se borran las
  cookies `_ga`, `_ga_*` y `_gid`.
- Para probar el aviso en local: `localStorage.removeItem("portfolio-analytics-consent")`
  y recarga.

## Estructura

```
src/
  components/   Vistas y piezas de interfaz
    assistant/  Widget, ventana, mensajes e i18n del asistente
  data/         Contenido de proyectos y perfil
  hooks/        Metadatos, scroll, consentimiento y chat
  lib/          Clientes del formulario y del asistente
  utils/        Analítica y almacenamiento de consentimiento
knowledge/      Base de conocimiento editable (Markdown)
scripts/        Utilidades locales (capturas y seed de conocimiento)
supabase/
  functions/send-contact-email/
  functions/portfolio-assistant/
  migrations/
public/         Fuentes, imágenes, CV, favicon y _redirects
```

## Comprobaciones antes de publicar

```bash
npm run lint
npm run build
```

Después, revisa en producción el formulario real (guarda en Supabase y llega el
correo), el aviso de cookies en una ventana privada y el asistente: abre el
chat, envía una pregunta en español y otra en inglés, y comprueba que «Nueva
conversación» limpia el historial.
