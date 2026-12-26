// `id` : rang d'apparition dans le texte, clé React stable pour un même texte.
type Line = { id: number; text: string };
export type Item = Line & { children: Line[] };
export type Block = { id: number } & (
  | { kind: "heading"; text: string }
  | { kind: "paragraph"; lines: Line[] }
  | { kind: "ul"; items: Item[] }
  | { kind: "ol"; start: number; items: Item[] }
);

const HEADING = /^#{1,6}\s+(.*)$/;
const ORDERED = /^\s*(\d+)[.)]\s+(.*)$/;
const UNORDERED = /^\s*[-*•+]\s+(.*)$/;

class Parser {
  blocks: Block[] = [];
  /** Bloc que la ligne suivante peut prolonger. */
  private current: Block | null = null;
  private nextId = 0;

  read(line: string) {
    const heading = line.match(HEADING);
    const ordered = line.match(ORDERED);
    const unordered = line.match(UNORDERED);
    if (!line.trim()) this.current = null;
    else if (heading) this.heading(heading[1]);
    else if (ordered) this.numbered(Number(ordered[1]), ordered[2]);
    else if (unordered) this.bullet(unordered[1]);
    else this.text(line.trim());
  }

  private heading(text: string) {
    this.blocks.push({ id: this.nextId++, kind: "heading", text });
    this.current = null;
  }

  private numbered(start: number, text: string) {
    const item = this.item(text);
    if (this.current?.kind === "ol") this.current.items.push(item);
    else this.open({ id: this.nextId++, kind: "ol", start, items: [item] });
  }

  private bullet(text: string) {
    // « 1. **Séance** » suivi de puces : les puces détaillent la séance.
    if (this.current?.kind === "ol") lastOf(this.current.items).children.push(this.line(text));
    else if (this.current?.kind === "ul") this.current.items.push(this.item(text));
    else this.open({ id: this.nextId++, kind: "ul", items: [this.item(text)] });
  }

  private text(text: string) {
    if (this.current?.kind === "paragraph") {
      this.current.lines.push(this.line(text));
    } else if (this.current?.kind === "ul" || this.current?.kind === "ol") {
      // Suite d'un élément de liste sur la ligne suivante.
      const item = lastOf(this.current.items);
      (item.children.length ? lastOf(item.children) : item).text += ` ${text}`;
    } else {
      this.open({ id: this.nextId++, kind: "paragraph", lines: [this.line(text)] });
    }
  }

  private open(block: Block) {
    this.blocks.push(block);
    this.current = block;
  }

  private line = (text: string): Line => ({ id: this.nextId++, text });
  private item = (text: string): Item => ({ ...this.line(text), children: [] });
}

function lastOf<T>(items: T[]): T {
  return items[items.length - 1];
}

/** Découpe le texte en blocs. Une ligne vide termine le bloc en cours. */
export function parseMarkdown(text: string): Block[] {
  const parser = new Parser();
  for (const line of text.split("\n")) parser.read(line);
  return parser.blocks;
}
