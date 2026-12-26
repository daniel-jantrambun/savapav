import type { ReactNode } from "react";
import { type Item, parseMarkdown } from "./parseMarkdown";

/**
 * Rendu du markdown simple que produit le LLM : titres, listes (numérotées ou non), paragraphes, gras, italique,
 * code. Construit des éléments React, jamais de HTML injecté : le texte du LLM ne peut rien exécuter.
 */

const INLINE = /(\*\*[^*]+\*\*|__[^_]+__|\*[^*\s][^*]*\*|_[^_\s][^_]*_|`[^`]+`)/g;

function inline(text: string): ReactNode[] {
  return text.split(INLINE).map((part, i) => {
    const key = `${i}-${part}`;
    if (/^(\*\*|__).+\1$/.test(part)) return <strong key={key}>{part.slice(2, -2)}</strong>;
    if (/^`.+`$/.test(part)) return <code key={key}>{part.slice(1, -1)}</code>;
    if (/^([*_]).+\1$/.test(part)) return <em key={key}>{part.slice(1, -1)}</em>;
    return part;
  });
}

function ListItems({ items }: { items: Item[] }) {
  return items.map((item) => (
    <li key={item.id}>
      {inline(item.text)}
      {item.children.length > 0 && (
        <ul className="mt-1 list-disc space-y-0.5 pl-5">
          {item.children.map((child) => (
            <li key={child.id}>{inline(child.text)}</li>
          ))}
        </ul>
      )}
    </li>
  ));
}

export function Markdown({ text, className = "" }: { text: string; className?: string }) {
  return (
    <div className={`space-y-2 [&_strong]:font-semibold [&_strong]:text-ink ${className}`}>
      {parseMarkdown(text).map((block) => {
        const key = block.id;
        switch (block.kind) {
          case "heading":
            return (
              <p key={key} className="font-semibold text-ink">
                {inline(block.text)}
              </p>
            );
          case "paragraph":
            return (
              <p key={key}>
                {block.lines.map((line, j) => (
                  <span key={line.id}>
                    {j > 0 && <br />}
                    {inline(line.text)}
                  </span>
                ))}
              </p>
            );
          case "ul":
            return (
              <ul key={key} className="list-disc space-y-1 pl-5">
                <ListItems items={block.items} />
              </ul>
            );
          case "ol":
            return (
              <ol key={key} start={block.start} className="list-decimal space-y-1 pl-5">
                <ListItems items={block.items} />
              </ol>
            );
          default:
            return null;
        }
      })}
    </div>
  );
}
