import type { Root, Text } from "mdast";
import { visit } from "unist-util-visit";

type AbbrNode = {
  value?: string;
  identifier: string;
  children?: Text[];
  data: { hChildren?: unknown };
};

/**
 * Remark plugin that gives the `abbr` node of `@richardtowers/remark-abbr` its text as a child,
 * which is only in `data.hChildren` otherwise, and removes its `value`, which is the definition;
 * so the plugins that read the text, like `remark-smartypants`, see the abbreviation.
 * The html output is the same.
 */
export function remarkAbbrText() {
  return (tree: Root) => {
    visit(tree, "abbr", (node) => {
      const abbr = node as unknown as AbbrNode;

      abbr.children = [{ type: "text", value: abbr.identifier }];
      delete abbr.value;
      delete abbr.data.hChildren;
    });
  };
}
