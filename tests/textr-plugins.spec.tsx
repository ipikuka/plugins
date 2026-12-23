import { describe, test, expect } from "vitest";

import { renderStatic } from "./utils/next-mdx-remote-client.js";
import { typographic } from "../src/lib/textr-plugins.js";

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
