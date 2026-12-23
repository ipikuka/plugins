import type { Code, Construct, Effects, Extension, State } from "micromark-util-types";

/**
 * micromark-extension-mdx-tolerant
 * ================================
 *
 * Syntax extension for MDX only. MDX (micromark-extension-mdx-jsx) takes every
 * `<` as the start of JSX and crashes on what can never be JSX. This extension
 * handles exactly two groups of such input, and nothing else.
 *
 * 1. Literal `<` sequences, kept as plain text:
 *
 *    | Input              | Example    | Result        |
 *    | ------------------ | ---------- | ------------- |
 *    | `<<` (or longer)   | `a << b`   | text `a << b` |
 *    | `<=`               | `a <= b`   | text `a <= b` |
 *    | `<-`               | `a<-b`     | text `a<-b`   |
 *    | `<` + digit        | `a <3 you` | text          |
 *
 *    Only the `<` run is in the token, what follows is parsed as usual.
 *    A line starting with such a sequence is a paragraph, and it does not
 *    interrupt the paragraph before it (`x\n<< y` is one paragraph).
 *    The typography (`«`, `≤`) is not done here, textr does it on text nodes.
 *
 * 2. Unclosed, lowercase void tags, `<br>` and `<hr>`, turned into the same
 *    self-closing JSX elements MDX makes for `<br />` and `<hr />`:
 *
 *    | Input                  | Result                              |
 *    | ---------------------- | ----------------------------------- |
 *    | `<br>`, `<br  >`       | `br` element                        |
 *    | `<hr>`, `<hr\t>`       | `hr` element                        |
 *    | alone on its line      | flow element (`mdxJsxFlowElement`)  |
 *    | with more on its line  | text element (`mdxJsxTextElement`)  |
 *
 *    Spaces or tabs are allowed between the name and `>`, nothing else.
 *    A line starting with such a tag is never given to mdx-jsx, so
 *    `<br> <br>` works too (mdx-jsx would take `<br>` as an open tag).
 *
 * Left to MDX on purpose (it either handles them or reports a clear error):
 *
 * - self-closing forms, `<br/>`, `<br />`, `<hr />`: valid JSX already, and
 *   MDX makes the same element of them;
 * - any uppercase letter, `<BR>`, `<Br />`, `<HR>`: in MDX a capitalized name
 *   is a component reference, so `<Br />` must reach the user's component;
 *   an unclosed `<BR>` stays an error, as in any MDX;
 * - a void tag with its closing tag right after it, `<br></br>`, `<hr> </hr>`:
 *   valid JSX; only the closing tag right after it is looked for, finding one
 *   further away would need a full, JSX-aware parse;
 * - attributes, `<br class="x">`; a tag split over lines, `<br\n>`;
 * - an unclosed tag that could be real JSX, `a <b`: stays an error;
 * - `<` + space, `a < b`: MDX already parses it as text.
 *
 * Code (fenced and inline), expressions `{…}`, ESM and blockquote markers are
 * other constructs, so this extension never runs inside them.
 *
 * How it hooks in: micromark tries constructs of later extensions first, and
 * this one is added after `remark-mdx` (as `@mdx-js/mdx` does), so its text
 * constructs run before mdx-jsx's. For flow, mdx-jsx's construct is disabled
 * by name and wrapped (see `jsxFlow`): a construct that declines lets the next
 * one run, but mdx-jsx crashes on these inputs instead of declining.
 */

declare module "micromark-util-types" {
  interface TokenTypeMap {
    mdxTolerantLiteral: "mdxTolerantLiteral";
    mdxTolerantVoidText: "mdxTolerantVoidText";
    mdxTolerantVoidFlow: "mdxTolerantVoidFlow";
  }
}

const LESS_THAN = 60; // <
const GREATER_THAN = 62; // >
const EQUALS = 61; // =
const DASH = 45; // -
const SLASH = 47; // /
const LOWERCASE_B = 98; // b
const LOWERCASE_H = 104; // h
const LOWERCASE_R = 114; // r

const isDigit = (code: Code): boolean => code !== null && code >= 48 && code <= 57;
// micromark codes: -2 horizontal tab, -1 virtual space, 32 space
const isSpace = (code: Code): boolean => code === -2 || code === -1 || code === 32;
// micromark codes: null end of file, -5 / -4 / -3 line endings
const isLineEndingOrEof = (code: Code): boolean => code === null || code < -2;

/**
 * Group 1, in text: `<<` (or longer), `<=`, `<-`, `<` + digit.
 */
const literalText: Construct = {
  name: "mdxTolerantLiteral",
  tokenize(effects, ok, nok) {
    return start;

    // at `<`
    function start(code: Code): State | undefined {
      effects.enter("mdxTolerantLiteral");
      effects.consume(code);
      return after;
    }

    // after `<`
    function after(code: Code): State | undefined {
      if (code === LESS_THAN) {
        effects.consume(code);
        return run;
      }

      // `=`, `-` or the digit is not in the token
      if (code === EQUALS || code === DASH || isDigit(code)) {
        effects.exit("mdxTolerantLiteral");
        return ok(code);
      }

      return nok(code);
    }

    // after `<<`, more `<` go into the same token
    function run(code: Code): State | undefined {
      if (code === LESS_THAN) {
        effects.consume(code);
        return run;
      }

      effects.exit("mdxTolerantLiteral");
      return ok(code);
    }
  },
};

/**
 * Only used as a check: a closing tag right after a void tag, optionally after
 * spaces, like `<br></br>` or `<hr> </hr>`. That is valid JSX, left to mdx-jsx.
 */
const closingTagAhead: Construct = {
  name: "mdxTolerantClosingTagAhead",
  partial: true,
  tokenize(effects, ok, nok) {
    return start;

    function start(code: Code): State | undefined {
      effects.enter("mdxTolerantVoidText");
      return before(code);
    }

    function before(code: Code): State | undefined {
      if (isSpace(code)) {
        effects.consume(code);
        return before;
      }

      if (code !== LESS_THAN) return nok(code);

      effects.consume(code);
      return slash;
    }

    function slash(code: Code): State | undefined {
      if (code !== SLASH) return nok(code);

      effects.consume(code);
      effects.exit("mdxTolerantVoidText");
      return ok;
    }
  },
};

/**
 * Group 2: `<br>` or `<hr>`, lowercase, unclosed, optional spaces before `>`,
 * not followed right away by a closing tag.
 *
 * In text it ends after `>`. In flow, only spaces may follow up to the end of
 * the line; otherwise it declines and the line is parsed as a paragraph.
 */
function tokenizeVoid(
  effects: Effects,
  ok: State,
  nok: State,
  type: "mdxTolerantVoidText" | "mdxTolerantVoidFlow",
): State {
  return start;

  // at `<`
  function start(code: Code): State | undefined {
    effects.enter(type);
    effects.consume(code);
    return name;
  }

  // after `<`, at `b` or `h`, lowercase only
  function name(code: Code): State | undefined {
    if (code === LOWERCASE_B || code === LOWERCASE_H) {
      effects.consume(code);
      return nameEnd;
    }

    return nok(code);
  }

  // at `r`, lowercase only
  function nameEnd(code: Code): State | undefined {
    if (code === LOWERCASE_R) {
      effects.consume(code);
      return beforeClose;
    }

    return nok(code);
  }

  // spaces, then `>`; a `/`, another name character or an attribute declines
  function beforeClose(code: Code): State | undefined {
    if (isSpace(code)) {
      effects.consume(code);
      return beforeClose;
    }

    if (code !== GREATER_THAN) return nok(code);

    effects.consume(code);
    return effects.check(closingTagAhead, nok, afterClose);
  }

  function afterClose(code: Code): State | undefined {
    if (type === "mdxTolerantVoidText") {
      effects.exit(type);
      return ok(code);
    }

    return trailing(code);
  }

  // flow only: spaces, then the end of the line
  function trailing(code: Code): State | undefined {
    if (isSpace(code)) {
      effects.consume(code);
      return trailing;
    }

    if (isLineEndingOrEof(code)) {
      effects.exit(type);
      return ok(code);
    }

    return nok(code);
  }
}

const voidText: Construct = {
  name: "mdxTolerantVoidText",
  tokenize(effects, ok, nok) {
    return tokenizeVoid(effects, ok, nok, "mdxTolerantVoidText");
  },
};

const voidFlow: Construct = {
  name: "mdxTolerantVoidFlow",
  tokenize(effects, ok, nok) {
    return tokenizeVoid(effects, ok, nok, "mdxTolerantVoidFlow");
  },
};

/**
 * mdx-jsx's own flow construct, disabled by name below and wrapped here.
 *
 * It declines (so the line becomes a paragraph, or continues one, and the text
 * constructs above handle it) when the line starts with a group 1 sequence or
 * a group 2 tag. Otherwise it is mdx-jsx's construct, unchanged.
 */
const JSX_FLOW = "mdxJsxFlowTag";

const jsxFlow: Construct = {
  name: "mdxTolerantJsxFlow",
  concrete: true,
  tokenize(effects, ok, nok) {
    // always defined, this extension registers `flow[60]` itself
    const constructs = [this.parser.constructs.flow[LESS_THAN]].flat();
    const original = constructs.find((construct) => construct?.name === JSX_FLOW);

    // without `remark-mdx` (plain markdown) there is no JSX to wrap
    /* v8 ignore next */
    if (!original) return nok;

    const jsx = original.tokenize.call(this, effects, ok, nok);

    return effects.check(literalText, nok, effects.check(voidText, nok, jsx));
  },
};

/**
 * The extension: group 2 before group 1 for `<`, in flow and in text.
 */
export function mdxTolerant(): Extension {
  return {
    disable: { null: [JSX_FLOW] },
    flow: { [LESS_THAN]: [voidFlow, jsxFlow] },
    text: { [LESS_THAN]: [voidText, literalText] },
  };
}
