// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import { Markdown } from "./Markdown";

afterEach(cleanup);

/** HTML sans les classes, sur une ligne. */
const html = (text: string) =>
  render(<Markdown text={text} />).container.firstElementChild?.innerHTML.replace(/ class="[^"]*"/g, "");

test.each([
  [
    "paragraphes et retours à la ligne",
    "Un\ndeux\n\ntrois",
    "<p><span>Un</span><span><br>deux</span></p><p><span>trois</span></p>",
  ],
  [
    "titre, qui termine le bloc précédent",
    "Un\n## Titre\nsuite",
    "<p><span>Un</span></p><p>Titre</p><p><span>suite</span></p>",
  ],
  ["liste à puces", "- a\n* b\n• c", "<ul><li>a</li><li>b</li><li>c</li></ul>"],
  ["liste numérotée qui ne part pas de 1", "3. a\n4) b", '<ol start="3"><li>a</li><li>b</li></ol>'],
  [
    "puces sous un numéro",
    "1. a\n- x\n- y\n2. b",
    '<ol start="1"><li>a<ul><li>x</li><li>y</li></ul></li><li>b</li></ol>',
  ],
  [
    "suite d'un élément",
    "- a\n  suite\n\n1. b\n- x\n  fin",
    '<ul><li>a suite</li></ul><ol start="1"><li>b<ul><li>x fin</li></ul></li></ol>',
  ],
  ["une ligne vide sépare deux listes", "- a\n\n- b", "<ul><li>a</li></ul><ul><li>b</li></ul>"],
  [
    "une liste termine le paragraphe, et change de genre",
    "Un\n- a\n1. b",
    '<p><span>Un</span></p><ul><li>a</li></ul><ol start="1"><li>b</li></ol>',
  ],
  [
    "gras, italique et code",
    "**a** _b_ `c`",
    "<p><span><strong>a</strong> <em>b</em> <code>c</code></span></p>",
  ],
  ["le HTML n'est jamais interprété", "<b>a</b>", "<p><span>&lt;b&gt;a&lt;/b&gt;</span></p>"],
  ["texte vide", "\n \n", ""],
])("%s", (_, text, expected) => {
  expect(html(text)).toBe(expected);
});
