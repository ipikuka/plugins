import type { PluggableList } from "unified";

import rehypeAutolinkHeadings, {
  type Options as AutoLinkHeadingsOptions,
} from "rehype-autolink-headings";
import rehypePreLanguage from "rehype-pre-language";
import rehypeCodeMeta from "rehype-code-meta";
import rehypePrismPlus from "rehype-prism-plus";
import rehypeRaw, { type Options as RehypeRawOptions } from "rehype-raw";
import rehypeFlexibleSlug from "rehype-flexible-slug";
import rehypeFlexibleToc, { type FlexibleTocOptions, type TocItem } from "rehype-flexible-toc";
import rehypeImageToolkit from "rehype-image-toolkit";
import { h } from "hastscript";
import { visit, EXIT } from "unist-util-visit";

// from @mdx-js/mdx
const nodeTypes = [
  "mdxFlowExpression",
  "mdxJsxFlowElement",
  "mdxJsxTextElement",
  "mdxTextExpression",
  "mdxjsEsm",
];

/**
 * runs rehype-raw only if there is a raw node in the tree, for MDX;
 * there is no raw node in MDX unless a plugin produces an html node
 */
function rehypeRawIfNeeded(options: RehypeRawOptions) {
  const transform = rehypeRaw(options);

  return (...[tree, file]: Parameters<typeof transform>) => {
    let hasRaw = false;

    visit(tree, "raw", () => {
      hasRaw = true;
      return EXIT;
    });

    return hasRaw ? transform(tree, file) : undefined; // undefined: the tree stays the same
  };
}

/**
 * the icon of the link that rehype-autolink-headings adds to the headings
 */
const copylink = () => h("icon.copylink");

const isCopylink = (node: TocItem["content"][number]) =>
  node.type === "element" &&
  node.tagName === "icon" &&
  Array.isArray(node.properties.className) &&
  node.properties.className.includes("copylink");

/**
 * removes the icon from the content of the TOC items; it is there if the TOC runs after
 * rehype-autolink-headings, since rehype-flexible-toc unwraps the link but keeps its children
 */
const removeCopylink = (toc: TocItem[]) => {
  for (const item of toc) {
    item.content = item.content.filter((node) => !isCopylink(node));
  }
};

type RehypeOptions = {
  format: "md" | "mdx";
};

export function rehypePlugins({ format }: RehypeOptions): PluggableList {
  return [
    rehypeCodeMeta, // copy code.data.meta to code.properties.metastring
    // [rehypeRaw, { passThrough: nodeTypes }], // allow HTML elements in markdown, "passThrough" is for mdx
    // allow HTML elements in markdown, and in MDX only if there is a raw node, "passThrough" is for mdx
    format === "md" ? rehypeRaw : [rehypeRawIfNeeded, { passThrough: nodeTypes }],
    [rehypeFlexibleSlug, { keepExpressionsAsText: format === "mdx" }], // add id to headings.
    [
      rehypeFlexibleToc, // the table of contents in `vfile.data.toc`, from the heading ids
      {
        // skip the "Footnotes" heading of the footnote section
        skipParents: (node) =>
          node.type === "element" &&
          "dataFootnotes" in (node as unknown as { properties: object }).properties, // properties is required for elements in hast
        keepExpressionsAsText: format === "mdx", // the same as in the ids
        callback: removeCopylink, // wherever the TOC runs, before or after the autolink
      } as FlexibleTocOptions,
    ],
    [
      rehypeAutolinkHeadings, // add link to headings back to themselves.
      {
        behavior: "prepend",
        properties: { className: ["anchor-copylink"] },
        content: () => [copylink()],
      } as AutoLinkHeadingsOptions,
    ],
    [rehypePrismPlus, { ignoreMissing: true }],
    [rehypePreLanguage, "data-language"], // add "data-language" property to <pre> elements
    rehypeImageToolkit,
  ];
}
