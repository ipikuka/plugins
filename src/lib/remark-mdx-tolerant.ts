import type { Processor } from "unified";
import type {} from "remark-parse";

import { mdxTolerant } from "./micromark-extension-mdx-tolerant.js";
import { mdxTolerantFromMarkdown } from "./mdast-util-mdx-tolerant.js";

/**
 * remark-mdx-tolerant
 * ===================
 *
 * Remark plugin, for MDX only, that keeps the MDX parser from crashing on
 * input that can never be JSX:
 *
 * - `<<` (or longer), `<=`, `<-`, `<` + digit → plain text;
 * - unclosed, lowercase `<br>` and `<hr>` → the same `br` / `hr` elements MDX
 *   makes for `<br />` and `<hr />`.
 *
 * Everything else is left to MDX: self-closing tags, any uppercase name
 * (`<Br />` is a component reference), `<br></br>`, attributes, real JSX.
 * The full list, with examples, is in `micromark-extension-mdx-tolerant.ts`.
 *
 * It registers the syntax extension and its mdast extension. Use it after
 * `remark-mdx`, as `@mdx-js/mdx` does (its `remarkPlugins` come after it);
 * without `remark-mdx` it changes nothing that markdown would not already do.
 */
export default function remarkMdxTolerant(this: Processor) {
  const data = this.data();

  (data.micromarkExtensions ??= []).push(mdxTolerant());
  (data.fromMarkdownExtensions ??= []).push(mdxTolerantFromMarkdown());
}
