import { describe, test, expect } from "vitest";

import { renderStatic } from "./utils/next-mdx-remote-client.js";
import { renderStatic as renderStaticNmr } from "./utils/next-mdx-remote.js";

const scope = { name: "NAME", data: { path: "a/b", list: ["L0"], "my-key": "KEY" } };

const render = (source: string) => renderStatic(source, { scope });

describe("recma-mdx-interpolate, content does not stop the compilation", () => {
  // ******************************************
  test.each([
    ["[100% done](/x)", "100% done</a>"],
    ['[t](/x "50% off")', 'title="50% off"'],
    ["![100% sure](/x.png)", 'alt="100% sure"'],
    ["[t](/%E0%A4%A)", 'href="/%E0%A4%25A"'],
    ["[t](/a%20b/{name})", 'href="/a%20b/NAME"'],
    ['[t](/x "{two words}")', 'title="{two words}"'],
  ])("%j", async (source, expected) => {
    expect(await render(source)).toContain(expected);
    expect(await renderStaticNmr(source, { scope })).toContain(expected);
  });
});

describe("recma-mdx-interpolate, expressions", () => {
  // ******************************************
  test("in the links and the images", async () => {
    const html = await render(
      `[t](/{data.path} "{data.list[0]} {data.my-key} {data.none ?? 'none'}")`,
    );

    expect(html).toContain('href="/a/b"');
    expect(html).toContain('title="L0 KEY none"');
  });

  // ******************************************
  test("in each of the consecutive codes", async () => {
    const html = await render("`A {{name}}`\n\n`B {{name}}`\n\n`C {{name}}`");

    expect(html).toBe(
      ["A", "B", "C"].map((letter) => `<p><code>${letter} NAME</code></p>`).join("\n"),
    );
  });
});
