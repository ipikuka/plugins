import type { Html, Nodes, Parent, Root, Text } from "mdast";
import type { Plugin } from "unified";

/**
 * remark-guillemets
 * =================
 *
 * Remark plugin that turns paired `<<` … `>>` into the guillemets `«` … `»`,
 * with the chosen space inside, the same way for markdown and MDX.
 *
 * It works in two steps:
 *
 * 1. Join (markdown only). remark-parse reads `<<a>>` as text `<`, html `<a>`,
 *    text `>`, since `<a>` is inline HTML in CommonMark. Wherever a text ending
 *    with `<`, an html node and a text starting with `>` follow each other,
 *    they are joined into one text node. This is done in every parent:
 *    paragraph, heading, emphasis, strong, link, table cell…
 *    In MDX there is no html node (and `<<` is plain text thanks to
 *    `remark-mdx-tolerant`), so this step changes nothing there.
 *
 * 2. Pair and convert, block by block. A block is a paragraph, a heading, a
 *    table cell, or any other node with text directly in it; its text nodes are
 *    taken together, in order, so a pair may go around emphasis or a link:
 *    `<<*a* b>>` is one pair.
 *
 *    - Pairing: from left to right, each `<<` opens, each `>>` closes the last
 *      open one (so nesting works). Only paired ones are converted; a `<<`
 *      never closed and a `>>` never opened are left exactly as written.
 *    - Escape: `(<<)` and `(>>)` are never paired and are left as written,
 *      they are the math form, not quotes. Another plugin may turn them into
 *      math signs (in `@ipikuka/plugins`, the textr `math` plugin gives
 *      `≪` / `≫`). To show `(<<)` itself, use inline code.
 *    - Space: the spaces inside a pair (space, U+00A0, U+202F) are replaced by
 *      the chosen space, so `<< x >>` and `<<x>>` give the same result.
 *    - Only text nodes: never code, inline code, html or JSX attributes.
 *
 *    | Input                 | `narrow` (default) | `nobreak`   | `none`      |
 *    | --------------------- | ------------------ | ----------- | ----------- |
 *    | `<<x>>`, `<< x >>`    | `«·x·»`            | `«°x°»`     | `«x»`       |
 *    | `(<<x>>)`             | `(«·x·»)`          | `(«°x°»)`   | `(«x»)`     |
 *    | `m << M`              | `m << M`           | `m << M`    | `m << M`    |
 *    | `a (<<) b (>>) c`     | `a (<<) b (>>) c`  | the same    | the same    |
 *    | `<<a>> x << y`        | `«·a·» x << y`     | …           | …           |
 *
 *    `·` U+202F narrow no-break space, `°` U+00A0 no-break space.
 *
 *    It is idempotent: an already converted `«` `»` is never touched.
 *
 * Limits: `a << b and c >> d` is one pair, as the plugin cannot know that it
 * is math; write `a (<<) b and c (>>) d` (or use inline code) for that.
 * A quote over several paragraphs (French style, closed in the last
 * one only) is not paired; the reversed German style `>>x<<` is not paired.
 *
 * For MDX, use it with `remark-mdx-tolerant`, otherwise the MDX parser crashes
 * on `<<` before any remark plugin runs.
 */

export type GuillemetsOptions = {
  /**
   * The space inside the guillemets:
   * - `"narrow"`: U+202F narrow no-break space (French typography), default;
   * - `"nobreak"`: U+00A0 no-break space;
   * - `"none"`: no space, the spaces inside are removed.
   */
  space?: "narrow" | "nobreak" | "none";
};

const SPACES = {
  narrow: "\u202F",
  nobreak: "\u00A0",
  none: "",
} as const;

const LEFT = "\u00AB"; // «
const RIGHT = "\u00BB"; // »

// placeholders for the math form `(<<)` and `(>>)`, private use area
const ESCAPED_OPEN = "\uE000";
const ESCAPED_CLOSE = "\uE001";

const LEADING_SPACES = /^[ \u00A0\u202F]*/;
const TRAILING_SPACES = /[ \u00A0\u202F]*$/;

type Mark = { text: Text; index: number; open: boolean };

/**
 * Step 2, on the text nodes of one block, in order.
 */
function convertBlock(texts: Text[], options?: GuillemetsOptions): void {
  const space = SPACES[options?.space ?? "narrow"];

  // escapes out of the way
  for (const text of texts) {
    text.value = text.value.replace(/\(<<\)/g, ESCAPED_OPEN).replace(/\(>>\)/g, ESCAPED_CLOSE);
  }

  // pairing, over the whole block
  const marks: Mark[] = [];

  for (const text of texts) {
    for (const match of text.value.matchAll(/<<|>>/g)) {
      marks.push({ text, index: match.index, open: match[0] === "<<" });
    }
  }

  const openings: Mark[] = [];
  const paired: Mark[] = [];

  for (const mark of marks) {
    if (mark.open) {
      openings.push(mark);
    } else {
      const opening = openings.pop();

      if (opening) paired.push(opening, mark);
    }
  }

  // converting, from the end of each text so that earlier indexes stay valid
  paired.sort((a, b) => b.index - a.index);

  for (const { text, index, open } of paired) {
    const before = text.value.slice(0, index);
    const after = text.value.slice(index + 2);

    text.value = open
      ? `${before}${LEFT}${space}${after.replace(LEADING_SPACES, "")}`
      : `${before.replace(TRAILING_SPACES, "")}${space}${RIGHT}${after}`;
  }

  // the math form back, as written
  for (const text of texts) {
    text.value = text.value.replaceAll(ESCAPED_OPEN, "(<<)").replaceAll(ESCAPED_CLOSE, "(>>)");
  }
}

/**
 * Step 2 on one string, as a single block.
 */
export function convertGuillemets(input: string, options?: GuillemetsOptions): string {
  const text: Text = { type: "text", value: input };

  convertBlock([text], options);

  return text.value;
}

const isParent = (node: Nodes): node is Nodes & Parent => "children" in node;

/**
 * Step 1, in every parent: text `…<` + html + text `>…` → one text node.
 */
function join(parent: Parent): void {
  const children = parent.children;

  for (let index = 1; index < children.length - 1; index++) {
    const previous = children[index - 1];
    const html = children[index];
    const next = children[index + 1];

    if (
      previous.type === "text" &&
      html.type === "html" &&
      next.type === "text" &&
      previous.value.endsWith("<") &&
      next.value.startsWith(">")
    ) {
      joinNodes(previous, html, next);
      children.splice(index, 2);
      index--;
    }
  }

  for (const child of children) {
    if (isParent(child)) join(child);
  }
}

function joinNodes(previous: Text, html: Html, next: Text): void {
  previous.value += html.value + next.value;

  if (previous.position && next.position) {
    previous.position.end = next.position.end;
  }
}

const BLOCKS = new Set(["paragraph", "heading", "tableCell"]);

/**
 * All text nodes under a node, in order.
 */
function texts(node: Nodes, result: Text[] = []): Text[] {
  if (node.type === "text") {
    result.push(node);
  } else if (isParent(node)) {
    for (const child of node.children) texts(child, result);
  }

  return result;
}

/**
 * Step 2, for each block of the tree.
 */
function convert(node: Nodes, options?: GuillemetsOptions): void {
  if (!isParent(node)) return;

  const isBlock = BLOCKS.has(node.type) || node.children.some((child) => child.type === "text");

  if (isBlock) {
    convertBlock(texts(node), options);
    return;
  }

  for (const child of node.children) convert(child, options);
}

const remarkGuillemets: Plugin<[GuillemetsOptions?], Root> = (options) => {
  return (tree) => {
    join(tree);
    convert(tree, options);
  };
};

export default remarkGuillemets;
