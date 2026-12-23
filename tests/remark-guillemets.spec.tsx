import { describe, test, expect } from "vitest";
import { unified } from "unified";
import type { Root } from "mdast";

import { renderStatic } from "./utils/next-mdx-remote-client.js";
import remarkGuillemets, {
  convertGuillemets,
  type GuillemetsOptions,
} from "../src/lib/remark-guillemets.js";

const NARROW = "\u202F";
const NOBREAK = "\u00A0";

const md = (source: string) => renderStatic(source, { mdxOptions: { format: "md" } });
const mdx = (source: string) => renderStatic(source, { mdxOptions: { format: "mdx" } });

/** runs only remark-guillemets on a hand-made mdast tree */
const run = (tree: Root, options?: GuillemetsOptions) =>
  unified().use(remarkGuillemets, options).runSync(tree);

const paragraph = (value: string): Root => ({
  type: "root",
  children: [{ type: "paragraph", children: [{ type: "text", value }] }],
});

describe("remark-guillemets, markdown and MDX give the same result", () => {
  // ******************************************
  test.each([
    "<<russian>>",
    "a << b >> c",
    "<< spaced >>",
    "x (<<) y (>>) z",
    "<<b>>",
    "# <<heading>>",
    "*<<em>>*",
    "**<<strong>>**",
    "[<<link>>](https://example.com)",
    "- <<item>>",
    "> <<quote>>",
    "| a |\n| - |\n| <<cell>> |",
    "`<<code>>`",
    ">> nested",
  ])("%j", async (source) => {
    expect(await md(source)).toBe(await mdx(source));
  });

  // ******************************************
  test("in a heading and in emphasis (remark-fix-guillemets missed these)", async () => {
    const heading = await md("# <<heading>>");
    expect(heading).toContain(`«${NARROW}heading${NARROW}»`);
    expect(heading).not.toContain("<heading>");

    expect(await md("*<<em>>*")).toBe(`<p><em>«${NARROW}em${NARROW}»</em></p>`);
  });

  // ******************************************
  test("code is left as it is", async () => {
    expect(await md("`<<code>>`")).toBe("<p><code>&lt;&lt;code&gt;&gt;</code></p>");
  });
});

describe("remark-guillemets, pairing", () => {
  // ******************************************
  test.each([
    // [input, output]
    ["m << M", "m << M"],
    ["echo a >> log.txt", "echo a >> log.txt"],
    [">> x <<", ">> x <<"],
    ["<<a>> x << y", `«${NARROW}a${NARROW}» x << y`],
    ["x >> y <<a>>", `x >> y «${NARROW}a${NARROW}»`],
    ["<<a <<b>> c>>", `«${NARROW}a «${NARROW}b${NARROW}» c${NARROW}»`],
    ["<<a>> and <<b>>", `«${NARROW}a${NARROW}» and «${NARROW}b${NARROW}»`],
    ["a << b >> c", `a «${NARROW}b${NARROW}» c`],
  ])("%j", (input, output) => {
    expect(convertGuillemets(input)).toBe(output);
  });

  // ******************************************
  test("a pair may go around emphasis, strong and links, in one block", async () => {
    expect(await md("<<*a* b>>")).toBe(`<p>«${NARROW}<em>a</em> b${NARROW}»</p>`);
    expect(await md("<<**a**>>")).toBe(`<p>«${NARROW}<strong>a</strong>${NARROW}»</p>`);
    expect(await mdx("<<[a](https://example.com)>>")).toBe(
      `<p>«${NARROW}<a href="https://example.com">a</a>${NARROW}»</p>`,
    );
  });

  // ******************************************
  test("a pair does not go over two blocks", async () => {
    expect(await md("<<a\n\nb>>")).toBe("<p>&lt;&lt;a</p>\n<p>b&gt;&gt;</p>");
  });
});

describe("remark-guillemets, the math form `(<<)` `(>>)` is not a quote", () => {
  // ******************************************
  test.each([
    ["a (<<) b (>>) c", "a (<<) b (>>) c"],
    ["a (<<) b and d (>>) c", "a (<<) b and d (>>) c"],
    ["3(<<)c", "3(<<)c"],
    ["<<a>> (>>) b", `«${NARROW}a${NARROW}» (>>) b`],
    ["<<a (>>) b>>", `«${NARROW}a (>>) b${NARROW}»`],
  ])("the plugin leaves it as written, %j", (input, output) => {
    expect(convertGuillemets(input)).toBe(output);
  });

  // ******************************************
  test.each([
    ["a (<<) b (>>) c", `a${NARROW}≪${NARROW}b${NARROW}≫${NARROW}c`],
    ["a (<<) b ve c (>>) d", `a${NARROW}≪${NARROW}b ve c${NARROW}≫${NARROW}d`],
    ["λ (>>) 1 µm", `λ${NARROW}≫${NARROW}1 µm`],
    ["<<russian>> and m (<<) M", `«${NARROW}russian${NARROW}» and m${NARROW}≪${NARROW}M`],
  ])("the textr math plugin gives ≪ ≫, %j", async (input, output) => {
    expect(await md(input)).toBe(`<p>${output}</p>`);
    expect(await mdx(input)).toBe(`<p>${output}</p>`);
  });

  // ******************************************
  test("without the parentheses, it is a pair, as the plugin cannot know it is math", async () => {
    expect(await md("a << b ve c >> d")).toBe(`<p>a «${NARROW}b ve c${NARROW}» d</p>`);
  });

  // ******************************************
  test("inline code shows `(<<)` itself", async () => {
    expect(await md("`(<<)`")).toBe("<p><code>(&lt;&lt;)</code></p>");
  });
});

describe("remark-guillemets, the space option", () => {
  // ******************************************
  test.each([
    // [input, narrow, nobreak, none]
    ["<<x>>", `«${NARROW}x${NARROW}»`, `«${NOBREAK}x${NOBREAK}»`, "«x»"],
    ["<< x >>", `«${NARROW}x${NARROW}»`, `«${NOBREAK}x${NOBREAK}»`, "«x»"],
    [`<<${NOBREAK}x${NARROW}>>`, `«${NARROW}x${NARROW}»`, `«${NOBREAK}x${NOBREAK}»`, "«x»"],
    ["(<<x>>)", `(«${NARROW}x${NARROW}»)`, `(«${NOBREAK}x${NOBREAK}»)`, "(«x»)"],
  ])("%j", (input, narrow, nobreak, none) => {
    expect(convertGuillemets(input)).toBe(narrow);
    expect(convertGuillemets(input, { space: "narrow" })).toBe(narrow);
    expect(convertGuillemets(input, { space: "nobreak" })).toBe(nobreak);
    expect(convertGuillemets(input, { space: "none" })).toBe(none);
  });

  // ******************************************
  test("the plugin passes the option on", () => {
    const tree = run(paragraph("<< x >>"), { space: "none" });

    expect(tree).toMatchObject(paragraph("«x»"));
  });

  // ******************************************
  test("an already converted «…» is not touched", () => {
    expect(convertGuillemets(`« x »`)).toBe("« x »");
  });

  // ******************************************
  test("idempotent for every option", () => {
    for (const space of ["narrow", "nobreak", "none"] as const) {
      for (const input of ["<<x>>", "a << b >> c", "m << M", "a (<<) b"]) {
        const once = convertGuillemets(input, { space });

        expect(convertGuillemets(once, { space })).toBe(once);
      }
    }
  });
});

describe("remark-guillemets, the join step", () => {
  // ******************************************
  test("joins text `<`, html and text `>` in any parent, with positions", () => {
    const point = (offset: number) => ({ line: 1, column: offset + 1, offset });
    const tree: Root = {
      type: "root",
      children: [
        {
          type: "heading",
          depth: 1,
          children: [
            {
              type: "emphasis",
              children: [
                { type: "text", value: "a <", position: { start: point(0), end: point(3) } },
                { type: "html", value: "<b>", position: { start: point(3), end: point(6) } },
                { type: "text", value: "> c", position: { start: point(6), end: point(9) } },
              ],
            },
          ],
        },
      ],
    };

    expect(run(tree)).toMatchObject({
      children: [
        {
          children: [
            {
              children: [
                {
                  type: "text",
                  value: `a «${NARROW}b${NARROW}» c`,
                  position: { start: point(0), end: point(9) },
                },
              ],
            },
          ],
        },
      ],
    });
  });

  // ******************************************
  test("leaves html that is not between `<` and `>`", () => {
    const tree = (): Root => ({
      type: "root",
      children: [
        {
          type: "paragraph",
          children: [
            { type: "text", value: "a " },
            { type: "html", value: "<b>" },
            { type: "text", value: "bold" },
            { type: "html", value: "</b>" },
            { type: "text", value: ">" },
          ],
        },
      ],
    });

    expect(run(tree())).toEqual(tree());
  });

  // ******************************************
  test("joins nodes without positions too", () => {
    const tree: Root = {
      type: "root",
      children: [
        {
          type: "paragraph",
          children: [
            { type: "text", value: "<" },
            { type: "html", value: "<x>" },
            { type: "text", value: ">" },
          ],
        },
      ],
    };

    expect(run(tree)).toMatchObject(paragraph(`«${NARROW}x${NARROW}»`));
  });
});
