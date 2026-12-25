import { describe, test, expect } from "vitest";

import { renderStatic } from "./utils/next-mdx-remote-client.js";
import { renderStatic as renderStaticNmr } from "./utils/next-mdx-remote.js";

const scope = {
  data: { alt: "ALT", "my-key": "KEY", list: ["L0"], key: "alt", src: "y.png", fn: () => "FN" },
};

const renderers = [
  ["next-mdx-remote-client", (source: string) => renderStatic(source, { scope })],
  ["next-mdx-remote", (source: string) => renderStaticNmr(source, { scope })],
] as const;

describe.each(renderers)("the alt of an image in MDX, %s", (_, render) => {
  // ******************************************
  test.each([
    ["![{data.alt}](x.png)", 'src="x.png" alt="ALT"'],
    ["![logo of {data.alt}](x.png)", 'alt="logo of ALT"'],
    ["![{data.my-key} {data.list[0]}](x.png)", 'alt="KEY L0"'],
    ["![{data.alt}]({data.src})", 'src="y.png" alt="ALT"'],
    ["![&{data.alt}](x.png)", 'alt="ALT"'],
    ["![plain](x.png)", 'alt="plain"'],
    ["![{{_:data.alt}}](x.png)", 'alt="ALT"'],
  ])("%j", async (source, expected) => {
    expect(await render(source)).toContain(expected);
  });
});

describe.each(renderers)("the dangerous expressions in MDX, %s", (_, render) => {
  // ******************************************
  test.each([
    "process.env.HOME",
    "eval('1')",
    "globalThis",
    "data.constructor",
    "data.constructor.constructor('return 1')()",
    "import.meta.url",
    // the key is not known without running the code
    "data[data.key]",
  ])("{%s} is not run in links, images and codes", async (expression) => {
    const text = `{${expression}}`;
    const url = encodeURI(text).replaceAll("'", "&#x27;");
    const escaped = text.replaceAll("'", "&#x27;");

    const link = await render(`[t](</${text}> "${text}")`);
    expect(link).toContain(`title="${escaped}"`);
    expect(link).toContain(`href="/${url}"`);

    const image = await render(`![${text}](x.png "${text}")`);
    expect(image).toContain(`alt="${escaped}"`);
    expect(image).toContain(`title="${escaped}"`);

    const code = await render(`\`{${text}} {{data.alt}}\``);
    expect(code).toBe(`<p><code>{${escaped}} ALT</code></p>`);
  });

  // ******************************************
  test("it is only the dangerous one that is kept as text", async () => {
    expect(await render('[t](/x "{data.alt} {process.env.HOME}")')).toContain(
      'title="ALT {process.env.HOME}"',
    );
  });
});
