// U+00A0 NO-BREAK SPACE
// U+202F NARROW NO-BREAK SPACE
// U+0020 SPACE

/**
 * Textr plugin: a function that replaces below, only where they can not be a
 * list label like `(a), (b), (c)` or `(p), (q), (r)`.
 *
 * (c) (C) → ©, after "copyright", or before a year that is a word on its own
 *   (a space, a punctuation mark or the end follows it, not a letter or `'`):
 *   `(c) 2024`, `(c)2024`, `(c) 2020-2024` → `© 2024`, `© 2020-2024`;
 *   `Copyright (c) Name` → `Copyright © Name`;
 *   `(c) 2002'de`, `(c) 2024te` stay, it is a list label with a year.
 *   (`(c) 2024 yılında` can not be told from a copyright notice, it is converted)
 * (r) (R) → ®, right after a letter or a digit: `Name(R)` → `Name®`
 *   (`Name (R)` stays, as it can not be told from a list label)
 * (tm) (TM) → ™, after a letter or a digit, the spaces between are removed:
 *   `Name(tm)`, `Name (tm)` → `Name™`
 *
 * inspired from https://github.com/markdown-it/markdown-it/blob/master/lib/rules_core/replacements.js
 *
 * @type {import('remark-textr').TextrPlugin}
 */
function trademarks(input: string): string {
  const REGEX = /\((?:c|tm|r)\)/i;

  if (!REGEX.test(input)) return input;

  const copyright = "\u00A9"; // © copyright
  const trademark = "\u2122"; // ™ trademark
  const registeredTrademark = "\u00AE"; // ® registered trademark

  return (
    input
      // after "copyright", with a single space between
      .replace(/(copyright) *\(c\)/gi, `$1 ${copyright}`)
      // before a year that is a word on its own, not `2002'de` or `2024te`
      .replace(/\(c\)(?= *\d+(?:[-–]\d+)?(?![\p{L}\p{N}'’\-–]))/giu, copyright)
      // single space before the year
      .replace(/© *(\d)/g, "© $1")
      // right after a letter or a digit
      .replace(/([\p{L}\p{N}])\(r\)/giu, `$1${registeredTrademark}`)
      // after a letter or a digit, the spaces between removed
      .replace(/([\p{L}\p{N}]) *\(tm\)/giu, `$1${trademark}`)
  );
}

/**
 * Textr plugin: a function that replaces below.
 *
 * inspired from https://github.com/markdown-it/markdown-it/blob/master/lib/rules_core/replacements.js
 *
 * @type {import('remark-textr').TextrPlugin}
 */
function typographic(input: string): string {
  const REGEX = /\+-|\.\.|\?\?\?\?|!!!!|,,| {2,}| [.,]/;

  if (!REGEX.test(input)) return input;

  return (
    input
      // .. ... ....... -> …, only where it ends a word: not when a letter, a
      // digit, `_`, `/` or `\` follows, so `../src`, `1..10`, `a..z` stay
      .replace(/\.{2,}(?![.\p{L}\p{N}_/\\])/gu, "…")
      // ?..... & !..... -> ?.. & !..
      .replace(/([!?])…/g, "$1..")
      // ???? & !!!!!! -> ??? & !!!
      .replace(/([!?]){4,}/g, "$1$1$1")
      // ,, ,,, ,,,,, → ,
      .replace(/,{2,}/g, ",")
      // single space
      .replace(/ +/g, " ")
      // remove the space before comma or dot, only when a space or the end
      // follows the mark, so `the file .gitignore` and `with .NET` stay
      .replace(/ ([.,])(?=\s|$)/g, "$1")
  );
}

/**
 * Textr plugin: a function that replaces math equations.
 *
 * @type {import('remark-textr').TextrPlugin}
 */
function math(input: string): string {
  const REGEX = /.+ *\+-|\([-/+÷xX]\)|\((?:<<|>>)\)/;

  if (!REGEX.test(input)) return input;

  const nnbspace = "\u202F"; // narrow non-breaking space

  /***
   *
   * plus in parenthesis (+) turns into U+002B + PLUS SIGN
   * dash in parenthesis (-) turns into U+2212 − MINUS SIGN
   * x in parenthesis (x) turns into U+00D7 × MULTIPLICATION SIGN
   * X in parenthesis (X) turns into U+00D7 × MULTIPLICATION SIGN
   * slash in parenthesis (/) turns into U+2215 ∕ DIVISION SLASH
   * U+00F7 ÷ in parenthesis (÷) turns into U+00F7 ÷ DIVISION SIGN
   * double less-than in parenthesis (<<) turns into U+226A ≪ MUCH LESS-THAN
   * double greater-than in parenthesis (>>) turns into U+226B ≫ MUCH GREATER-THAN
   *   (they are not paired as guillemets by remark-guillemets, which runs before)
   *
   */

  return (
    input
      // +- -> ±    -+ -> ∓
      .replace(/\+-/g, "±")
      .replace(/-\+/g, "∓")
      // signs in paranthesis, (x) (X) (+) (-) (/) (÷) -> × + − ∕ ÷
      .replace(/(\w+) *\(x\) *(\w+)/g, `$1${nnbspace}×${nnbspace}$2`)
      .replace(/(\w+) *\(X\) *(\w+)/g, `$1${nnbspace}×${nnbspace}$2`)
      .replace(/(\w+) *\(-\) *(\w+)/g, `$1${nnbspace}−${nnbspace}$2`)
      .replace(/(\w+) *\(÷\) *(\w+)/g, `$1${nnbspace}÷${nnbspace}$2`)
      .replace(/(\w+) *\([/]\) *(\w+)/g, `$1${nnbspace}∕${nnbspace}$2`)
      .replace(/(\w+) *\([+]\) *(\w+)/g, `$1${nnbspace}+${nnbspace}$2`)
      // a = b, only where = stands alone between words, so `!=`, `==` and `=>` stay
      .replace(/(?<=[\w)]) *= *(?=[\w(])/g, `${nnbspace}=${nnbspace}`)
      // (<<) (>>) -> ≪ ≫, whatever is around them
      .replace(/ *\(<<\) */g, `${nnbspace}≪${nnbspace}`)
      .replace(/ *\(>>\) */g, `${nnbspace}≫${nnbspace}`)
  );
}

/**
 * Textr plugin: a function that replaces <= and => with the ≤ and ≥ marks.
 *
 * @type {import('remark-textr').TextrPlugin}
 */
function orEqual(input: string): string {
  const greaterOrEqualThanPattern = /(\w) *>= *(\w)/g;
  const smallerOrEqualThanPattern = /(\w) *<= *(\w)/g;

  const nnbspace = "\u202F";

  return input
    .replace(greaterOrEqualThanPattern, `$1${nnbspace}≥${nnbspace}$2`)
    .replace(smallerOrEqualThanPattern, `$1${nnbspace}≤${nnbspace}$2`);
}

export { trademarks, typographic, math, orEqual };
