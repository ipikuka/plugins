import { describe, test, expect } from "vitest";
import { compile, evaluate } from "@mdx-js/mdx";
import * as runtime from "react/jsx-runtime";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { Root } from "mdast";
import type { FlexibleSlugOptions, TocItem } from "../src/index.js";
import remarkMdxRemoveExpressions from "remark-mdx-remove-expressions";
import { defListHastHandlers } from "remark-definition-list";
import type { Pluggable, PluginTuple } from "unified";

import { plugins, rehypeFlexibleSlug, rehypeFlexibleToc } from "../src/index.js";

const isTuple = (p: Pluggable): p is PluginTuple => Array.isArray(p);

const hasRemoveExpressions = (list: Pluggable[] | null | undefined) =>
  (list ?? []).some((p) => (isTuple(p) ? p[0] : p) === remarkMdxRemoveExpressions);

describe("plugins options", () => {
  // ******************************************
  test("no options defaults to mdx", () => {
    const result = plugins();

    expect(hasRemoveExpressions(result.remarkPlugins)).toBe(true);
    expect(result.recmaPlugins).toBeDefined();
  });

  // ******************************************
  test("format null is treated as mdx", () => {
    const result = plugins({ format: null });
    const mdx = plugins({ format: "mdx" });

    expect(hasRemoveExpressions(result.remarkPlugins)).toBe(true);
    expect(result.remarkPlugins).toHaveLength(mdx.remarkPlugins?.length ?? -1);
    expect(result.recmaPlugins).toEqual(mdx.recmaPlugins);
  });

  // ******************************************
  test("format undefined is treated as mdx", () => {
    const result = plugins({ format: undefined });

    expect(hasRemoveExpressions(result.remarkPlugins)).toBe(true);
    expect(result.recmaPlugins).toBeDefined();
  });

  // ******************************************
  test("format md has no expression removal and no recma plugins", () => {
    const result = plugins({ format: "md" });

    expect(hasRemoveExpressions(result.remarkPlugins)).toBe(false);
    expect(result.recmaPlugins).toBeUndefined();
  });

  // ******************************************
  test("the handlers for remark-rehype, html only for md", () => {
    const md = plugins({ format: "md" }).remarkRehypeOptions.handlers;
    const mdx = plugins({ format: "mdx" }).remarkRehypeOptions.handlers;

    for (const handlers of [md, mdx]) {
      expect(handlers).toMatchObject(defListHastHandlers);
      expect(handlers.abbrDefinition).toBeTypeOf("function");
    }

    expect(md.html).toBeTypeOf("function");
    expect(mdx.html).toBeUndefined();
  });
});

describe("rehype-raw in MDX, only if there is a raw node", () => {
  // a remark plugin that produces an html node, which becomes a raw node
  const remarkInjectHtml = () => (tree: Root) => {
    tree.children.push({ type: "html", value: "<b>injected</b>" });
  };

  const render = async (source: string, injectHtml: boolean) => {
    const p = plugins({ format: "mdx" });
    const { default: MDXContent } = await evaluate(source, {
      ...runtime,
      ...p,
      remarkPlugins: [...(p.remarkPlugins ?? []), ...(injectHtml ? [remarkInjectHtml] : [])],
    });

    return renderToStaticMarkup(
      createElement(MDXContent, { components: { Foo: () => "foo" } }),
    );
  };

  // ******************************************
  test("an html node from a plugin is rendered, with the JSX", async () => {
    expect(await render("Hi <Foo />", true)).toBe("<p>Hi foo</p>\n<b>injected</b>");
  });

  // ******************************************
  test("without a raw node, the tree stays, so the footnote attributes are not rewritten", async () => {
    expect(await render("Fact^[note]", false)).toContain('data-footnotes="true"');
  });

  // ******************************************
  test("an html heading from a plugin gets an ID, an autolink and a TOC item", async () => {
    const remarkInjectHeading = () => (tree: Root) => {
      tree.children.push({ type: "html", value: "<h2>Injected</h2>" });
    };

    const p = plugins({ format: "mdx" });
    const file = await compile("## Intro", {
      ...p,
      remarkPlugins: [...(p.remarkPlugins ?? []), remarkInjectHeading],
    });

    expect(String(file)).toContain('id: "injected"');
    expect(String(file)).toContain('href: "#injected"');
    expect((file.data.toc as TocItem[]).map((item) => item.href)).toEqual([
      "#intro",
      "#injected",
    ]);
  });
});

describe("rehype-raw in markdown", () => {
  // ******************************************
  test("an html heading gets an ID, an autolink and a TOC item", async () => {
    const file = await compile("## Intro\n\n<h2>Raw heading</h2>", {
      ...plugins({ format: "md" }),
      format: "md",
    });

    expect(String(file)).toContain('id: "raw-heading"');
    expect(String(file)).toContain('href: "#raw-heading"');
    expect((file.data.toc as TocItem[]).map((item) => item.href)).toEqual([
      "#intro",
      "#raw-heading",
    ]);
  });
});

describe("the exported plugins", () => {
  // ******************************************
  test("are the same functions that are in the rehype plugins, in both formats", () => {
    for (const format of ["md", "mdx"] as const) {
      const entries = (plugins({ format }).rehypePlugins ?? []).map((entry) =>
        isTuple(entry) ? entry[0] : entry,
      );

      expect(entries).toContain(rehypeFlexibleSlug);
      expect(entries).toContain(rehypeFlexibleToc);
    }
  });
});

describe("rehypeFlexibleSlug with prefixExistingIds, replaced in the list", () => {
  // ******************************************
  test("prefixes the custom heading IDs, not the heading of the footnotes", async () => {
    const p = plugins({ format: "mdx" });
    const options: FlexibleSlugOptions = { prefix: () => "note-", prefixExistingIds: true };

    const file = await compile("## Usage\n\n## Usage {#My_ID}\n\nFact^[note]", {
      ...p,
      rehypePlugins: (p.rehypePlugins ?? []).map((entry) =>
        (isTuple(entry) ? entry[0] : entry) === rehypeFlexibleSlug
          ? [rehypeFlexibleSlug, options]
          : entry,
      ),
    });

    expect((file.data.toc as TocItem[]).map((item) => item.href)).toEqual([
      "#note-usage",
      "#note-My_ID",
      "#footnote-label",
    ]);
    expect(String(file)).toContain('id: "footnote-label"');
    expect(String(file)).toContain('"aria-describedby": "footnote-label"');
  });
});

describe("the content of the TOC items has no icon of the heading link", () => {
  const strip = (value: unknown) => JSON.parse(JSON.stringify(value)) as unknown;

  // "last": the TOC runs after rehype-autolink-headings, as operateOnlyInComposedAst does
  const compileWithToc = async (
    source: string,
    format: "md" | "mdx",
    place: "own" | "last",
  ) => {
    const p = plugins({ format });
    const isToc = (entry: Pluggable) =>
      (isTuple(entry) ? entry[0] : entry) === rehypeFlexibleToc;
    const list = p.rehypePlugins ?? [];

    const file = await compile(source, {
      ...p,
      format,
      rehypePlugins:
        place === "own"
          ? list
          : [...list.filter((entry) => !isToc(entry)), ...list.filter(isToc)],
    });

    return { code: String(file), toc: strip(file.data.toc) as TocItem[] };
  };

  // ******************************************
  test.each([
    ["mdx", "own"],
    ["mdx", "last"],
    ["md", "own"],
    ["md", "last"],
  ] as const)("in %s, the TOC at its %s place", async (format, place) => {
    const { code, toc } = await compileWithToc("## Usage", format, place);

    expect(toc).toEqual([
      {
        value: "Usage",
        content: [{ type: "text", value: "Usage" }],
        href: "#usage",
        depth: 2,
        numbering: [1, 1],
        parent: "root",
        parentPath: [],
        data: { id: "usage" },
      },
    ]);

    // the icon is still in the heading
    expect(code).toContain('className: "copylink"');
  });

  // ******************************************
  test.each(["own", "last"] as const)(
    "the other inline content stays, the TOC at its %s place",
    async (place) => {
      const source = "## Use **bold** `code` [link](https://example.com)";
      const { toc } = await compileWithToc(source, "mdx", place);

      expect(toc[0].value).toBe("Use bold code link");
      expect(toc[0].content).toEqual([
        { type: "text", value: "Use " },
        {
          type: "element",
          tagName: "strong",
          properties: {},
          children: [{ type: "text", value: "bold" }],
        },
        { type: "text", value: " " },
        {
          type: "element",
          tagName: "code",
          properties: {},
          children: [{ type: "text", value: "code" }],
        },
        { type: "text", value: " " },
        { type: "text", value: "link" },
      ]);
    },
  );

  // ******************************************
  test("an icon that is not the copy link stays", async () => {
    const source = '## <icon></icon><icon class="star"></icon>Usage';
    const { toc } = await compileWithToc(source, "md", "last");

    expect(toc[0].content).toHaveLength(3);
  });
});
