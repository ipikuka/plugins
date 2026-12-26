import { describe, test, expect } from "vitest";
import { compile } from "@mdx-js/mdx";

import { plugins, type TocItem } from "../src/index.js";

async function getToc(source: string, format: "md" | "mdx") {
  const file = await compile(source, { format, ...plugins({ format }) });
  const toc = file.data.toc as TocItem[];

  // the IDs of the headings in the compiled source
  const ids = [...String(file).matchAll(/_components\.h2, \{\s+id: "([^"]*)"/g)].map(
    ([, id]) => id,
  );

  expect(toc.map((item) => item.href)).toEqual(ids.map((id) => `#${id}`));

  return toc.map((item) => [item.value, item.href]);
}

describe("the expressions in the headings", () => {
  // ******************************************
  test.each([
    ["## Hi {name}", "Hi {name}", "#hi-name"],
    ["## {frontmatter.title}", "{frontmatter.title}", "#frontmattertitle"],
  ])("are kept as text in MDX, the same as in markdown: %s", async (source, value, href) => {
    expect(await getToc(source, "mdx")).toEqual([[value, href]]);
    expect(await getToc(source, "md")).toEqual([[value, href]]);
  });

  // ******************************************
  test("have their own IDs", async () => {
    expect(await getToc("## Hi {a}\n\n## Hi {b}\n\n## Hi {a}", "mdx")).toEqual([
      ["Hi {a}", "#hi-a"],
      ["Hi {b}", "#hi-b"],
      ["Hi {a}", "#hi-a-1"],
    ]);
  });

  // ******************************************
  test.each([
    ["with a custom ID", "## Hi {name} {#my-id}", [["Hi {name}", "#my-id"]]],
    ["a comment", "## Hi {/* comment */}", [["Hi", "#hi-"]]],
    ["a dangerous expression", "## Hi {process.env.HOME}", [["Hi", "#hi-"]]],
    ["only a dangerous expression", "## {process.env.HOME}", []],
  ])("%s", async (_, source, expected) => {
    expect(await getToc(source, "mdx")).toEqual(expected);
  });
});
