import type { ReactNode } from "react";

// Renderizador deliberadamente pequeño y seguro: construye nodos de React, no
// HTML. Solo admite párrafos, listas, negritas, código en línea y enlaces
// http(s)/mailto. Nada de dangerouslySetInnerHTML.

const INLINE_PATTERN =
  /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\((?:https?:\/\/|mailto:)[^\s)]+\)|(?:https?:\/\/|mailto:)[^\s<>]+|[\w.+-]+@[\w-]+(?:\.[\w-]+)+)/g;

const SAFE_HREF = /^(https?:\/\/|mailto:)/i;

function renderInline(text: string, keyPrefix: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  const pattern = new RegExp(INLINE_PATTERN.source, "g");
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }

    const token = match[0];
    const key = `${keyPrefix}-${match.index}`;

    if (token.startsWith("**") && token.endsWith("**")) {
      nodes.push(
        <strong key={key} className="font-medium text-ink">
          {token.slice(2, -2)}
        </strong>,
      );
    } else if (token.startsWith("`") && token.endsWith("`")) {
      nodes.push(
        <code
          key={key}
          className="rounded bg-white/[0.07] px-1 py-0.5 font-mono text-[0.85em] text-ink"
        >
          {token.slice(1, -1)}
        </code>,
      );
    } else if (token.startsWith("[")) {
      const link = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(token);
      if (link && SAFE_HREF.test(link[2])) {
        nodes.push(
          <a
            key={key}
            href={link[2]}
            target={link[2].startsWith("http") ? "_blank" : undefined}
            rel={link[2].startsWith("http") ? "noopener noreferrer" : undefined}
            className="break-all text-accent underline underline-offset-2 transition-colors hover:text-white"
          >
            {link[1]}
          </a>,
        );
      } else {
        nodes.push(token);
      }
    } else {
      let href = token;
      let label = token;
      let trailing = "";

      if (!SAFE_HREF.test(href)) {
        href = `mailto:${href}`;
      } else if (href.startsWith("http")) {
        const punctuation = /[.,;:!?]+$/.exec(href);
        if (punctuation) {
          trailing = punctuation[0];
          href = href.slice(0, -trailing.length);
          label = href;
        }
      }

      nodes.push(
        <a
          key={key}
          href={href}
          target={href.startsWith("http") ? "_blank" : undefined}
          rel={href.startsWith("http") ? "noopener noreferrer" : undefined}
          className="break-all text-accent underline underline-offset-2 transition-colors hover:text-white"
        >
          {label}
        </a>,
      );

      if (trailing) nodes.push(trailing);
    }

    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < text.length) nodes.push(text.slice(lastIndex));
  return nodes;
}

interface ListBlock {
  ordered: boolean;
  items: string[];
}

export const SafeMarkdown = ({ content }: { content: string }) => {
  const lines = content.replace(/\r\n/g, "\n").split("\n");
  const blocks: ReactNode[] = [];
  let list: ListBlock | null = null;

  const flushList = () => {
    if (!list) return;

    const current = list;
    list = null;
    const key = `list-${blocks.length}`;
    const items = current.items.map((item, index) => (
      <li key={`${key}-${index}`}>{renderInline(item, `${key}-${index}`)}</li>
    ));

    blocks.push(
      current.ordered ? (
        <ol key={key} className="ml-4 list-decimal space-y-1">
          {items}
        </ol>
      ) : (
        <ul key={key} className="ml-4 list-disc space-y-1">
          {items}
        </ul>
      ),
    );
  };

  for (const line of lines) {
    const trimmed = line.trim();

    if (!trimmed) {
      flushList();
      continue;
    }

    if (/^[-*•]\s+/.test(trimmed)) {
      if (!list || list.ordered) {
        flushList();
        list = { ordered: false, items: [] };
      }
      list.items.push(trimmed.replace(/^[-*•]\s+/, ""));
      continue;
    }

    if (/^\d+[.)]\s+/.test(trimmed)) {
      if (!list || !list.ordered) {
        flushList();
        list = { ordered: true, items: [] };
      }
      list.items.push(trimmed.replace(/^\d+[.)]\s+/, ""));
      continue;
    }

    flushList();

    if (/^#{1,6}\s+/.test(trimmed)) {
      blocks.push(
        <p key={`heading-${blocks.length}`} className="font-medium text-ink">
          {renderInline(trimmed.replace(/^#{1,6}\s+/, ""), `h-${blocks.length}`)}
        </p>,
      );
      continue;
    }

    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      blocks.push(
        <hr key={`hr-${blocks.length}`} className="border-line" />,
      );
      continue;
    }

    blocks.push(
      <p key={`p-${blocks.length}`}>
        {renderInline(trimmed, `p-${blocks.length}`)}
      </p>,
    );
  }

  flushList();

  return <div className="space-y-1.5">{blocks}</div>;
};
