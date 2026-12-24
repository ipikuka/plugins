import { describe, test, expect } from "vitest";

import { renderStatic } from "./utils/next-mdx-remote-client.js";
import { trademarks, typographic, math } from "../src/lib/textr-plugins.js";

const md = (source: string) => renderStatic(source, { mdxOptions: { format: "md" } });
const mdx = (source: string) => renderStatic(source, { mdxOptions: { format: "mdx" } });

describe("textr typographic, dots", () => {
  // ******************************************
  test.each([
    // [input, output]
    ["wait.. ok", "wait… ok"],
    ["test..", "test…"],
    ["wait.... ok", "wait… ok"],
    ["tamam..", "tamam…"],
    ["really?.. yes", "really?.. yes"],
    ["really?..... yes", "really?.. yes"],
    ["wow!....", "wow!.."],
  ])("an ellipsis where it ends a word, %j", (input, output) => {
    expect(typographic(input)).toBe(output);
  });

  // ******************************************
  test.each([
    "path ../src",
    "up ..\\src",
    "range 1..10",
    "from a..z",
    "a...b..c",
    "__init__..py",
    "şimdi..şey",
  ])("not inside a word, a path or a range, %j", (input) => {
    expect(typographic(input)).toBe(input);
  });
});

describe("textr typographic, the space before a comma or a dot", () => {
  // ******************************************
  test.each([
    // [input, output]
    ["a , b . c", "a, b. c"],
    ["the end .", "the end."],
    ["My    aim is single    space  ,   always      .", "My aim is single space, always."],
  ])("removed when the mark ends a word, %j", (input, output) => {
    expect(typographic(input)).toBe(output);
  });

  // ******************************************
  test.each(["the file .gitignore", "with .NET", "use ,x here", "3 .5"])(
    "kept when the mark starts a word, %j",
    (input) => {
      expect(typographic(input)).toBe(input);
    },
  );
});

describe("textr typographic, others", () => {
  // ******************************************
  test.each([
    // [input, output]
    ["what????", "what???"],
    ["wow!!!!!", "wow!!!"],
    ["a,,, b", "a, b"],
    ["a  b", "a b"],
  ])("%j", (input, output) => {
    expect(typographic(input)).toBe(output);
  });

  // ******************************************
  test("text with single spaces only is returned as it is", () => {
    const input = "a b c";

    expect(typographic(input)).toBe(input);
  });
});

describe("textr typographic, in markdown and MDX", () => {
  // ******************************************
  test.each([
    ["the file .gitignore", "<p>the file .gitignore</p>"],
    ["with .NET and ../src", "<p>with .NET and ../src</p>"],
    ["range 1..10", "<p>range 1..10</p>"],
    ["wait.. ok", "<p>wait… ok</p>"],
  ])("%j", async (input, output) => {
    expect(await md(input)).toBe(output);
    expect(await mdx(input)).toBe(output);
  });
});

describe("textr math, the equal sign", () => {
  const nnbsp = "\u202F";

  // ******************************************
  test.each([
    // [input, output], "(x)" is there to run the plugin
    ["a (x) b = c", `a${nnbsp}×${nnbsp}b${nnbsp}=${nnbsp}c`],
    ["a (x) b=c", `a${nnbsp}×${nnbsp}b${nnbsp}=${nnbsp}c`],
    ["(a)=(b) and 2 (x) 3", `(a)${nnbsp}=${nnbsp}(b) and 2${nnbsp}×${nnbsp}3`],
  ])("an equal sign between words is spaced, %j", (input, output) => {
    expect(math(input)).toBe(output);
  });

  // ******************************************
  test.each([
    ["a (x) b and x != y", `a${nnbsp}×${nnbsp}b and x != y`],
    ["a (x) b and a == b", `a${nnbsp}×${nnbsp}b and a == b`],
    ["a (x) b and x => y", `a${nnbsp}×${nnbsp}b and x => y`],
    ["x (<<) y and a != b", `x${nnbsp}≪${nnbsp}y and a != b`],
  ])("an equal sign with a symbol beside it stays, %j", (input, output) => {
    expect(math(input)).toBe(output);
  });

  // ******************************************
  test("in markdown and MDX", async () => {
    const expected = `<p>a${nnbsp}×${nnbsp}b and x != y</p>`;

    expect(await md("a (x) b and x != y")).toBe(expected);
    expect(await mdx("a (x) b and x != y")).toBe(expected);
  });
});

describe("textr trademarks", () => {
  // ******************************************
  test.each([
    // [input, output]
    // (c) before a year, spaced and attached
    ["(c) 2024 İpikuka", "© 2024 İpikuka"],
    ["(C)2024 İpikuka", "© 2024 İpikuka"],
    ["(c)   2020-2024", "© 2020-2024"],
    ["(c) 2020–2024 İpikuka", "© 2020–2024 İpikuka"],
    ["(c) 2024", "© 2024"],
    ["(c) 2024.", "© 2024."],
    ["(c) 2024, İpikuka", "© 2024, İpikuka"],
    ["(c) 2024 yılında", "© 2024 yılında"], // the limit, documented
    ["Copyright (c) 2002'de", "Copyright © 2002'de"],
    // (c) after "copyright", spaced and attached
    ["Copyright (c) İpikuka", "Copyright © İpikuka"],
    ["Copyright(c) İpikuka", "Copyright © İpikuka"],
    ["COPYRIGHT  (C) İpikuka", "COPYRIGHT © İpikuka"],
    ["Copyright (c) 2024 İpikuka", "Copyright © 2024 İpikuka"],
    ["Copyright(c)2024", "Copyright © 2024"],
    // (r) right after a word
    ["İpikuka(R)", "İpikuka®"],
    ["İpikuka(r) and more", "İpikuka® and more"],
    ["v2(R)", "v2®"],
    // (tm) after a word, spaced and attached
    ["İpikuka(tm)", "İpikuka™"],
    ["İpikuka (TM)", "İpikuka™"],
    ["İpikuka   (tm) and more", "İpikuka™ and more"],
  ])("converted, %j", (input, output) => {
    expect(trademarks(input)).toBe(output);
  });

  // ******************************************
  test.each([
    // list labels, spaced and attached
    "options (a), (b), (c)",
    "options (a),(b),(c)",
    "(c) third option",
    // (c) with a suffixed year, spaced and attached
    "(c) 2002'de başladı",
    "(c)2002'de başladı",
    "(c) 2024’te bitti",
    "(c) 2024te",
    "(c) 2020-2024'te",
    "(a) 2022'de, (b) 2023'te, (c) 2024'te",
    "cases (p), (q), (r)",
    "cases (p),(q),(r)",
    "(r) is the radius",
    // (c) without a year, (r) with a space
    "(c) İpikuka",
    "İpikuka(c)",
    "İpikuka (R)",
    // (tm) without a word before
    "(tm) alone",
  ])("left as written, %j", (input) => {
    expect(trademarks(input)).toBe(input);
  });

  // ******************************************
  test.each([
    ["(c) 2024 İpikuka(R) and İpikuka (tm)", "<p>© 2024 İpikuka® and İpikuka™</p>"],
    [
      "options (a), (b), (c) and (p), (q), (r)",
      "<p>options (a), (b), (c) and (p), (q), (r)</p>",
    ],
    ["- (a) first\n- (c) third", "<ul>\n<li>(a) first</li>\n<li>(c) third</li>\n</ul>"],
    // smartypants turns ' into ’ before textr
    ["- (b) 2023'te\n- (c) 2024'te", "<ul>\n<li>(b) 2023’te</li>\n<li>(c) 2024’te</li>\n</ul>"],
    ["(c) *2024* yılında", "<p>(c) <em>2024</em> yılında</p>"],
  ])("in markdown and MDX, %j", async (input, output) => {
    expect(await md(input)).toBe(output);
    expect(await mdx(input)).toBe(output);
  });
});
