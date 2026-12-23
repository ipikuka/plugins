import type { Code, Construct, Effects, Extension, State } from "micromark-util-types";

/**
 * MDX (micromark-extension-mdx-jsx) treats every `<` as the start of JSX and
 * crashes on sequences that can never be JSX, like `<<`, `<=`, `<-`, `<3`,
 * and on unclosed void tags like `<br>` and `<hr>`.
 *
 * This extension runs before mdx-jsx (later extensions are tried first) and:
 * - keeps `<<` (and longer runs), `<=`, `<-`, `<` + digit as plain text;
 * - turns `<br>`, `<br/>`, `<br />`, `<hr>`, `<hr/>`, `<hr />` (any case)
 *   into self-closing JSX elements with a lowercase name.
 *
 * Code, inline code, expressions and ESM are other constructs, so they are
 * never touched. A line starting with a literal sequence is a paragraph and
 * does not interrupt the paragraph before it.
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

const isDigit = (code: Code): boolean => code !== null && code >= 48 && code <= 57;
const isSpace = (code: Code): boolean => code === -2 || code === -1 || code === 32;
const isLineEndingOrEof = (code: Code): boolean => code === null || code < -2;
const isLetter = (code: Code, lower: number): boolean => code === lower || code === lower - 32;

/**
 * `<<`, `<=`, `<-`, `<` + digit, as plain text.
 * Only `<` (or `<<`) is in the token; what follows is parsed as usual.
 */
const literalText: Construct = {
  name: "mdxTolerantLiteral",
  tokenize(effects, ok, nok) {
    return start;

    function start(code: Code): State | undefined {
      effects.enter("mdxTolerantLiteral");
      effects.consume(code);
      return after;
    }

    function after(code: Code): State | undefined {
      if (code === LESS_THAN) {
        effects.consume(code);
        return run;
      }

      if (code === EQUALS || code === DASH || isDigit(code)) {
        effects.exit("mdxTolerantLiteral");
        return ok(code);
      }

      return nok(code);
    }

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
 * mdx-jsx's own flow construct, disabled by name below and wrapped here.
 * It is skipped when the line starts with a literal sequence, so that line
 * is a paragraph (or continues one) instead of crashing as broken JSX.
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

    return effects.check(literalText, nok, original.tokenize.call(this, effects, ok, nok));
  },
};

/**
 * `<br>`, `<br/>`, `<br />`, `<hr>`… in any case.
 */
function tokenizeVoid(
  effects: Effects,
  ok: State,
  nok: State,
  type: "mdxTolerantVoidText" | "mdxTolerantVoidFlow",
): State {
  return start;

  function start(code: Code): State | undefined {
    effects.enter(type);
    effects.consume(code);
    return name;
  }

  function name(code: Code): State | undefined {
    if (isLetter(code, 98) || isLetter(code, 104)) {
      // b or h
      effects.consume(code);
      return nameEnd;
    }

    return nok(code);
  }

  function nameEnd(code: Code): State | undefined {
    if (isLetter(code, 114)) {
      // r
      effects.consume(code);
      return beforeClose;
    }

    return nok(code);
  }

  function beforeClose(code: Code): State | undefined {
    if (isSpace(code)) {
      effects.consume(code);
      return beforeClose;
    }

    if (code === SLASH) {
      effects.consume(code);
      return close;
    }

    return close(code);
  }

  function close(code: Code): State | undefined {
    if (code !== GREATER_THAN) return nok(code);

    effects.consume(code);

    if (type === "mdxTolerantVoidText") {
      effects.exit(type);
      return ok;
    }

    return trailing;
  }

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

export function mdxTolerant(): Extension {
  return {
    disable: { null: [JSX_FLOW] },
    flow: { [LESS_THAN]: [voidFlow, jsxFlow] },
    text: { [LESS_THAN]: [voidText, literalText] },
  };
}
