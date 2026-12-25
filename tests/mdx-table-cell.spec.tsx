import { describe, test, expect } from "vitest";

import { renderStatic } from "./utils/next-mdx-remote-client.js";
import { renderStatic as renderStaticNmr } from "./utils/next-mdx-remote.js";

const scope = { data: { city: "Ankara" } };

const renderers = [
  ["next-mdx-remote-client", (source: string) => renderStatic(source, { scope })],
  ["next-mdx-remote", (source: string) => renderStaticNmr(source, { scope })],
] as const;

const D = "{process.env.HOME}";

// the contents of the cells of each row
const getRows = (html: string) =>
  [...html.matchAll(/<tr>(.*?)<\/tr>/gs)].map(([, row]) =>
    [...row.matchAll(/<t[hd][^>]*>(.*?)<\/t[hd]>/gs)].map(([, cell]) => cell),
  );

describe.each(renderers)("the dangerous expressions in a table in MDX, %s", (_, render) => {
  // ******************************************
  test.each([
    [`| h1 | h2 | h3 |\n|--|--|--|\n| a | ${D} | {data.city} |`, ["a", "", "Ankara"]],
    [`| h1 | h2 | h3 |\n|--|--|--|\n| a | [${D}](/x) | c |`, ["a", "", "c"]],
    [`| h1 | h2 | h3 |\n|--|--|--|\n| ${D} | ${D} | ${D} |`, ["", "", ""]],
  ])("the cells don't shift, %j", async (source, expected) => {
    expect(getRows(await render(source))).toEqual([["h1", "h2", "h3"], expected]);
  });

  // ******************************************
  test("the cells of the header don't shift", async () => {
    const source = `| h1 | ${D} | h3 |\n|--|--|--|\n| a | b | c |`;

    expect(getRows(await render(source))).toEqual([
      ["h1", "", "h3"],
      ["a", "b", "c"],
    ]);
  });

  // ******************************************
  test("a link is removed if its text is only a dangerous expression", async () => {
    expect(await render(`a [${D}](https://example.com)`)).not.toContain("<a");
    expect(await render(`a [go ${D}](https://example.com)`)).toContain("<a");
  });
});
