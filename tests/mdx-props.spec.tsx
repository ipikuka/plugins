import { describe, test, expect } from "vitest";
import { evaluate } from "@mdx-js/mdx";
import * as runtime from "react/jsx-runtime";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { plugins } from "../src/index.js";
import { renderStatic } from "./utils/next-mdx-remote-client.jsx";

async function render(source: string, props: Record<string, unknown>) {
  const { default: Content } = await evaluate(source, {
    ...runtime,
    ...plugins({ format: "mdx" }),
  });

  return renderToStaticMarkup(createElement(Content, props));
}

describe("the props in MDX are the props of the document", () => {
  // ******************************************
  test("in an expression", async () => {
    expect(await render("Hello {props.bar}", { bar: "world" })).toBe("<p>Hello world</p>");
  });

  // ******************************************
  test("the children", async () => {
    expect(await render("<div>{props.children}</div>", { children: "world" })).toBe(
      "<div>world</div>",
    );
  });

  // ******************************************
  test("in a link and in a code, with recma-mdx-interpolate", async () => {
    const result = await render('[text](/{props.bar} "{props.bar}") `{{props.bar}}`', {
      bar: "world",
    });

    expect(result).toBe('<p><a href="/world" title="world">text</a> <code>world</code></p>');
  });

  // ******************************************
  test("a props key in the scope is shadowed", async () => {
    const result = await renderStatic("Hello {props.bar} {foo}", {
      scope: { props: { bar: "world" }, foo: "foo" },
    });

    expect(result).toBe("<p>Hello  foo</p>");
  });
});
