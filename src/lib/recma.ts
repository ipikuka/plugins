import type { PluggableList } from "unified";

import recmaMdxChangeProps from "recma-mdx-change-props";
import recmaMdxEscapeMissingComponents from "recma-mdx-escape-missing-components";
import recmaMdxInterpolate from "recma-mdx-interpolate";
import { isDangerousExpression } from "remark-mdx-remove-expressions";

type RecmaOptions = {
  format: "md" | "mdx";
};

export function recmaPlugins({ format }: RecmaOptions): PluggableList | undefined {
  if (format === "md") return undefined;

  return [
    recmaMdxEscapeMissingComponents,
    recmaMdxChangeProps,
    // remark-mdx-remove-expressions does not see the expressions in the parts of the links and images, and in codes
    [recmaMdxInterpolate, { skipExpression: isDangerousExpression }],
  ];
}
