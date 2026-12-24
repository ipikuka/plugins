import type { Html } from "mdast";
import type { Handlers, Raw, State } from "mdast-util-to-hast";
import { defListHastHandlers } from "remark-definition-list";

type HandlersOptions = {
  format: "md" | "mdx";
};

/**
 * Turn an mdast `html` node into hast (`raw` node in dangerous mode, otherwise nothing).
 *
 * it skips the html that looks like a react component, such as <Comp />, and
 * it is designed for only markdown "md" format documents in the @mdx-js/mdx
 */
function html(state: State, node: Html) {
  /* v8 ignore next */
  if (!state.options.allowDangerousHtml) return undefined;

  // check if it is a react component name pattern, then return undefined
  const componentName = node.value.match(/<([A-Z][^/\s>]+)/)?.[1];
  if (componentName) return undefined;

  const result: Raw = { type: "raw", value: node.value };
  state.patch(node, result);
  return state.applyData(node, result);
}

export function handlers({ format }: HandlersOptions): Handlers {
  return {
    ...defListHastHandlers, // the definition list into <dl>, <dt> and <dd>, instead of <div>
    abbrDefinition: () => undefined, // the definition of an abbreviation is not rendered, remark-abbr
    ...(format === "md" ? { html } : {}), // markdown only
  };
}
