import type { CompileContext, Extension, Token } from "mdast-util-from-markdown";
import type {} from "mdast-util-mdx-jsx";

/**
 * mdast-util-mdx-tolerant
 * =======================
 *
 * mdast-util-from-markdown extension that turns the tokens of
 * `micromark-extension-mdx-tolerant` into mdast, see that file for which
 * input makes which token.
 *
 * | Token                 | Example input | mdast                                 |
 * | --------------------- | ------------- | ------------------------------------- |
 * | `mdxTolerantLiteral`  | `<<`, `<`     | text, merged into the adjacent text   |
 * | `mdxTolerantVoidText` | `a <br> b`    | `mdxJsxTextElement`, `br` or `hr`     |
 * | `mdxTolerantVoidFlow` | `<hr>` alone  | `mdxJsxFlowElement`, `br` or `hr`     |
 *
 * The elements have no attributes and no children, they are exactly what
 * mdast-util-mdx-jsx makes for `<br />` and `<hr />`, so the rest of the
 * pipeline (remark-rehype, recma) sees no difference.
 */

/**
 * `br` or `hr`: the two characters after `<`, lowercase by the syntax.
 */
function voidName(this: CompileContext, token: Token): string {
  return this.sliceSerialize(token).slice(1, 3);
}

export function mdxTolerantFromMarkdown(): Extension {
  return {
    enter: {
      // handled like any text data, so `a << b` is a single text node
      mdxTolerantLiteral(token) {
        this.config.enter.data?.call(this, token);
      },
      mdxTolerantVoidText(token) {
        const name = voidName.call(this, token);
        this.enter({ type: "mdxJsxTextElement", name, attributes: [], children: [] }, token);
      },
      mdxTolerantVoidFlow(token) {
        const name = voidName.call(this, token);
        this.enter({ type: "mdxJsxFlowElement", name, attributes: [], children: [] }, token);
      },
    },
    exit: {
      mdxTolerantLiteral(token) {
        this.config.exit.data?.call(this, token);
      },
      mdxTolerantVoidText(token) {
        this.exit(token);
      },
      mdxTolerantVoidFlow(token) {
        this.exit(token);
      },
    },
  };
}
