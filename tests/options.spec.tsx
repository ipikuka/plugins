import { describe, test, expect } from "vitest";
import remarkMdxRemoveExpressions from "remark-mdx-remove-expressions";
import { defListHastHandlers } from "remark-definition-list";
import type { Pluggable, PluginTuple } from "unified";

import { plugins } from "../src/index.js";

const isTuple = (p: Pluggable): p is PluginTuple => Array.isArray(p);

const hasRemoveExpressions = (list: Pluggable[] | null | undefined) =>
  (list ?? []).some((p) => (isTuple(p) ? p[0] : p) === remarkMdxRemoveExpressions);

describe("plugins options", () => {
  // ******************************************
  test("no options defaults to mdx", () => {
    const result = plugins();

    expect(hasRemoveExpressions(result.remarkPlugins)).toBe(true);
    expect(result.recmaPlugins).toBeDefined();
  });

  // ******************************************
  test("format null is treated as mdx", () => {
    const result = plugins({ format: null });
    const mdx = plugins({ format: "mdx" });

    expect(hasRemoveExpressions(result.remarkPlugins)).toBe(true);
    expect(result.remarkPlugins).toHaveLength(mdx.remarkPlugins?.length ?? -1);
    expect(result.recmaPlugins).toEqual(mdx.recmaPlugins);
  });

  // ******************************************
  test("format undefined is treated as mdx", () => {
    const result = plugins({ format: undefined });

    expect(hasRemoveExpressions(result.remarkPlugins)).toBe(true);
    expect(result.recmaPlugins).toBeDefined();
  });

  // ******************************************
  test("format md has no expression removal and no recma plugins", () => {
    const result = plugins({ format: "md" });

    expect(hasRemoveExpressions(result.remarkPlugins)).toBe(false);
    expect(result.recmaPlugins).toBeUndefined();
  });

  // ******************************************
  test("the definition list handlers for remark-rehype, in both formats", () => {
    expect(plugins({ format: "md" }).remarkRehypeOptions.handlers).toBe(defListHastHandlers);
    expect(plugins({ format: "mdx" }).remarkRehypeOptions.handlers).toBe(defListHastHandlers);
  });
});
