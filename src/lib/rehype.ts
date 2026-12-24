import type { PluggableList } from "unified";

import rehypeAutolinkHeadings, {
  type Options as AutoLinkHeadingsOptions,
} from "rehype-autolink-headings";
import rehypePreLanguage from "rehype-pre-language";
import rehypeCodeMeta from "rehype-code-meta";
import rehypePrismPlus from "rehype-prism-plus";
import rehypeRaw from "rehype-raw";
import rehypeFlexibleSlug from "rehype-flexible-slug";
import rehypeImageToolkit from "rehype-image-toolkit";
import { h } from "hastscript";

// from @mdx-js/mdx
// const nodeTypes = [
//   "mdxFlowExpression",
//   "mdxJsxFlowElement",
//   "mdxJsxTextElement",
//   "mdxTextExpression",
//   "mdxjsEsm",
// ] as const;

type RehypeOptions = {
  format: "md" | "mdx";
};

export function rehypePlugins({ format }: RehypeOptions): PluggableList {
  return [
    rehypeCodeMeta, // copy code.data.meta to code.properties.metastring
    // [rehypeRaw, { passThrough: nodeTypes }], // allow HTML elements in markdown, "passThrough" is for mdx
    ...(format === "md" ? [rehypeRaw] : []), // allow HTML elements in markdown, there is no raw node in MDX
    rehypeFlexibleSlug, // add id to headings.
    [
      rehypeAutolinkHeadings, // add link to headings back to themselves.
      {
        behavior: "prepend",
        properties: { className: ["anchor-copylink"] },
        content: () => [h("icon.copylink")],
      } as AutoLinkHeadingsOptions,
    ],
    [rehypePrismPlus, { ignoreMissing: true }],
    [rehypePreLanguage, "data-language"], // add "data-language" property to <pre> elements
    rehypeImageToolkit,
  ];
}
