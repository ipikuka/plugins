import { describe, test, expect } from "vitest";
import dedent from "dedent";
import { evaluate } from "@mdx-js/mdx";
import * as runtime from "react/jsx-runtime";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { plugins } from "../src/index.js";

async function render(
  source: string,
  format: "md" | "mdx",
  props: Record<string, unknown> = {},
) {
  const { default: Content } = await evaluate(source, {
    ...runtime,
    format,
    ...plugins({ format }),
  });

  return renderToStaticMarkup(createElement(Content, props));
}

const div = (text: string) =>
  `<div class="flexible-paragraph-wrapper"><p class="flexible-paragraph">${text}</p></div>`;

describe.each(["md", "mdx"] as const)("escaping with two backslashes, format %s", (format) => {
  // ******************************************
  test("the marked and the inserted text", async () => {
    expect(await render(String.raw`a\\==b and c==d`, format)).toBe("<p>a==b and c==d</p>");
    expect(await render(String.raw`C\\++, x++`, format)).toBe("<p>C++, x++</p>");
  });

  // ******************************************
  test("the flexible paragraphs", async () => {
    expect(await render(String.raw`x \\=> y`, format)).toBe("<p>x =&gt; y</p>");
    expect(await render(String.raw`x \\~> y`, format)).toBe("<p>x ~&gt; y</p>");
  });
});

describe.each(["md", "mdx"] as const)("the flexible paragraphs, format %s", (format) => {
  // ******************************************
  test("a marker without a text does not throw an error", async () => {
    expect(await render("=>", format)).toBe("<p>=&gt;</p>");
    expect(await render("a =>", format)).toBe("<p>a</p>");
  });

  // ******************************************
  test("a marker after another element or a break starts a new paragraph", async () => {
    expect(await render("**a** => b", format)).toBe(`<p><strong>a</strong></p>\n${div("b")}`);
    expect(await render("a  \n=> b", format)).toBe(`<p>a</p>\n${div("b")}`);
  });
});

describe("the values in a code and in a link, in MDX", () => {
  const props = { version: "1.0" };

  // ******************************************
  test("a code block that has only one line", async () => {
    const source = dedent`
      \`\`\`txt
      npm i pkg@{{props.version}}
      \`\`\`
    `;

    expect(await render(source, "mdx", props)).toContain(
      '<span class="code-line">npm i pkg@1.0\n</span>',
    );
  });

  // ******************************************
  test("a code in a link needs double curly braces", async () => {
    const source = "[a `{props.version}` `{{props.version}}`](url)";

    expect(await render(source, "mdx", props)).toBe(
      '<p><a href="url">a <code>{props.version}</code> <code>1.0</code></a></p>',
    );
  });
});

describe("the components that are not provided, in MDX", () => {
  // ******************************************
  test("nothing is shown, also if the document has nothing else", async () => {
    expect(await render("<MyComponent />", "mdx")).toBe("");
    expect(await render("<MyComponent />\n\ntext", "mdx")).toBe("\n<p>text</p>");
  });

  // ******************************************
  test("nothing is shown for a component with a dot", async () => {
    expect(await render("<Tabs.Item />", "mdx")).toBe("");
    expect(await render("<Tabs.Item />\n\ntext", "mdx")).toBe("\n<p>text</p>");
  });

  // ******************************************
  test("throws an error if the component is provided without the member", async () => {
    await expect(render("<Tabs.Item />", "mdx", { components: { Tabs: {} } })).rejects.toThrow(
      "Expected component `Tabs.Item` to be defined",
    );
  });
});
