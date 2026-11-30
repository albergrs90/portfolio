// scripts/seed-knowledge.mjs
//
// Sincroniza knowledge/*.md con portfolio.ai_knowledge.
//
// Uso (PowerShell):
//   $env:SUPABASE_URL="https://<ref>.supabase.co"
//   $env:SUPABASE_SERVICE_ROLE_KEY="<service-role-key>"
//   npm run seed:knowledge
//
// La service_role solo se usa en este script local. Nunca debe ir en .env ni
// en variables VITE_*. El script hace upsert por (category, title): no borra
// entradas que ya no estén en los Markdown; desactívalas o bórralas desde el
// SQL Editor si quieres retirarlas.

import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import process from "node:process";

const SUPABASE_URL = process.env.SUPABASE_URL?.replace(/\/+$/, "");
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
  console.error(
    "Faltan SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY en el entorno.\n" +
      'PowerShell: $env:SUPABASE_URL="https://<ref>.supabase.co"; ' +
      '$env:SUPABASE_SERVICE_ROLE_KEY="<key>"; npm run seed:knowledge',
  );
  process.exit(1);
}

const KNOWLEDGE_DIR = path.resolve("knowledge");
const CATEGORY_ORDER = [
  "perfil",
  "experiencia",
  "skills",
  "proyectos",
  "formacion",
  "contacto",
  "faq",
];

function parseMarkdown(fileName, raw) {
  const category = path.basename(fileName, ".md");
  const lines = raw.replace(/\r\n/g, "\n").split("\n");
  const entries = [];
  let current = null;

  const flush = () => {
    if (!current) return;
    const content = current.content.join("\n").trim();
    if (current.title && content) {
      entries.push({
        category,
        title: current.title,
        content,
        source: `knowledge/${fileName}`,
      });
    }
    current = null;
  };

  for (const line of lines) {
    const heading = /^##\s+(.+)$/.exec(line);
    if (heading) {
      flush();
      current = { title: heading[1].trim(), content: [] };
      continue;
    }

    if (!current) continue;
    current.content.push(line);
  }

  flush();
  return entries;
}

async function main() {
  const files = (await readdir(KNOWLEDGE_DIR))
    .filter((file) => file.endsWith(".md"))
    .sort((a, b) => {
      const indexA = CATEGORY_ORDER.indexOf(path.basename(a, ".md"));
      const indexB = CATEGORY_ORDER.indexOf(path.basename(b, ".md"));
      return (
        (indexA === -1 ? CATEGORY_ORDER.length : indexA) -
        (indexB === -1 ? CATEGORY_ORDER.length : indexB)
      );
    });

  const entries = [];
  for (const file of files) {
    const raw = await readFile(path.join(KNOWLEDGE_DIR, file), "utf8");
    entries.push(...parseMarkdown(file, raw));
  }

  if (entries.length === 0) {
    throw new Error("No se encontraron secciones '##' en knowledge/*.md");
  }

  const now = new Date().toISOString();
  const rows = entries.map((entry, index) => ({
    ...entry,
    sort_order: (index + 1) * 10,
    updated_at: now,
  }));

  const endpoint = `${SUPABASE_URL}/rest/v1/ai_knowledge?on_conflict=category,title`;
  const headers = {
    apikey: SERVICE_ROLE_KEY,
    Authorization: `Bearer ${SERVICE_ROLE_KEY}`,
    "Content-Type": "application/json",
    "Accept-Profile": "portfolio",
    "Content-Profile": "portfolio",
    Prefer: "resolution=merge-duplicates,return=minimal",
  };

  for (let index = 0; index < rows.length; index += 50) {
    const batch = rows.slice(index, index + 50);
    const response = await fetch(endpoint, {
      method: "POST",
      headers,
      body: JSON.stringify(batch),
    });

    if (!response.ok) {
      const detail = await response.text().catch(() => "");
      throw new Error(
        `Supabase respondió ${response.status}: ${detail.slice(0, 500)}`,
      );
    }
  }

  console.log(
    `Sincronizadas ${rows.length} entradas de ${files.length} archivos en portfolio.ai_knowledge.`,
  );
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
