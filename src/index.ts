import type { TocItem } from "rehype-flexible-toc";
import type { PluggableList } from "unified";

import { remarkPlugins } from "./lib/remark.js";
import { rehypePlugins } from "./lib/rehype.js";
import { recmaPlugins } from "./lib/recma.js";

export type { TocItem };

export type Options = {
  format?: "md" | "mdx" | null | undefined; // CompileOptions["format"] from @mdx-js/mdx
};

export function plugins(options: Options = {}): {
  remarkPlugins: PluggableList | null | undefined;
  rehypePlugins: PluggableList | null | undefined;
  recmaPlugins?: PluggableList | null | undefined;
} {
  // null and undefined fall back to "mdx", like @mdx-js/mdx does
  const format = options.format ?? "mdx";

  return {
    remarkPlugins: remarkPlugins({ format }),
    rehypePlugins: rehypePlugins({ format }),
    recmaPlugins: recmaPlugins({ format }),
  };
}
