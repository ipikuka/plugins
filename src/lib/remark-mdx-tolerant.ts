import type { Processor } from "unified";
import type {} from "remark-parse";

import { mdxTolerant } from "./micromark-extension-mdx-tolerant.js";
import { mdxTolerantFromMarkdown } from "./mdast-util-mdx-tolerant.js";

/**
 * Remark plugin to let MDX parse `<<`, `<=`, `<-`, `<` + digit as text and
 * unclosed `<br>` / `<hr>` as void elements, instead of crashing.
 *
 * Use it only for MDX, after `remark-mdx` (as `@mdx-js/mdx` does).
 */
export default function remarkMdxTolerant(this: Processor) {
  const data = this.data();

  (data.micromarkExtensions ??= []).push(mdxTolerant());
  (data.fromMarkdownExtensions ??= []).push(mdxTolerantFromMarkdown());
}
