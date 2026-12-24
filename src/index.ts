import type { TocItem } from "rehype-flexible-toc";
import type { PluggableList } from "unified";
import type { Handlers } from "mdast-util-to-hast";

import { remarkPlugins } from "./lib/remark.js";
import { rehypePlugins } from "./lib/rehype.js";
import { recmaPlugins } from "./lib/recma.js";
import { handlers } from "./lib/handlers.js";

export type { TocItem };

// to find the entries in the lists and wrap them, such as for the SICF of next-mdx-remote-client
export { default as rehypeFlexibleSlug, type FlexibleSlugOptions } from "rehype-flexible-slug";
export { default as rehypeFlexibleToc, type FlexibleTocOptions } from "rehype-flexible-toc";

export type Options = {
  format?: "md" | "mdx" | null | undefined; // CompileOptions["format"] from @mdx-js/mdx
};

export function plugins(options: Options = {}): {
  remarkPlugins: PluggableList | null | undefined;
  rehypePlugins: PluggableList | null | undefined;
  recmaPlugins?: PluggableList | null | undefined;
  remarkRehypeOptions: { handlers: Handlers };
} {
  // null and undefined fall back to "mdx", like @mdx-js/mdx does
  const format = options.format ?? "mdx";

  return {
    remarkPlugins: remarkPlugins({ format }),
    rehypePlugins: rehypePlugins({ format }),
    recmaPlugins: recmaPlugins({ format }),
    remarkRehypeOptions: { handlers: handlers({ format }) },
  };
}
