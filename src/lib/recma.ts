import type { PluggableList } from "unified";

import recmaMdxChangeProps from "recma-mdx-change-props";
import recmaMdxEscapeMissingComponents from "recma-mdx-escape-missing-components";
import recmaMdxInterpolate from "recma-mdx-interpolate";

type RecmaOptions = {
  format: "md" | "mdx";
};

export function recmaPlugins({ format }: RecmaOptions): PluggableList | undefined {
  if (format === "md") return undefined;

  return [recmaMdxEscapeMissingComponents, recmaMdxChangeProps, recmaMdxInterpolate];
}
