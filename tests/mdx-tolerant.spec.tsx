import { describe, test, expect } from "vitest";
import { VFile } from "vfile";

import { renderStatic } from "./utils/next-mdx-remote-client.js";
import { renderStatic as renderStaticNmr } from "./utils/next-mdx-remote.js";
import { prepare } from "../src/index.js";

const components = {
  Comp: ({ children }: { children?: React.ReactNode }) => <span>{children}</span>,
};

const render = (source: string) => renderStatic(source, { components });

describe("remark-mdx-tolerant, sequences that can never be JSX", () => {
  // ******************************************
  test.each([
    ["a << b", "<p>a «\u202Fb</p>"],
    ["<<russian>>", "<p>«\u202Frussian\u202F»</p>"],
    ["a <= b and c >= d", "<p>a\u202F≤\u202Fb and c\u202F≥\u202Fd</p>"],
    ["a<-b", "<p>a&lt;-b</p>"],
    ["<<<", "<p>«\u202F&lt;</p>"],
  ])("%j", async (source, expected) => {
    expect(await render(source)).toBe(expected);
  });

  // ******************************************
  test("a line starting with a literal sequence continues the paragraph", async () => {
    expect(await render("x\n<< y")).toBe("<p>x\n«\u202Fy</p>");
    // parsed as text; orEqual needs a word character right before `<=`, so it stays as is
    expect(await render("- a\n<= b")).toBe("<ul>\n<li>a\n&lt;= b</li>\n</ul>");
  });

  // ******************************************
  test("inside JSX children and blockquotes", async () => {
    expect(await render("<Comp>a << b</Comp>")).toBe("<span>a «\u202Fb</span>");
    expect(await render("> a >> b")).toBe("<blockquote>\n<p>a\u202F» b</p>\n</blockquote>");
  });
});

describe("remark-mdx-tolerant, void elements", () => {
  // ******************************************
  test.each([
    ["line<br>next", "<p>line<br/>next</p>"],
    ["a <br > b", "<p>a <br/> b</p>"],
    ["<br>", "<br/>"],
    ["<BR/>", "<br/>"],
    ["<hr>", "<hr/>"],
    ["<HR />  ", "<hr/>"],
    ["line<br/>next\n<hr/>\nend", "<p>line<br/>next</p>\n<hr/>\n<p>end</p>"],
  ])("%j", async (source, expected) => {
    expect(await render(source)).toBe(expected);
  });

  // ******************************************
  test("a void tag followed by text on its line is a text element", async () => {
    expect(await render("<br> text")).toBe("<p><br/> text</p>");
  });

  // ******************************************
  test("a void tag with attributes is left to MDX as real JSX", async () => {
    expect(await render('<br className="x" />')).toBe('<br class="x"/>');
    expect(await render('a <hr id="y"/> b')).toBe('<p>a <hr id="y"/> b</p>');
  });
});

describe("remark-mdx-tolerant, what it does not touch", () => {
  // ******************************************
  test("code fences and inline code", async () => {
    const fence = await render("```js\ny << 2 && a >= b\n```");
    expect(fence).toContain("&lt;&lt;");
    expect(fence).toContain("&gt;=");

    expect(await render("`x << 1`")).toBe("<p><code>x &lt;&lt; 1</code></p>");
  });

  // ******************************************
  test("expressions", async () => {
    expect(await render("{1 <= 2 ? 'yes' : 'no'}")).toBe("yes");
  });

  // ******************************************
  test("nested blockquote markers", async () => {
    expect(await render(">> nested")).toBe(
      "<blockquote>\n<blockquote>\n<p>nested</p>\n</blockquote>\n</blockquote>",
    );
  });

  // ******************************************
  test("real JSX", async () => {
    expect(await render("<Comp>x</Comp>")).toBe("<span>x</span>");
    expect(await render("<>frag</>")).toBe("frag");
    expect(await render("a <b>bold</b>")).toBe("<p>a <b>bold</b></p>");
  });

  // ******************************************
  test("an unclosed tag is still an error", async () => {
    await expect(render("a <b")).rejects.toThrow();
  });
});

describe("remark-mdx-tolerant, compatibility", () => {
  // ******************************************
  test("next-mdx-remote gives the same result", async () => {
    const source = "a << b <= c<br>\n\n>> nested\n\n`x << 1`";

    expect(await renderStaticNmr(source)).toBe(await renderStatic(source));
  });

  // ******************************************
  test("prepare() before the plugins gives the same result where it is safe", async () => {
    const source = "<<russian>> a <= b, c >= d<br>\n\n<hr>";

    expect(await render(String(prepare(source)))).toBe(await render(source));
  });
});

describe("prepare (deprecated)", () => {
  // ******************************************
  test("converts the source string", () => {
    expect(prepare("a<br>b<HR> 1 <= 2, 3 >= 1 <<x>>")).toBe(
      "a<br />b<hr /> 1\u202F≤\u202F2, 3\u202F≥\u202F1 «\u202Fx\u202F»",
    );
  });

  // ******************************************
  test("returns a non-string source as it is", () => {
    const file = new VFile("a <= b");

    expect(prepare(file)).toBe(file);
  });
});
