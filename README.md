# @ipikuka/plugins

**A robust Next.js newsletter `Next.js Weekly` is sponsoring me** 💖
[![NextjsWeekly banner](https://raw.githubusercontent.com/ipikuka/next-mdx-remote-client/main/assets/next-js-weekly.png)](https://nextjsweekly.com/)

A warm thanks 🙌 to [@ErfanEbrahimnia](https://github.com/ErfanEbrahimnia), [@avitorio](https://github.com/avitorio), [@recepkyk](https://github.com/recepkyk), and [@LSeaburg](https://github.com/LSeaburg) for the [support](https://github.com/sponsors/ipikuka) 💖

---

[![npm version][badge-npm-version]][url-npm-package]
[![npm downloads][badge-npm-download]][url-npm-package]
[![publish to npm][badge-publish-to-npm]][url-publish-github-actions]
[![code-coverage][badge-codecov]][url-codecov]
[![type-coverage][badge-type-coverage]][url-github-package]
[![typescript][badge-typescript]][url-typescript]
[![license][badge-license]][url-license]

**`@ipikuka/plugins`** is a collection of [unified][unified] ([remark][remark], [rehype][rehype] and [recma][recma]) plugins for markdown / MDX that I used in my many projects.

**[unified][unified]** is a project that transforms content with abstract syntax trees (ASTs) using the new parser **[micromark][micromark]**. **[remark][remark]** adds support for markdown to unified. **[mdast][mdast]** is the Markdown Abstract Syntax Tree (AST) which is a specification for representing markdown in a syntax tree. **[rehype][rehype]** is a tool that transforms HTML with plugins. **[hast][hast]** stands for HTML Abstract Syntax Tree (HAST) that rehype uses. **[recma][recma]** adds support for producing a javascript code by transforming **[esast][esast]** which stands for Ecma Script Abstract Syntax Tree (AST) that is used in production of compiled source for **[MDX][MDX]**.

**`@ipikuka/plugins`** provides **`remarkPlugins`**, **`rehypePlugins`**, **`recmaPlugins`** for [**`@mdx-js/mdx`**][@mdx-js/mdx] and related projects like [**`next-mdx-remote`**][next-mdx-remote] and [**`next-mdx-remote-client`**][next-mdx-remote-client].

With **`@ipikuka/plugins`**, markdown/MDX content supports:
+ **bold texts**, **italic texts**, **strikethrough texts**, **links**, **autolinks**,
+ **marked texts** in colors, **inserted texts**, **subscripts**, **superscripts**,
+ **smart quotes and dashes**, **guillemets**, **symbols** such as ©, ™, ≤, × and ±,
+ **emojis** such as `:rocket:`, **emoticons** such as `:)`,
+ **abbreviations**,
+ **centered paragraphs**, **aligned paragraphs**, **paragraphs with a class**,
+ **headings**, **custom heading IDs**, **autolink for headings**,
+ **table of contents (TOC)**,
+ **lists**, **task lists**, **blockquotes**, **horizontal rules**, **tables**, **definition lists**,
+ **footnotes**, **inline footnotes**,
+ **containers**, **admonitions**, **callouts**, **details**,
+ **highlighted and numbered code fences**, **diff code fences**, **code titles**,
+ **enhanced markdown image syntax**, **figures with captions**, **videos and audio**, **image sizes and attributes**,
+ **values in links, images and inline code**, in MDX,
+ **removed dangerous expressions** such as `{process.env.KEY}`, in MDX.

To see what you can write in markdown and MDX, and what you get on the page for each syntax, see [What you can write](#what-you-can-write).

## When should I use this?

If you don't want to install and configure any specific remark, rehype and recma plugin; **`@ipikuka/plugins`** provides you a plugin list that is opinionated and well tested. It also helps creating **table of contents (TOC)** for markdown/mdx content out of the box via **`rehype-flexible-toc`**. See [What you can write](#what-you-can-write) for the syntax that the plugins add.

The **remark plugins** that exposed by **`@ipikuka/plugins`**:\
_(exactly in specific order below)_
- @richardtowers/remark-abbr
- remark-abbr-text (internal, gives the text of an abbreviation to the plugins after, like smartypants)
- remark-mdx-tolerant (only for MDX)
- remark-mdx-remove-expressions (only for MDX, onlyDangerousExpressions)
- remark-smartypants
- remark-flexible-markers
- remark-ins
- remark-gfm
- remark-guillemets (`<<` `>>` to `«` `»`, see [Guillemets](#guillemets))
- remark-textr (with custom textr-plugins)
- remark-definition-list
- remark-flexible-paragraphs
- remark-supersub
- remark-gemoji
- remark-emoji
- remark-flexible-containers
- remark-flexible-code-titles
- remark-custom-header-id
- remark-inline-footnote

The **rehype plugins** that exposed by **`@ipikuka/plugins`**:\
_(exactly in specific order below)_
- rehype-code-meta
- rehype-raw (in MDX, only if there is an HTML node)
- rehype-flexible-slug
- rehype-flexible-toc
- rehype-autolink-headings
- rehype-prism-plus
- rehype-pre-language
- rehype-image-toolkit

In MDX, `rehype-raw` runs only if there is an HTML node, which happens only if you add a remark plugin that produces `html` nodes; otherwise the syntax tree stays as it is.

The **recma plugins** (only for MDX content) that exposed by **`@ipikuka/plugins`**:\
_(exactly in specific order below)_
- recma-mdx-escape-missing-components
- recma-mdx-interpolate

In MDX, `props` are the props of the document, as in `@mdx-js/mdx`: `<Content color="red" />` is `{props.color}` in the document. So, a `props` key in the `scope` is not reachable, give it another name.

## Installation

This package is suitable for ESM only. In Node.js (version 16+), install with npm:

```bash
npm install @ipikuka/plugins
```

or

```bash
yarn add @ipikuka/plugins
```

## Usage

Let's create a wrapper for `serialize` function of **`next-mdx-remote-client`** and use **`@ipikuka/plugins`** inside. 

```typescript
// serialize.ts

import { serialize as serialize_ } from "next-mdx-remote-client/serialize";
import type { SerializeResult, SerializeProps } from "next-mdx-remote-client/serialize";
import { plugins, type TocItem } from "@ipikuka/plugins";

export async function serialize<
  TFrontmatter extends Record<string, unknown> = Record<string, unknown>,
  TScope extends Record<string, unknown> = Record<string, unknown>,
>({
  source,
  options,
}: SerializeProps<TScope>): Promise<SerializeResult<TFrontmatter, TScope & { toc?: TocItem[] }>> {
  const { mdxOptions, ...rest } = options || {};

  const format_ = mdxOptions?.format;
  const format = format_ === "md" || format_ === "mdx" ? format_ : "mdx";

  return await serialize_<TFrontmatter, TScope>({
    source,
    options: {
      mdxOptions: {
        ...mdxOptions,
        ...plugins({ format }),
      },
      vfileDataIntoScope: "toc",
      ...rest,
    },
  });
};
```

Let's create another wrapper for `serialize` function of **`next-mdx-remote`** and use **`@ipikuka/plugins`** inside. 

```typescript
// serialize.ts

import { serialize as serialize_, type SerializeOptions } from "next-mdx-remote/serialize";
import { plugins } from "@ipikuka/plugins";
import { type Compatible } from "vfile";

export async function serialize<
  TFrontmatter extends Record<string, unknown> = Record<string, unknown>,
  TScope extends Record<string, unknown> = Record<string, unknown>,
>(
  source: Compatible,
  { mdxOptions, parseFrontmatter, scope }: SerializeOptions = {},
): Promise<MDXRemoteSerializeResult<TScope, TFrontmatter>> {
  const { format: format_, ...rest } = mdxOptions || {};
  const format = format_ === "md" || format_ === "mdx" ? format_ : "mdx";

  return await serialize_<TScope, TFrontmatter>(source, {
    parseFrontmatter,
    scope,
    mdxOptions: {
      format,
      ...rest,
      ...plugins({ format }),
    },
  });
};
```
You can use the `serialize` wrappers in `pages` router of `nextjs` applications. 

> [!NOTE]
> I will try to provide a complete example `nextjs` applications later.

## Options

```typescript
type Options = {
  format?: "md" | "mdx" | null | undefined;
};
```

### format

It is **`"md" | "mdx" | null | undefined`** option to adjust remark and rehype plugins and whether or not to employ recma plugins.

It is **optional**, and default is `mdx`. Both `null` and `undefined` are treated as `mdx`.

### Handlers

There is no option for it. Besides the plugin lists, `plugins()` returns `remarkRehypeOptions` with the `handlers` that some plugins need, so that:

- a definition list becomes `<dl>`, `<dt>` and `<dd>`, not `<div>`, with the handlers of **`remark-definition-list`**;
- the definition of an abbreviation, `*[HTML]: Hyper Text Markup Language`, is not rendered as text, for **`@richardtowers/remark-abbr`**;
- in markdown only, an HTML that looks like a component, like `<Bar />`, is removed instead of becoming an unknown `<bar>` element.

They were in [`@ipikuka/handlers`](https://www.npmjs.com/package/@ipikuka/handlers) before, so you don't need it anymore. With `...plugins()` you get them as they are. If you pass your own `remarkRehypeOptions`, merge the handlers, otherwise yours replaces them:

```typescript
const { remarkRehypeOptions, ...rest } = plugins({ format: "md" });

const compiledSource = await compile(source, {
  ...rest,
  remarkRehypeOptions: {
    ...yourRemarkRehypeOptions,
    handlers: { ...remarkRehypeOptions.handlers, ...yourRemarkRehypeOptions.handlers },
  },
});
```

### Table of contents

There is no option for it. **`rehype-flexible-toc`** puts the table of contents into `vfile.data.toc`, with the IDs that **`rehype-flexible-slug`** gives the headings.

- `next-mdx-remote-client` takes it into the `scope` automatically, with the option `vfileDataIntoScope: "toc"`.
- `next-mdx-remote` can't get it, since it doesn't give the `vfile.data` out, so the table of contents is supported only with `next-mdx-remote-client`.
- `@mdx-js/mdx` gives the compiled file, so you get it from `file.data.toc`.

The type of an item is exported as `TocItem`.

If the document has footnotes, the "Footnotes" heading that `remark-rehype` creates is in the table of contents too, as the last item, with the ID `footnote-label`.

In MDX, a heading may have an expression, like `## Hi {name}`. The ID and the table of contents don't have its value, since it is known only when the page is rendered. They have the expression as it is written, the same as in markdown:

| Heading | ID | In the table of contents |
| --- | --- | --- |
| `## Hi {name}` | `hi-name` | `Hi {name}` |
| `## {frontmatter.title}` | `frontmattertitle` | `{frontmatter.title}` |

If you need the values, wrap **`rehypeFlexibleSlug`** and **`rehypeFlexibleToc`** with [`unified-mdx-expression-values`](https://www.npmjs.com/package/unified-mdx-expression-values):

```javascript
import { plugins, rehypeFlexibleSlug, rehypeFlexibleToc } from "@ipikuka/plugins";
import { withExpressionValues } from "unified-mdx-expression-values";

const needsValues = [rehypeFlexibleSlug, rehypeFlexibleToc];

const withValues = (list, getContext) =>
  list.map((entry) => {
    const [plugin, ...options] = Array.isArray(entry) ? entry : [entry];

    return needsValues.includes(plugin)
      ? [withExpressionValues(plugin, getContext), ...options]
      : entry;
  });

const mdxOptions = plugins({ format: "mdx" });

mdxOptions.rehypePlugins = withValues(mdxOptions.rehypePlugins, getContext);
```

`getContext` returns the values, like `() => ({ frontmatter, name })`. With `next-mdx-remote-client` version 3.1.0+, give its `getSourceContext`. Or use [`@ipikuka/mdx`](https://www.npmjs.com/package/@ipikuka/mdx) version 2+, which does it for you.

### Examples:

#### Example with `@mdx-js/mdx`

```typescript
import { compile } from "@mdx-js/mdx";
import { plugins, type TocItem } from "@ipikuka/plugins";

// ...
const compiledSource = await compile(source, {
  ...plugins({ format: "md" }),
})

const toc = compiledSource.data.toc as TocItem[]; // now it has table of contents

// ...
```

#### Example with `next-mdx-remote-client`

```typescript
import { serialize } from "next-mdx-remote-client/serialize";
import { plugins } from "@ipikuka/plugins";

// ...
const mdxSource = await serialize<TFrontmatter, TScope>({
  source,
  options: {
    mdxOptions: {
      ...plugins({ format: "md" }),
    },
    parseFrontmatter: true,
    scope: {},
    vfileDataIntoScope: "toc", // it will ensure the scope has `toc`
  },
});

console.log(mdxSource.scope.toc); // now it has table of contents

// ...
```

#### Example with `next-mdx-remote`

```typescript
import { serialize } from "next-mdx-remote/serialize";
import { plugins } from "@ipikuka/plugins";

// ...
const mdxSource = await serialize<TScope, TFrontmatter>(
  source,
  {
    mdxOptions: {
      ...plugins({ format: "md" }),
    },
    parseFrontmatter: true,
  },
);

// there is no table of contents in the scope, use `next-mdx-remote-client` for it

// ...
```

## What you can write

Below is the full list, from the simplest markdown syntax to what the plugins add, with the opinionated settings of this package. It works the same way in markdown and MDX, unless a row says otherwise. The outputs are shortened; for example, a `<mark>` has class names too.

### Basic text

The standard markdown, with [`remark-gfm`](https://www.npmjs.com/package/remark-gfm) for the strikethrough and the bare links.

| You write | You get |
| --- | --- |
| `**bold**`<br>`__bold__` | `<strong>bold</strong>` |
| `*italic*`<br>`_italic_` | `<em>italic</em>` |
| `***both***` | `<em><strong>both</strong></em>` |
| `~~deleted~~` | `<del>deleted</del>`; a single tilde is a [subscript](#marked-inserted-subscript-and-superscript) |
| `` `code` `` | `<code>code</code>`, nothing is changed in it, except `{{name}}` in MDX, see [Expressions](#expressions-in-mdx) |
| `[text](https://example.com "title")` | `<a href="https://example.com" title="title">text</a>` |
| `[text][ref]`<br><br>`[ref]: https://example.com` | the same link, the URL is written in another place |
| `https://example.com`<br>`www.example.com`<br>`me@example.com` | a link; `<https://example.com>` is only for markdown, it is an error in MDX |
| two spaces or `\` at the end of a line | a line break, `<br/>`; `<br>` works too, also in MDX |
| `\*text\*` | `*text*`, not italic |

### Marked, inserted, subscript and superscript

| You write | You get | Plugin |
| --- | --- | --- |
| `==marked==` | `<mark>marked</mark>` | [remark-flexible-markers](https://www.npmjs.com/package/remark-flexible-markers) |
| `=r=marked==` | a `<mark>` with the class `flexible-marker-red`; any letter from `a` to `z` is a [color](#marker-colors) | [remark-flexible-markers](https://www.npmjs.com/package/remark-flexible-markers) |
| `++inserted++` | `<ins>inserted</ins>` | [remark-ins](https://www.npmjs.com/package/remark-ins) |
| `H~2~O` | H<sub>2</sub>O | [remark-supersub](https://www.npmjs.com/package/remark-supersub) |
| `21^st^` | 21<sup>st</sup> | [remark-supersub](https://www.npmjs.com/package/remark-supersub) |

**They can contain other syntax, and can be in other syntax:**

| You write | You get |
| --- | --- |
| `==**bold** and [link](url)==` | a `<mark>` that has a `<strong>` and an `<a>` in it |
| `**==marked==**`<br>`[==marked==](url)`<br>`## ==marked==` | a `<mark>` in a `<strong>`<br>a `<mark>` in a link<br>a `<mark>` in a heading |
| `==++inserted++ H~2~O :rocket:==` | a `<mark>` that has an `<ins>`, a `<sub>` and an emoji in it |
| `==Hi {props.name}==` | a `<mark>` that has the value in it, in MDX |

- **Marked** and **inserted** text can contain everything that is inline: bold, italic, strikethrough, code, links, images, line breaks, abbreviations, emojis, footnotes, `<kbd>` like elements, expressions in MDX, and each other. They can be in bold, italic, strikethrough, links, headings, lists, table cells, definition lists, footnotes, guillemets, containers and flexible paragraphs.
- **Subscript** and **superscript** can be in all of them too, but they can contain only plain text and emojis. So, write `**x^2^**`, not `x^**2**^`.
- There can't be a space next to the inner side of the marks: `== text ==` and `++ text ++` are left as written.
- A mark can't be in another mark directly: write `=r=a== =b=b==`, not `=r=a =b=b== ==`.
- They stay in the same paragraph; an empty line ends them.

**When you need the characters themselves:** two `==` or two `++` in the same paragraph make a pair, like in `if a==b and c==d` or in `C++, x++`. Write them in inline code, or put two backslashes before one of them, like `a\\==b and c==d`. Two `~` or two `^` make a pair as well, like in `x^2 y^2`; write `x^2^ y^2^`, or use inline code.

#### Marker colors

`a` amber, `b` blue, `c` cyan, `d` brown, `e` espresso, `f` fuchsia, `g` green, `h` hotpink, `i` indigo, `j` jade, `k` kiwi, `l` lime, `m` magenta, `n` navyblue, `o` orange, `p` purple, `q` pink, `r` red, `s` silver, `t` teal, `u` umber, `v` violet, `w` white, `x` gray, `y` yellow, `z` black.

They are class names like `flexible-marker-red`, the styles are yours.

### Typography, symbols and emojis

They are for the text only, a code is never changed.

| You write | You get | Plugin |
| --- | --- | --- |
| `"quoted"`<br>`'quoted'`<br>`it's` | “quoted”<br>‘quoted’<br>it’s | [remark-smartypants](https://www.npmjs.com/package/remark-smartypants) |
| `a -- b`<br>`a --- b` | a – b<br>a — b | [remark-smartypants](https://www.npmjs.com/package/remark-smartypants) |
| `wait...`<br>`wait..` | wait… | [remark-smartypants](https://www.npmjs.com/package/remark-smartypants), [remark-textr](https://www.npmjs.com/package/remark-textr) |
| `<<quote>>` | « quote », it can contain other syntax like `<<**bold**>>` | [remark-guillemets](https://www.npmjs.com/package/remark-guillemets), see [Guillemets](#guillemets) |
| `(c) 2024`<br>`Name(r)`<br>`Name(tm)` | © 2024<br>Name®<br>Name™ | [remark-textr](https://www.npmjs.com/package/remark-textr), see [Symbols](#symbols) |
| `a <= b`<br>`a >= b` | a ≤ b<br>a ≥ b | [remark-textr](https://www.npmjs.com/package/remark-textr) |
| `a (<<) b`<br>`a (>>) b` | a ≪ b<br>a ≫ b | [remark-textr](https://www.npmjs.com/package/remark-textr) |
| `2 (x) 3`<br>`6 (/) 2`<br>`6 (÷) 2` | 2 × 3<br>6 ∕ 2<br>6 ÷ 2 | [remark-textr](https://www.npmjs.com/package/remark-textr) |
| `5 (-) 2`<br>`5 (+) 2` | 5 − 2, with the real minus sign<br>5 + 2 | [remark-textr](https://www.npmjs.com/package/remark-textr) |
| `5 +- 1` | 5 ± 1 | [remark-textr](https://www.npmjs.com/package/remark-textr) |
| `what????`<br>`no!!!!!`<br>`a,, b`<br>`a , b` | what???<br>no!!!<br>a, b<br>a, b | [remark-textr](https://www.npmjs.com/package/remark-textr) |
| `:rocket:`<br>`:+1:`<br>`:tr:` | 🚀<br>👍<br>🇹🇷; an unknown one is left as written | [remark-gemoji](https://www.npmjs.com/package/remark-gemoji), [remark-emoji](https://www.npmjs.com/package/remark-emoji) |
| `:)`, `:D`, `;)`, `:(`, `<3` | 😃, 😄, 😉, 😦, ❤️ | [remark-emoji](https://www.npmjs.com/package/remark-emoji) |
| `HTML`<br><br>`*[HTML]: Hyper Text Markup Language` | `<abbr title="Hyper Text Markup Language">HTML</abbr>` for each "HTML" | [remark-abbr](https://www.npmjs.com/package/@richardtowers/remark-abbr) |

The definition of an abbreviation, `*[HTML]: …`, is written on its own line, anywhere in the document, and is not shown.

### Paragraphs

| &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;You&nbsp;write&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; | You get | Plugin |
| --- | --- | --- |
| `text` | `<p>text</p>` | |
| `~> text` | `<p class="flexible-paragraph">text</p>` | [remark-flexible-paragraphs](https://www.npmjs.com/package/remark-flexible-paragraphs) |
| `=> text` | the same paragraph, wrapped in a `<div class="flexible-paragraph-wrapper">` | [remark-flexible-paragraphs](https://www.npmjs.com/package/remark-flexible-paragraphs) |
| `~\|> text` | a centered paragraph | [remark-flexible-paragraphs](https://www.npmjs.com/package/remark-flexible-paragraphs) |
| `~:\|> text` | a paragraph that is aligned to the left | [remark-flexible-paragraphs](https://www.npmjs.com/package/remark-flexible-paragraphs) |
| `~\|:> text` | a paragraph that is aligned to the right | [remark-flexible-paragraphs](https://www.npmjs.com/package/remark-flexible-paragraphs) |
| `~::> text` | a justified paragraph | [remark-flexible-paragraphs](https://www.npmjs.com/package/remark-flexible-paragraphs) |
| `~w> text` | a paragraph with the class `flexiparaph-warning`; any letter or digit gives a class, the styles are yours | [remark-flexible-paragraphs](https://www.npmjs.com/package/remark-flexible-paragraphs) |
| `x \\=> y`<br>`x \\~> y` | the text `x => y`<br>the text `x ~> y` | [remark-flexible-paragraphs](https://www.npmjs.com/package/remark-flexible-paragraphs) |

### Headings

| You write | You get | Plugin |
| --- | --- | --- |
| `# Title` | `<h1 id="title">Title</h1>` | [rehype-flexible-slug](https://www.npmjs.com/package/rehype-flexible-slug) |
| `## Title` | `<h2 id="title">Title</h2>` | [rehype-flexible-slug](https://www.npmjs.com/package/rehype-flexible-slug) |
| `### Title` | `<h3 id="title">Title</h3>` | [rehype-flexible-slug](https://www.npmjs.com/package/rehype-flexible-slug) |
| `#### Title` | `<h4 id="title">Title</h4>` | [rehype-flexible-slug](https://www.npmjs.com/package/rehype-flexible-slug) |
| `##### Title` | `<h5 id="title">Title</h5>` | [rehype-flexible-slug](https://www.npmjs.com/package/rehype-flexible-slug) |
| `###### Title` | `<h6 id="title">Title</h6>` | [rehype-flexible-slug](https://www.npmjs.com/package/rehype-flexible-slug) |
| `## Title`<br><br>`## Title` | `<h2 id="title">Title</h2>`<br><br>`<h2 id="title-1">Title</h2>` | [rehype-flexible-slug](https://www.npmjs.com/package/rehype-flexible-slug) |
| `## Title {#my-id}` | the ID that you choose, without spaces in MDX | [remark-custom-header-id](https://www.npmjs.com/package/remark-custom-header-id) |
| `## Title \|\|my-id\|\|` | the same, in another way | [remark-custom-header-id](https://www.npmjs.com/package/remark-custom-header-id) |

Each heading has a link to itself as well, with [rehype-autolink-headings](https://www.npmjs.com/package/rehype-autolink-headings).

A heading can contain everything that is inline, like `## The **bold** ==title==`; the ID and the table of contents have its text.

### Lists, blockquotes, tables and footnotes

| You write | You get | Plugin |
| --- | --- | --- |
| `- item`, `* item` or `+ item` | an unordered list | |
| `1. item` | an ordered list; `3. item` starts it from 3 | |
| `- [x] done`<br>`- [ ] to do` | a task list, with checkboxes | [remark-gfm](https://www.npmjs.com/package/remark-gfm) |
| `> text` | a blockquote | |
| `---` on its own line | `<hr/>` | |
| `\| Name \| Price \|`<br>`\| :--- \| ----: \|`<br>`\| Tea  \|     5 \|` | a table, whose columns are aligned to the left and to the right; `:---:` is for the center | [remark-gfm](https://www.npmjs.com/package/remark-gfm) |
| `Apple`<br>`: A fruit.` | a definition list, `<dl>` with `<dt>Apple</dt>` and `<dd>A fruit.</dd>` | [remark-definition-list](https://www.npmjs.com/package/remark-definition-list) |
| `Fact[^1]`<br><br>`[^1]: The note.` | a footnote; the notes are listed at the end, with links back | [remark-gfm](https://www.npmjs.com/package/remark-gfm) |
| `Fact^[The note.]` | a footnote, written in place (inline footnote) | [remark-inline-footnote](https://www.npmjs.com/package/remark-inline-footnote) |

- A list item, a blockquote and a definition can contain other blocks, when they are indented (or start with `>` in a blockquote): lists, codes, containers and more.
- A table cell, a term and a footnote written in place can contain everything that is inline. To write a `|` in a table cell, escape it, `\|`; for a new line, write `<br>`.
- A term can have more than one definition, and a definition can belong to more than one term.

### Containers

With [remark-flexible-containers](https://www.npmjs.com/package/remark-flexible-containers). A container starts with `:::`, a type and an optional title, and ends with `:::`.

```markdown
::: warning Be careful
The text with **bold**.
:::
```

gives

```html
<admonition class="remark-container warning" data-type="warning" data-title="Be Careful">
  <p>The text with <strong>bold</strong>.</p>
</admonition>
```

It is an `<admonition>` element, so provide a component for it, which gets `data-type` and `data-title`, for example `components: { admonition: MyAdmonition }`.

| &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;You&nbsp;write&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; | You get |
| --- | --- |
| `::: warning Be careful` | `data-type="warning"`, `data-title="Be Careful"`; the first letters of the title are made uppercase |
| `::: warning` | `data-title="Warning"`, the type is the title |
| `:::` | an `<admonition>` without a type and a title |
| `::: details More` | `<details>` with `<summary>More</summary>`, not an `<admonition>` |
| `::: details {@open} More` | the same, opened at first |
| `::: info {section#my-id.my-class} Title` | `<section id="my-id">` with `my-class`, instead of the `<admonition>`; the tag name, ID, class and `@attribute` are all optional |
| `::: info Title {span.my-class}` | the title is added as an element too, a `<span>` with `my-class` |

- The type can be any word, like `tip`, `info` or `my-type`; it is a class name too.
- **In MDX**, escape the curly braces, since they are for the expressions: `::: details \{@open\} More`. This works in markdown too.
- The container can contain everything: paragraphs, lists, tables, codes, headings and other containers.
- For a container in another one, use more colons outside, and leave empty lines around the inner one:

  ```markdown
  :::: info Outer

  ::: tip Inner
  text
  :::

  ::::
  ```

- The title is plain text; no bold, link or expression.
- There must be an empty line before and after the container, and also before the closing `:::` if a list, a blockquote or a table is just above it.

### Code

| You write | You get | Plugin |
| --- | --- | --- |
| ```` ```js ```` | a code block with colors, for the language; `<pre>` has `data-language="js"` | [rehype-prism-plus](https://www.npmjs.com/package/rehype-prism-plus), [rehype-pre-language](https://www.npmjs.com/package/rehype-pre-language) |
| ```` ```js:file.js ```` | the title `file.js` above the code, without a space in it | [remark-flexible-code-titles](https://www.npmjs.com/package/remark-flexible-code-titles) |
| ```` ```:title ```` | a title without a language | [remark-flexible-code-titles](https://www.npmjs.com/package/remark-flexible-code-titles) |
| ```` ```js {1,3-4} ```` | the lines 1, 3 and 4 have the class `highlight-line` | [rehype-prism-plus](https://www.npmjs.com/package/rehype-prism-plus) |
| ```` ```js showLineNumbers ```` | the lines have the class `line-number` and their number in `line`; `showLineNumbers=5` starts from 5 | [rehype-prism-plus](https://www.npmjs.com/package/rehype-prism-plus) |
| ```` ```js:file.js {1} showLineNumbers ```` | all together | |
| ```` ```diff ```` | the lines that start with `+` and `-` have the class `inserted` and `deleted` | [rehype-prism-plus](https://www.npmjs.com/package/rehype-prism-plus) |
| ```` ```diff-js ```` | the same, with the colors of the language | [rehype-prism-plus](https://www.npmjs.com/package/rehype-prism-plus) |

- Each code block is in a `<div class="remark-code-container">`, and each line is a `<span class="code-line">`.
- An unknown language is not an error, there are just no colors.
- The colors need a [Prism](https://prismjs.com/) style, which is yours.
- A code block that is made with four spaces works only in markdown, since MDX doesn't have it.

### Images, videos and audio

With [rehype-image-toolkit](https://www.npmjs.com/package/rehype-image-toolkit). The **file extension**, the **first character of the alt**, the **brackets around the URL** and the **part after `>` in the title** make the difference.

| You write | You get |
| --- | --- |
| `![alt](image.png "title")` | `<img src="image.png" alt="alt" title="title"/>` |
| `![](video.mp4)` | a `<video>`, out of the paragraph; for `mp4`, `webm`, `ogv`, `mov`, `mkv` and `avi` |
| `![](audio.mp3)` | an `<audio>`, out of the paragraph; for `mp3`, `wav`, `ogg`, `m4a`, `aac` and `flac` |
| `![~](video.mp4)` | the `<video>` or `<audio>` stays in the paragraph |
| `![^Caption](image.png)` | a `<figure>` with the image and `<figcaption>Caption</figcaption>` |
| `![^^alt](image.png)` | a `<figure>` without a caption |
| `![&alt](image.png)` | the image is taken out of the paragraph, without a `<figure>` |
| `![alt]([image.png])`<br>`![alt]((image.png))` | the image is a link to itself, which opens in a new tab |
| `![^Caption]([image.png])` | the whole `<figure>` is the link |
| `![^Caption]((image.png))` | only the image in the `<figure>` is the link |
| `[![alt](image.png)](url)` | the image is a link to another place; `![^Caption](…)` works in it too |
| `![alt](image.png "title > 640x480")` | the width and the height; `640x` or `x480` for only one, `50%x10rem` goes to the style |
| `![alt](image.png "> .my-class #my-id loading=lazy")` | the class, the ID and the attributes, without a title |
| `![](video.mp4 "> controls autoplay loop muted")` | the attributes of the video |
| `![alt](image.png "> style=color:red;width:50%")` | the style, without spaces in it |

- They can be combined: `![^Caption]([image.png] "title > 640x480 .my-class")`. They work with the references too, like `![alt][ref]`.
- The caption is plain text. A bold in it loses its style, and `==marked==` is left as written.
- `<video>` and `<audio>` have no `controls` unless you write it.
- They work for the elements `<img>`, `<video>` and `<audio>` as well: `<img src="[image.png]" alt="^Caption" />`.

### Expressions, in MDX

Only for MDX; in markdown, they are left as written. The values come from the props, the `scope` or the frontmatter, according to your integration.

| You write | You get | Plugin |
| --- | --- | --- |
| `Hi {name}, {1 + 1}` | the values | |
| `{/* comment */}` | nothing | |
| `**{name}**`<br>`==Hi {name}==`<br>`<<{name}>>`<br>`[{name}](url)` | the value, in other syntax; not in `~{name}~` and `^{name}^` | |
| `[text](/users/{id} "{title}")` | the values in the URL and in the title | [recma-mdx-interpolate](https://www.npmjs.com/package/recma-mdx-interpolate) |
| `![{data.alt}](/images/{file} "{title}")` | the values in the alt, in the URL and in the title | [recma-mdx-interpolate](https://www.npmjs.com/package/recma-mdx-interpolate), [remark-mdx-tolerant](https://www.npmjs.com/package/remark-mdx-tolerant) |
| `![^{data.alt}](image.png)` | the value in the alt and in the caption | [recma-mdx-interpolate](https://www.npmjs.com/package/recma-mdx-interpolate) |
| `` `npm i pkg@{{version}}` `` | the value in the inline code, with double curly braces | [recma-mdx-interpolate](https://www.npmjs.com/package/recma-mdx-interpolate) |
| `{{version}}` in a code block | the value, if the colors don't split it, so it works in a string or a comment | [recma-mdx-interpolate](https://www.npmjs.com/package/recma-mdx-interpolate) |
| `{process.env.KEY}` | nothing, since it is a dangerous expression | [remark-mdx-remove-expressions](https://www.npmjs.com/package/remark-mdx-remove-expressions) |

### HTML and components

| You write | In markdown | In MDX |
| --- | --- | --- |
| `<kbd>Ctrl</kbd>`<br>`==<kbd>Ctrl</kbd>==` | works | works |
| `<span style="color:red">` | works | an error, write `style={{ color: "red" }}` |
| `<div>` with markdown in it, between empty lines | works | works |
| `<MyComponent />` | removed | your component; nothing, if you don't provide it |
| `<Tabs.Item />` | left as written | your component; nothing, if you don't provide `Tabs` |
| `<!-- comment -->` | not shown | an error, write `{/* comment */}` |
| `<br>` and `<hr>` | works | works, see [`<` in MDX](#-in-mdx) |

### What is not included

Math like `$x$`, and the GitHub alerts like `> [!NOTE]`, which stay as they are; use a [container](#containers) instead of an alert.

### Done for you

- Every heading gets an ID and a link to itself, with [rehype-flexible-slug](https://www.npmjs.com/package/rehype-flexible-slug) and [rehype-autolink-headings](https://www.npmjs.com/package/rehype-autolink-headings).
- The table of contents is put into `vfile.data.toc`, see [Table of contents](#table-of-contents).
- In markdown, HTML elements like `<span>` work, with [rehype-raw](https://www.npmjs.com/package/rehype-raw); an HTML that looks like a component, like `<Bar />`, is removed, see [Handlers](#handlers).
- In MDX, `<<`, `<=`, an unclosed `<br>` and a heading ID `{#my-id}` don't crash, see [`<` in MDX](#-in-mdx); and the dangerous expressions like `{process.env}` are removed, with [remark-mdx-remove-expressions](https://www.npmjs.com/package/remark-mdx-remove-expressions). In the URL and the title of a link or an image, in the alt of an image, and in a code, they are kept as text. If a dangerous expression is the only content of a heading, a paragraph, a link or a component, that element is removed too, so that no empty element is left; only a table cell is kept, as empty.

### `<` in MDX

The MDX parser treats every `<` as the start of JSX, so it normally crashes on `<<`, `<=`, `<-`, `<3` and on unclosed `<br>` and `<hr>`.

For `format: "mdx"`, the plugins include [`remark-mdx-tolerant`](https://www.npmjs.com/package/remark-mdx-tolerant) that parses those sequences as text, and the unclosed, lowercase `<br>` and `<hr>` as void elements, the same as `<br />` and `<hr />`. It parses the heading ID `{#my-id}` as text too, which MDX takes as an expression and crashes on. Code blocks, inline code, other expressions, ESM, blockquote markers and real JSX are left as they are. The typography (`« »`, `≤`, `≥`) is applied to text nodes only, as for markdown.

Left to MDX as usual:

- self-closing `<br />` and `<hr />`, which MDX already handles;
- any uppercase name, since in MDX `<Br />` or `<HR />` is a component reference; so an unclosed `<BR>` is still an error, write `<br>` or `<br />` instead;
- an unclosed tag that could be real JSX, like `a <b`, which is still an error;
- a line that has only JSX tags on it, like `<Comp /> <br>`, where `<br>` is still an open tag; write `<br />` there, or put `<br>` on its own line;
- `{#my-id}` at the start of a line, or with a space in it, which is still an error.

### Guillemets

`<<` and `>>` become the guillemets `«` and `»` with [`remark-guillemets`](https://www.npmjs.com/package/remark-guillemets), with a narrow no-break space (U+202F) inside, the same way for markdown and MDX:

- only **pairs** are converted, in the same paragraph, heading or table cell: `<<russian>>` gives `« russian »`, while `m << M` or `echo a >> log.txt` are left as written;
- `(<<)` and `(>>)` are the **math form**, never paired as quotes: they become the math signs `≪` (much less-than) and `≫` (much greater-than), so `a (<<) b (>>) c` gives `a ≪ b ≫ c`, like `(x)` gives `×`;
- `a << b and c >> d` is one pair, since there is no way to know it is math: write `a (<<) b and c (>>) d` for the math signs;
- code and inline code are never touched, so use inline code to show `<<` or `(<<)` as written, e.g. `` `x << 3` ``.

### Symbols

`(c)`, `(r)` and `(tm)` become `©`, `®` and `™` only where they can not be a list label like `(a), (b), (c)`:

- `(c)` after "copyright", or before a year that is a word on its own (a space, a punctuation mark or the end follows it): `(c) 2024` or `(c)2024` gives `© 2024`, `Copyright (c) Name` gives `Copyright © Name`, while a list label with a suffixed year like `(c) 2002'de` is left as written;
- `(r)` right after a word: `Name(R)` gives `Name®`, while `Name (R)` is left as written;
- `(tm)` after a word, with or without a space: `Name(tm)` and `Name (tm)` give `Name™`.

Otherwise, write the symbol itself.

A list label followed by a year as a word on its own, like `(c) 2024 yılında`, can not be told from a copyright notice, so it becomes `© 2024 yılında`. To keep it, put a suffix on the year (`(c) 2024'te`) or emphasize the year (`(c) *2024* yılında`).

## Syntax tree

The plugins modifies the `mdast` (Markdown abstract syntax tree), the `hast` (HTML abstract syntax tree) and the `esast` (EcmaScript abstract syntax tree).

## Exported plugins

The package exports two plugins of the lists, with their option types, to find their entries in the lists and wrap them, such as for the source instance composition of `next-mdx-remote-client`:

```typescript
import {
  plugins,
  rehypeFlexibleSlug,
  rehypeFlexibleToc,
  type FlexibleSlugOptions,
} from "@ipikuka/plugins";

const pluginOf = (entry) => (Array.isArray(entry) ? entry[0] : entry);

const { rehypePlugins } = plugins({ format: "mdx" });
const slugEntry = rehypePlugins?.find((entry) => pluginOf(entry) === rehypeFlexibleSlug);
```

They are the same functions that are in the lists, so the comparison with `===` always works. Only the plugins that need to be found are exported, not all of them.

If you wrap the entry of `rehypeFlexibleToc`, keep its options: its `callback` keeps the icon of the heading link out of the `content` of the TOC items, wherever the plugin runs in the list.

Keep the options of `rehypeFlexibleSlug` as well: both entries have `keepExpressionsAsText`, for the [expressions in the headings](#table-of-contents) in MDX.

## Types

This package is fully typed with [TypeScript][typescript].

The package exports the types `Options`, `TocItem`, `FlexibleSlugOptions` and `FlexibleTocOptions`.

## Compatibility

The plugins that are provided by this package work with `unified` version `6+`, `MDX` version `3+`, `next-mdx-remote`, `next-mdx-remote-client` and `@next/mdx`.

## Security

Use of some rehype plugins involves [hast][hast], but doesn't lead to cross-site scripting (XSS) attacks.

## My Plugins

I like to contribute the Unified / Remark / MDX ecosystem, so I recommend you to have a look my plugins.

### Support My Work ([become a sponsor](https://github.com/sponsors/ipikuka) 🚀)

If you find **`@ipikuka/plugins`** or any of my projects is useful and helpful, please consider supporting my work. Your sponsorship means a lot to me and keeps these projects alive and updated! 💖

My sponsors are going to be featured at the very top of the page and proudly displayed on my [Sponsor Wall](https://github.com/sponsors/ipikuka).

Thank you for supporting open source! 🙌

### My Remark Plugins

- [`remark-flexible-code-titles`](https://www.npmjs.com/package/remark-flexible-code-titles)
  – Remark plugin to add titles or/and containers for the code blocks with customizable properties
- [`remark-flexible-containers`](https://www.npmjs.com/package/remark-flexible-containers)
  – Remark plugin to add custom containers with customizable properties in markdown
- [`remark-flexible-paragraphs`](https://www.npmjs.com/package/remark-flexible-paragraphs)
  – Remark plugin to add custom paragraphs with customizable properties in markdown
- [`remark-flexible-markers`](https://www.npmjs.com/package/remark-flexible-markers)
  – Remark plugin to add custom `mark` element with customizable properties in markdown
- [`remark-flexible-toc`](https://www.npmjs.com/package/remark-flexible-toc)
  – Remark plugin to expose the table of contents via `vfile.data` or via an option reference
- [`remark-ins`](https://www.npmjs.com/package/remark-ins)
  – Remark plugin to add `ins` element in markdown
- [`remark-underline-u`](https://www.npmjs.com/package/remark-underline-u)
  – Remark plugin to add `u` element in markdown
- [`remark-guillemets`](https://www.npmjs.com/package/remark-guillemets)
  – Remark plugin to turn paired `<<` `>>` into guillemets `«` `»` with a customizable inner space, the same way in markdown and MDX
- [`remark-mdx-tolerant`](https://www.npmjs.com/package/remark-mdx-tolerant)
  – Remark plugin to tolerate the `<` sequences that can never be JSX (`<<`, `<=`, `<-`, `<3`), the unclosed `<br>` and `<hr>`, and optionally the custom id `{#id}` in MDX, instead of throwing an error
- [`remark-mdx-remove-esm`](https://www.npmjs.com/package/remark-mdx-remove-esm)
  – Remark plugin to remove import and/or export statements (mdxjsEsm)
- [`remark-mdx-remove-expressions`](https://www.npmjs.com/package/remark-mdx-remove-expressions)
  – Remark plugin to remove MDX expressions within curlybraces {} in MDX content

### My Rehype Plugins

- [`rehype-pre-language`](https://www.npmjs.com/package/rehype-pre-language)
  – Rehype plugin to add language information as a property to `pre` element
- [`rehype-code-meta`](https://www.npmjs.com/package/rehype-code-meta)
  – Rehype plugin to copy `code.data.meta` to `code.properties.metastring`
- [`rehype-highlight-code-lines`](https://www.npmjs.com/package/rehype-highlight-code-lines)
  – Rehype plugin to add line numbers to code blocks and allow highlighting of desired code lines
- [`rehype-image-toolkit`](https://www.npmjs.com/package/rehype-image-toolkit)
  – Rehype plugin to enhance Markdown image syntax `![]()` and Markdown/MDX media elements (`<img>`, `<audio>`, `<video>`) by auto-linking bracketed or parenthesized image URLs, wrapping them in `<figure>` with optional captions, unwrapping images/videos/audio from paragraph, parsing directives in title for styling and adding attributes, and dynamically converting images into `<video>` or `<audio>` elements based on file extension.
- [`rehype-flexible-slug`](https://www.npmjs.com/package/rehype-flexible-slug)
  – Rehype plugin to add IDs to headings with customizable prefixes
- [`rehype-flexible-toc`](https://www.npmjs.com/package/rehype-flexible-toc)
  – Rehype plugin to expose the table of contents via `vfile.data` or via an option reference

### My Recma Plugins

- [`recma-mdx-escape-missing-components`](https://www.npmjs.com/package/recma-mdx-escape-missing-components)
  – Recma plugin to set the default value `() => null` for the Components in MDX in case of missing or not provided so as not to throw an error
- [`recma-mdx-html-override`](https://www.npmjs.com/package/recma-mdx-html-override)
  – Recma plugin to allow selected raw HTML elements to be overridden via MDX components.
- [`recma-mdx-interpolate`](https://www.npmjs.com/package/recma-mdx-interpolate)
  – Recma plugin to enable interpolation of identifiers wrapped in curly braces within the `alt`, `src`, `href`, and `title` attributes of markdown link and image syntax in MDX.
- [`recma-mdx-change-props`](https://www.npmjs.com/package/recma-mdx-change-props)
  – Recma plugin to change the `props` parameter into the `_props` in the `function _createMdxContent(props) {/* */}` in the compiled source in order to be able to use `{props.foo}` like expressions. It is useful for the `next-mdx-remote` or `next-mdx-remote-client` users in `nextjs` applications.
- [`recma-mdx-change-imports`](https://www.npmjs.com/package/recma-mdx-change-imports)
  – Recma plugin to convert import declarations for assets and media with relative links into variable declarations with string URLs, enabling direct asset URL resolution in compiled MDX.
- [`recma-mdx-import-media`](https://www.npmjs.com/package/recma-mdx-import-media)
  – Recma plugin to turn media relative paths into import declarations for both markdown and html syntax in MDX.
- [`recma-mdx-import-react`](https://www.npmjs.com/package/recma-mdx-import-react)
  – Recma plugin to ensure getting `React` instance from the arguments and to make the runtime props `{React, jsx, jsxs, jsxDEV, Fragment}` is available in the dynamically imported components in the compiled source of MDX.
- [`recma-mdx-share-react`](https://www.npmjs.com/package/recma-mdx-share-react)
  – Recma plugin to share the React instance of the page with the components that MDX imports, so that they can use hooks and JSX.

### My Utilities and Unified Plugins

I also build low-level utilities and plugins for the Unified ecosystem that can be used across Remark, Rehype, Recma, and other unist-based abstract syntax trees (ASTs).

- [`unified-log-tree`](https://www.npmjs.com/package/unified-log-tree)
  – Unified plugin to log abstract syntax trees (ASTs) for debugging without mutating.
- [`unified-ast-transform`](https://www.npmjs.com/package/unified-ast-transform)
  – Utility to transform syntax trees with Unified-compatible transformers, without a processor.
- [`unified-mdx-expression-values`](https://www.npmjs.com/package/unified-mdx-expression-values)
  – Unified plugin wrapper to show the values of MDX expressions to the remark or rehype plugin it wraps, and to restore the expressions afterwards.
- [`unist-util-find-between`](https://www.npmjs.com/package/unist-util-find-between)
  – Unist utility to find the nodes between two nodes.
- [`hast-util-compose`](https://www.npmjs.com/package/hast-util-compose)
  – Hast utility to compose multiple independent trees into a single mutable tree without mutating the original trees.
- [`mdast-util-compose`](https://www.npmjs.com/package/mdast-util-compose)
  – Mdast utility to compose multiple independent trees into a single mutable tree without mutating the original trees.
- [`mdast-util-mdx-tolerant`](https://www.npmjs.com/package/mdast-util-mdx-tolerant)
  – Mdast utility to turn the tolerated MDX tokens into text and JSX element nodes, for `micromark-extension-mdx-tolerant`.
- [`micromark-extension-mdx-tolerant`](https://www.npmjs.com/package/micromark-extension-mdx-tolerant)
  – Micromark extension to parse the `<` sequences that can never be JSX (`<<`, `<=`, `<-`, `<3`) as text, the unclosed `<br>` and `<hr>` as JSX elements, and optionally the custom id `{#id}` as text in MDX.

## License

[MIT License](./LICENSE) © ipikuka

[unifiednpm]: https://www.npmjs.com/search?q=keywords:unified
[remarknpm]: https://www.npmjs.com/search?q=keywords:remark
[remarkpluginnpm]: https://www.npmjs.com/search?q=keywords:remark%20plugin
[mdastnpm]: https://www.npmjs.com/search?q=keywords:mdast
[rehypenpm]: https://www.npmjs.com/search?q=keywords:rehype
[rehypepluginnpm]: https://www.npmjs.com/search?q=keywords:rehype%20plugin
[hastnpm]: https://www.npmjs.com/search?q=keywords:hast
[recmanpm]: https://www.npmjs.com/search?q=keywords:recma
[recmapluginnpm]: https://www.npmjs.com/search?q=keywords:recma%20plugin
[esastnpm]: https://www.npmjs.com/search?q=keywords:esast
[markdownnpm]: https://www.npmjs.com/search?q=keywords:markdown
[mdxnpm]: https://www.npmjs.com/search?q=keywords:mdx

[unified]: https://github.com/unifiedjs/unified
[micromark]: https://github.com/micromark/micromark
[remark]: https://github.com/remarkjs/remark
[remarkplugins]: https://github.com/remarkjs/remark/blob/main/doc/plugins.md
[mdast]: https://github.com/syntax-tree/mdast
[rehype]: https://github.com/rehypejs/rehype
[rehypeplugins]: https://github.com/rehypejs/rehype/blob/main/doc/plugins.md
[hast]: https://github.com/syntax-tree/hast
[recma]: https://mdxjs.com/docs/extending-mdx/#list-of-plugins
[esast]: https://github.com/syntax-tree/esast
[MDX]: https://mdxjs.com/
[typescript]: https://www.typescriptlang.org/
[@mdx-js/mdx]: https://github.com/mdx-js/mdx
[next-mdx-remote]: https://github.com/hashicorp/next-mdx-remote
[next-mdx-remote-client]: https://github.com/ipikuka/next-mdx-remote-client

[badge-npm-version]: https://img.shields.io/npm/v/@ipikuka/plugins
[badge-npm-download]:https://img.shields.io/npm/dt/@ipikuka/plugins

[url-npm-package]: https://www.npmjs.com/package/@ipikuka/plugins
[url-github-package]: https://github.com/ipikuka/plugins

[badge-license]: https://img.shields.io/github/license/ipikuka/plugins
[url-license]: https://github.com/ipikuka/plugins/blob/main/LICENSE

[badge-publish-to-npm]: https://github.com/ipikuka/plugins/actions/workflows/publish.yml/badge.svg
[url-publish-github-actions]: https://github.com/ipikuka/plugins/actions/workflows/publish.yml

[badge-typescript]: https://img.shields.io/npm/types/@ipikuka/plugins
[url-typescript]: https://www.typescriptlang.org

[badge-codecov]: https://codecov.io/gh/ipikuka/plugins/graph/badge.svg?token=rdl6ORiSL9
[url-codecov]: https://codecov.io/gh/ipikuka/plugins

[badge-type-coverage]: https://img.shields.io/badge/dynamic/json.svg?label=type-coverage&prefix=%E2%89%A5&suffix=%&query=$.typeCoverage.atLeast&uri=https%3A%2F%2Fraw.githubusercontent.com%2Fipikuka%2Fplugins%2Fmain%2Fpackage.json