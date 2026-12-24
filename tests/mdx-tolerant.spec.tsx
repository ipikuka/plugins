import { describe, test, expect } from "vitest";

import { renderStatic } from "./utils/next-mdx-remote-client.js";
import { renderStatic as renderStaticNmr } from "./utils/next-mdx-remote.js";

const components = {
  Comp: ({ children }: { children?: React.ReactNode }) => <span>{children}</span>,
};

const render = (source: string) => renderStatic(source, { components });

// a lone `<<` is parsed as text and stays as written, remark-guillemets converts pairs only
describe("remark-mdx-tolerant, sequences that can never be JSX", () => {
  // ******************************************
  test.each([
    ["a << b", "<p>a &lt;&lt; b</p>"],
    ["<<russian>>", "<p>«\u202Frussian\u202F»</p>"],
    ["a <= b and c >= d", "<p>a\u202F≤\u202Fb and c\u202F≥\u202Fd</p>"],
    ["a<-b", "<p>a&lt;-b</p>"],
    ["<<<", "<p>&lt;&lt;&lt;</p>"],
  ])("%j", async (source, expected) => {
    expect(await render(source)).toBe(expected);
  });

  // ******************************************
  test("a line starting with a literal sequence continues the paragraph", async () => {
    expect(await render("x\n<< y")).toBe("<p>x\n&lt;&lt; y</p>");
    // parsed as text; orEqual needs a word character right before `<=`, so it stays as is
    expect(await render("- a\n<= b")).toBe("<ul>\n<li>a\n&lt;= b</li>\n</ul>");
  });

  // ******************************************
  test("inside JSX children and blockquotes", async () => {
    expect(await render("<Comp>a << b</Comp>")).toBe("<span>a &lt;&lt; b</span>");
    expect(await render("> a >> b")).toBe("<blockquote>\n<p>a &gt;&gt; b</p>\n</blockquote>");
  });
});

describe("remark-mdx-tolerant, void elements", () => {
  // ******************************************
  test.each([
    ["line<br>next", "<p>line<br/>next</p>"],
    ["a <br > b", "<p>a <br/> b</p>"],
    ["<br>", "<br/>"],
    ["<br  >", "<br/>"],
    ["<hr>", "<hr/>"],
    ["<hr>  ", "<hr/>"],
    ["line<br/>next\n<hr/>\nend", "<p>line<br/>next</p>\n<hr/>\n<p>end</p>"],
  ])("%j", async (source, expected) => {
    expect(await render(source)).toBe(expected);
  });

  // ******************************************
  test("a void tag followed by text on its line is a text element", async () => {
    expect(await render("<br> text")).toBe("<p><br/> text</p>");
  });

  // ******************************************
  test.each([
    ["<br> <br>", "<br/>\n<br/>"],
    ["<br><br>", "<br/>\n<br/>"],
    ["<hr> <br>", "<hr/>\n<br/>"],
    ["<br> <Comp>x</Comp>", "<br/>\n<span>x</span>"],
    ["x\n<br> <br>", "<p>x</p>\n<br/>\n<br/>"],
  ])("an unclosed void tag followed by more on its line, %j", async (source, expected) => {
    expect(await render(source)).toBe(expected);
  });

  // ******************************************
  test("a void tag with its closing tag is left to MDX as real JSX", async () => {
    expect(await render("<br></br>")).toBe("<br/>");
    expect(await render("<hr> </hr>")).toBe("<hr/>");
    expect(await render("a <br></br> b")).toBe("<p>a <br/> b</p>");
  });

  // ******************************************
  test("self-closing forms are left to MDX, which makes the same element", async () => {
    expect(await render("<br/>")).toBe("<br/>");
    expect(await render("a <br /> b")).toBe("<p>a <br/> b</p>");
    expect(await render("<hr />")).toBe("<hr/>");
  });

  // ******************************************
  test("an uppercase name is a component reference, not touched", async () => {
    const Line = () => <i>component</i>;
    const options = { components: { BR: Line, Br: Line, HR: Line, Hr: Line } };

    expect(await renderStatic("<BR />", options)).toBe("<i>component</i>");
    expect(await renderStatic("a <Br /> b", options)).toBe("<p>a <i>component</i> b</p>");
    expect(await renderStatic("<HR />", options)).toBe("<i>component</i>");
    expect(await renderStatic("<Hr>x</Hr>", options)).toBe("<i>component</i>");
  });

  // ******************************************
  test.each(["<BR>", "<Hr>", "a <bR> b"])(
    "an unclosed uppercase tag is an error, %j",
    async (source) => {
      await expect(render(source)).rejects.toThrow();
    },
  );

  // ******************************************
  test("a void tag with attributes is left to MDX as real JSX", async () => {
    expect(await render('<br className="x" />')).toBe('<br class="x"/>');
    expect(await render('a <hr id="y"/> b')).toBe('<p>a <hr id="y"/> b</p>');
  });
});

// parsed as text, then remark-custom-header-id makes it the id of the heading
describe("remark-mdx-tolerant, heading id", () => {
  // ******************************************
  test.each([
    ["## Usage {#custom}", "custom", "Usage"],
    ["## Usage {#custom} ##", "custom", "Usage"],
    ["Usage {#custom}\n---", "custom", "Usage"],
    ["## *Usage* {1 + 1} {#my-id_1}", "my-id_1", "<em>Usage</em> 2"],
  ])("%j", async (source, id, content) => {
    const html = await render(source);

    expect(html).toContain(`<h2 id="${id}">`);
    expect(html).toContain(`href="#${id}"`);
    expect(html).toContain(`${content}</h2>`);
    expect(html).not.toContain("{#");
  });

  // ******************************************
  test("is the same as in markdown", async () => {
    const source = "## Usage {#custom}\n\ntext {#custom}";

    expect(await render(source)).toBe(
      await renderStatic(source, { mdxOptions: { format: "md" } }),
    );
  });

  // ******************************************
  test("is text in a paragraph", async () => {
    expect(await render("text {#custom}")).toBe("<p>text {#custom}</p>");
  });

  // ******************************************
  test.each(["{#custom}", "## Usage {#a b}"])("is still an error, %j", async (source) => {
    await expect(render(source)).rejects.toThrow();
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
});
