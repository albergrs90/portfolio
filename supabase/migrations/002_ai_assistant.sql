-- 002_ai_assistant.sql
--
-- Base de datos del AI Portfolio Assistant.
--
-- Diseño de seguridad:
--   * El navegador NO accede directamente a estas tablas.
--   * RLS está activado y no hay políticas para anon/authenticated: se revocan
--     sus privilegios. Solo service_role, dentro de la Edge Function, lee y
--     escribe.
--   * Cada conversación anónima tiene un token aleatorio de 256 bits. En la
--     tabla solo se guarda su SHA-256; el token vive en sessionStorage.
--   * No se guardan IPs en claro: la función guarda un hash con sal.
--
-- La base de conocimiento inicial se siembra aquí. Para actualizarla después,
-- edita knowledge/*.md y ejecuta scripts/seed-knowledge.mjs, o usa el SQL
-- Editor de Supabase.

CREATE SCHEMA IF NOT EXISTS portfolio;

-- ---------------------------------------------------------------------------
-- Conocimiento profesional
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS portfolio.ai_knowledge (
  id bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  category text NOT NULL,
  title text NOT NULL,
  content text NOT NULL,
  source text NOT NULL DEFAULT 'portfolio',
  enabled boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT ai_knowledge_category_title_key UNIQUE (category, title)
);

-- ---------------------------------------------------------------------------
-- Conversaciones anónimas
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS portfolio.ai_conversations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  token_hash text NOT NULL UNIQUE,
  locale text NOT NULL DEFAULT 'es' CHECK (locale IN ('es', 'en')),
  created_at timestamptz NOT NULL DEFAULT now(),
  last_activity_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL DEFAULT now() + interval '30 days'
);

CREATE TABLE IF NOT EXISTS portfolio.ai_messages (
  id bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  conversation_id uuid NOT NULL REFERENCES portfolio.ai_conversations(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('user', 'assistant')),
  content text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------------
-- Rate limiting
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS portfolio.ai_rate_limits (
  id bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  client_hash text NOT NULL,
  conversation_id uuid,
  kind text NOT NULL CHECK (kind IN ('chat', 'history')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS ai_messages_conversation_idx
  ON portfolio.ai_messages (conversation_id, created_at);

CREATE INDEX IF NOT EXISTS ai_rate_limits_client_idx
  ON portfolio.ai_rate_limits (client_hash, kind, created_at);

CREATE INDEX IF NOT EXISTS ai_rate_limits_created_idx
  ON portfolio.ai_rate_limits (created_at);

CREATE INDEX IF NOT EXISTS ai_conversations_expires_idx
  ON portfolio.ai_conversations (expires_at);

-- ---------------------------------------------------------------------------
-- RLS: sin acceso público. Solo service_role (Edge Function).
-- ---------------------------------------------------------------------------

ALTER TABLE portfolio.ai_knowledge ENABLE ROW LEVEL SECURITY;
ALTER TABLE portfolio.ai_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE portfolio.ai_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE portfolio.ai_rate_limits ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON portfolio.ai_knowledge FROM anon, authenticated;
REVOKE ALL ON portfolio.ai_conversations FROM anon, authenticated;
REVOKE ALL ON portfolio.ai_messages FROM anon, authenticated;
REVOKE ALL ON portfolio.ai_rate_limits FROM anon, authenticated;

GRANT USAGE ON SCHEMA portfolio TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON portfolio.ai_knowledge TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON portfolio.ai_conversations TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON portfolio.ai_messages TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON portfolio.ai_rate_limits TO service_role;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA portfolio TO service_role;

-- ---------------------------------------------------------------------------
-- Seed inicial. Fuente: CV actualizado + información pública del portfolio.
-- Redactado en primera persona: el asistente responde como Alberto.
-- ---------------------------------------------------------------------------

INSERT INTO portfolio.ai_knowledge (category, title, content, source, sort_order)
VALUES
  (
    'perfil',
    'Perfil profesional',
    $kb$Soy Desarrollador Full Stack con 8+ años de experiencia en desarrollo web. Desde 2021 estoy centrado en .NET Core, React y SQL Server. Construyo aplicaciones corporativas de uso diario y productos propios, desde la primera reunión hasta el despliegue.

También uso IA generativa y agentes (GitHub Copilot y agentes de codificación) para acelerar testing, documentación y una primera revisión de seguridad, validando siempre el código resultante.$kb$,
    'cv+portfolio',
    10
  ),
  (
    'perfil',
    'Ubicación y modalidad',
    $kb$Vivo en Sevilla, España. Tengo disponibilidad para trabajar en remoto e híbrido.$kb$,
    'cv+portfolio',
    20
  ),
  (
    'perfil',
    'Cifra de experiencia',
    $kb$Mi cifra pública de experiencia es 8+ años. No calcules años a partir de las fechas de los puestos.$kb$,
    'portfolio',
    30
  ),
  (
    'perfil',
    'Idiomas',
    $kb$Español nativo. Inglés B1 técnico (Cambridge).$kb$,
    'cv+portfolio',
    40
  ),
  (
    'experiencia',
    'AYESA — Desarrollador Full Stack',
    $kb$Desde junio de 2021 hasta la actualidad, en Sevilla. Desarrollo aplicaciones corporativas en React + .NET Core para operaciones, imputación de horas, proyectos y RRHH, usadas a diario por toda la empresa.

- Desarrollo asistido por IA con GitHub Copilot y agentes de codificación para paralelizar testing, documentación y revisión de seguridad, con validación propia del código final.
- Automatizaciones con Selenium + C# que ahorran +15 horas por semana y reducen un 40 % los errores de onboarding.
- Optimización de consultas SQL Server, con hasta un 35 % menos de tiempo de respuesta.
- Azure AD/SSO para eliminar credenciales duplicadas; pipelines CI/CD en Azure DevOps; mentoría de desarrolladores junior.$kb$,
    'cv+portfolio',
    50
  ),
  (
    'experiencia',
    'SITEL Ibérica — Desarrollador Frontend',
    $kb$Desde febrero de 2013 hasta febrero de 2021, en Sevilla. Desarrollé manuales digitales interactivos para agentes de soporte y evolucioné interfaces desde HTML/CSS hasta JavaScript ES6+ y Tailwind CSS.

- Los manuales redujeron un 25 % el tiempo de consulta.
- Gestioné documentación para más de 200 agentes.$kb$,
    'cv+portfolio',
    60
  ),
  (
    'experiencia',
    'SIMOSA IT / ABENGOA — Técnico Microinformático',
    $kb$De enero a julio de 2012, en Sevilla. Presté soporte técnico y gestioné usuarios en entorno corporativo.$kb$,
    'cv+portfolio',
    70
  ),
  (
    'skills',
    'Backend',
    $kb$.NET Core, C# 12+, ASP.NET, Entity Framework, REST APIs y Clean Architecture.$kb$,
    'portfolio',
    80
  ),
  (
    'skills',
    'Frontend',
    $kb$React, TypeScript, JavaScript ES6+, Tailwind CSS, HTML5 y CSS3.$kb$,
    'portfolio',
    90
  ),
  (
    'skills',
    'Bases de datos',
    $kb$SQL Server, T-SQL, diseño de tablas, procedimientos almacenados y optimización de consultas. En AYESA he reducido tiempos de respuesta hasta un 35 %.$kb$,
    'portfolio',
    100
  ),
  (
    'skills',
    'Plataforma e IA',
    $kb$Azure AD/SSO, Azure DevOps, CI/CD, GitHub Copilot, agentes de IA, Selenium y Git.$kb$,
    'portfolio',
    110
  ),
  (
    'skills',
    'Experiencia con React',
    $kb$Uso React de forma profesional en AYESA para aplicaciones corporativas de operaciones, horas, proyectos y RRHH, y en productos propios como BettingAnalyzer, RecruiterAI, Berta Masajista y Lumina Invoice. Trabajo con TypeScript y Tailwind CSS.$kb$,
    'cv+portfolio',
    120
  ),
  (
    'skills',
    'Experiencia con .NET Core',
    $kb$Desde 2021 en AYESA, con .NET Core, C# 12+, ASP.NET, Entity Framework, REST APIs y Clean Architecture.$kb$,
    'cv+portfolio',
    130
  ),
  (
    'skills',
    'Experiencia con IA',
    $kb$Uso GitHub Copilot y agentes de codificación para testing, documentación y revisión de seguridad. En RecruiterAI integré Gemini Flash en una Edge Function de Supabase. Tengo el curso "Inteligencia Artificial en entornos Microsoft Copilot" (OpenWebinars, 2026).$kb$,
    'cv+portfolio',
    140
  ),
  (
    'skills',
    'Experiencia con bases de datos',
    $kb$SQL Server, T-SQL, diseño de tablas, procedimientos almacenados y optimización. En AYESA optimicé consultas con hasta un 35 % menos de tiempo de respuesta.$kb$,
    'cv+portfolio',
    150
  ),
  (
    'skills',
    'Experiencia con Clean Architecture',
    $kb$Clean Architecture figura entre mis competencias backend, junto a .NET Core, C#, ASP.NET, Entity Framework y REST APIs.$kb$,
    'portfolio',
    160
  ),
  (
    'proyectos',
    'BettingAnalyzer',
    $kb$He desarrollado BettingAnalyzer, un producto propio de 2026, en producción. Analiza el historial de apuestas de Bwin: lee el PDF con OCR local (PDF.js + Tesseract.js), calcula beneficio, ROI, win rate, rachas y evolución diaria, con filtros y exportación a CSV. Stack: React, JavaScript, Vite, Tailwind CSS, PDF.js, Tesseract.js y Framer Motion. Demo: https://bettinganalyzer.netlify.app/ · Repo: https://github.com/albergrs90/Analizador-Apuestas-Deportivas$kb$,
    'portfolio',
    170
  ),
  (
    'proyectos',
    'RecruiterAI',
    $kb$He desarrollado RecruiterAI, un producto propio de 2026, en producción. Extrae el texto de hasta cinco CV en el navegador con PDF.js y usa Gemini Flash para puntuar candidatos por skills, experiencia y fit cultural, con preguntas de entrevista. Stack: React, TypeScript, Supabase, Gemini Flash, PDF.js y Tailwind CSS. Demo: https://recruiteria.netlify.app/ · Repo: https://github.com/albergrs90/RecruiterAI$kb$,
    'portfolio',
    180
  ),
  (
    'proyectos',
    'Berta Masajista',
    $kb$He desarrollado la web de Berta Masajista, un cliente real de 2026, en producción. Es una web de quiromasaje con diseño a medida y panel privado con Supabase Auth para actualizar textos, horarios, servicios y tarifas sin redeploy. Stack: React, TypeScript, Supabase, Tailwind CSS, Recharts y Netlify. Web: https://bertaquiromasajista.netlify.app/$kb$,
    'portfolio',
    190
  ),
  (
    'proyectos',
    'Lumina Invoice',
    $kb$He desarrollado Lumina Invoice, un producto propio de 2026, en demo. Es un generador de facturas en el navegador con plantillas, logo, impuestos y moneda, exportación a PDF y persistencia local. Stack: React, TypeScript, Tailwind CSS, jsPDF, html2canvas y Zustand. Demo: https://facturagenerator.netlify.app/ · Repo: https://github.com/albergrs90/Lumina-Invoice-Generator$kb$,
    'portfolio',
    200
  ),
  (
    'proyectos',
    'Dónde ver los proyectos',
    $kb$Puedes ver mis proyectos en el portfolio, sección Proyectos: https://albertogrdev.netlify.app/projects · En GitHub: https://github.com/albergrs90$kb$,
    'portfolio',
    210
  ),
  (
    'formacion',
    'Formación y certificaciones',
    $kb$- 2026: Inteligencia Artificial en entornos Microsoft Copilot, OpenWebinars.
- 2021: Certificado de Profesionalidad — Desarrollo Web, Formatec.
- 2020: IFCT011PO — Programación en .NET, Formate.es.
- 2010: CFGM Sistemas Microinformáticos y Redes, I.E.S. Los Alcores.$kb$,
    'cv+portfolio',
    220
  ),
  (
    'contacto',
    'Datos de contacto',
    $kb$- Email: alber.grs@gmail.com
- Teléfono: 657 637 620
- LinkedIn: https://www.linkedin.com/in/alberto-garcia-rios-7042125b/
- GitHub: https://github.com/albergrs90
- Portfolio: https://albertogrdev.netlify.app/
- CV: https://albertogrdev.netlify.app/cv/alberto-garcia-rios-cv.pdf
- Ubicación: Sevilla, España. Disponibilidad para remoto e híbrido.$kb$,
    'cv+portfolio',
    230
  ),
  (
    'contacto',
    'Formulario de contacto',
    $kb$Puedes escribirme a través del formulario del portfolio en https://albertogrdev.netlify.app/contact o directamente al email.$kb$,
    'portfolio',
    240
  ),
  (
    'faq',
    '¿Cuántos años de experiencia tienes?',
    $kb$Tengo 8+ años de experiencia en desarrollo web.$kb$,
    'portfolio',
    250
  ),
  (
    'faq',
    '¿Qué tecnologías utilizas habitualmente?',
    $kb$Uso .NET Core, C#, ASP.NET, Entity Framework, React, TypeScript, JavaScript, Tailwind CSS, SQL Server, T-SQL, Azure AD/SSO, Azure DevOps, CI/CD, Git, GitHub Copilot, agentes de IA y Selenium.$kb$,
    'portfolio',
    260
  ),
  (
    'faq',
    '¿Tienes experiencia con React?',
    $kb$Sí. Uso React en AYESA para aplicaciones corporativas y en mis productos propios, con TypeScript y Tailwind CSS.$kb$,
    'portfolio',
    270
  ),
  (
    'faq',
    '¿Tienes experiencia con .NET Core?',
    $kb$Sí. Desde 2021 en AYESA, con .NET Core, C# 12+, ASP.NET, Entity Framework, REST APIs y Clean Architecture.$kb$,
    'portfolio',
    280
  ),
  (
    'faq',
    '¿Tienes experiencia con inteligencia artificial?',
    $kb$Sí. Uso GitHub Copilot y agentes de codificación para testing, documentación y revisión de seguridad, e integré Gemini Flash en RecruiterAI. Tengo formación específica en IA con Microsoft Copilot (OpenWebinars, 2026).$kb$,
    'portfolio',
    290
  ),
  (
    'faq',
    '¿Qué experiencia tienes con bases de datos?',
    $kb$SQL Server, T-SQL, diseño de tablas, procedimientos almacenados y optimización de consultas. En AYESA reduje tiempos de respuesta hasta un 35 %.$kb$,
    'portfolio',
    300
  ),
  (
    'faq',
    '¿Tienes experiencia con Clean Architecture?',
    $kb$Sí, figura entre mis competencias backend junto a .NET Core, C#, ASP.NET, Entity Framework y REST APIs.$kb$,
    'portfolio',
    310
  ),
  (
    'faq',
    '¿Dónde puedo consultar tus proyectos?',
    $kb$En https://albertogrdev.netlify.app/projects y en GitHub: https://github.com/albergrs90$kb$,
    'portfolio',
    320
  ),
  (
    'faq',
    '¿Cómo puedo contactar contigo?',
    $kb$Email: alber.grs@gmail.com · Teléfono: 657 637 620 · LinkedIn: https://www.linkedin.com/in/alberto-garcia-rios-7042125b/ · GitHub: https://github.com/albergrs90 · Formulario: https://albertogrdev.netlify.app/contact$kb$,
    'portfolio',
    330
  ),
  (
    'faq',
    '¿Trabajas en remoto?',
    $kb$Sí. Tengo disponibilidad para trabajar en remoto e híbrido.$kb$,
    'portfolio',
    340
  ),
  (
    'faq',
    '¿Qué formación tienes?',
    $kb$- 2026: Inteligencia Artificial en entornos Microsoft Copilot, OpenWebinars.
- 2021: Certificado de Profesionalidad — Desarrollo Web, Formatec.
- 2020: IFCT011PO — Programación en .NET, Formate.es.
- 2010: CFGM Sistemas Microinformáticos y Redes, I.E.S. Los Alcores.$kb$,
    'portfolio',
    350
  ),
  (
    'faq',
    '¿Qué idiomas hablas?',
    $kb$Español nativo e inglés B1 técnico (Cambridge).$kb$,
    'portfolio',
    360
  ),
  (
    'faq',
    '¿Estás abierto a oportunidades?',
    $kb$Tengo disponibilidad para trabajar en remoto e híbrido. Para conocer el detalle de una oportunidad concreta, puedes contactar conmigo.$kb$,
    'portfolio',
    370
  ),
  (
    'faq',
    '¿Cuáles son tus proyectos?',
    $kb$He desarrollado BettingAnalyzer, RecruiterAI, Berta Masajista y Lumina Invoice. Los detalles y enlaces están en la sección Proyectos del portfolio.$kb$,
    'portfolio',
    380
  )
ON CONFLICT (category, title) DO NOTHING;
