import { describe, test, expect } from "vitest";

import { renderStatic } from "./utils/next-mdx-remote-client.js";
import { renderStatic as renderStaticNmr } from "./utils/next-mdx-remote.js";

const scope = {
  data: { alt: "ALT", list: ["L0"], count: 5, poster: "/p.png", fn: () => "FN" },
};

const renderers = [
  ["next-mdx-remote-client", (source: string) => renderStatic(source, { scope })],
  ["next-mdx-remote", (source: string) => renderStaticNmr(source, { scope })],
] as const;

describe.each(renderers)(
  "the expressions with rehype-image-toolkit in MDX, %s",
  (_, render) => {
    // ******************************************
    test.each([
      ["![^{data.alt}](x.png)", 'alt="ALT"/><figcaption>ALT</figcaption></figure>'],
      ["![^cap {data.alt}]([/x.png])", "<figcaption>cap ALT</figcaption></figure></a>"],
      ["![^{data.alt}]((/x.png))", "</a><figcaption>ALT</figcaption></figure>"],
      ["[![^{data.alt}](x.png)](/go)", "<figcaption>ALT</figcaption></figure></a>"],
      ["![^{data.alt}](v.mp4)", "</video><figcaption>ALT</figcaption></figure>"],
      ["![^plain](x.png)", "<figcaption>plain</figcaption>"],
      ["![^{process.env.HOME}](x.png)", "<figcaption>{process.env.HOME}</figcaption>"],
    ])("the caption, %j", async (source, expected) => {
      expect(await render(source)).toContain(expected);
    });

    // ******************************************
    test.each([
      ["![]({data.list[0]})", 'src="L0"'],
      ["![](</{data.fn()}.png>)", 'src="/FN.png"'],
      ["![](/image(1).png)", 'src="/image(1).png"'],
      ["![](/%E0.png)", 'src="/%E0.png"'],
    ])("the source, %j", async (source, expected) => {
      expect(await render(source)).toContain(expected);
    });

    // ******************************************
    test.each([
      [
        `![](x.png "{data.count >= 3 ? 'many' : 'few'} > 300x200")`,
        'title="many" width="300" height="200"',
      ],
      ['![](v.mp4 "> poster={data.poster}")', '<video poster="/p.png">'],
    ])("the title, %j", async (source, expected) => {
      expect(await render(source)).toContain(expected);
    });
  },
);
