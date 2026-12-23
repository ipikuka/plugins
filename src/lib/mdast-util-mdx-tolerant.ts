import type { CompileContext, Extension, Token } from "mdast-util-from-markdown";
import type {} from "mdast-util-mdx-jsx";

/**
 * Turns the tokens of `micromark-extension-mdx-tolerant` into mdast:
 * - literal `<` sequences become (part of) text nodes;
 * - void tags become self-closing JSX elements, `br` or `hr`.
 */

function voidName(this: CompileContext, token: Token): string {
  return this.sliceSerialize(token).slice(1, 3).toLowerCase();
}

export function mdxTolerantFromMarkdown(): Extension {
  return {
    enter: {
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
