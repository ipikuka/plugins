import React from "react";
import ReactDOMServer from "react-dom/server";
import { serialize as serialize_ } from "next-mdx-remote/serialize";
import { MDXRemote } from "next-mdx-remote";
import type { MDXRemoteSerializeResult } from "next-mdx-remote";
import type { MDXRemoteProps } from "next-mdx-remote/rsc";
import type { Compatible } from "vfile";

import { plugins } from "../../src/index.js";

type SerializeOptions = MDXRemoteProps["options"];

/**
 *
 * Opinionated serialize wrapper for "next-mdx-remote/serialize"
 *
 */
const serialize = async <
  TScope extends Record<string, unknown> = Record<string, unknown>,
  TFrontmatter extends Record<string, unknown> = Record<string, unknown>,
>(
  source: Compatible,
  { mdxOptions, parseFrontmatter, scope }: SerializeOptions = {},
): Promise<MDXRemoteSerializeResult<TScope, TFrontmatter>> => {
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

export async function renderStatic(
  source: Compatible,
  options?: SerializeOptions & { components?: MDXRemoteProps["components"] },
) {
  const { components, ...rest } = options || {};
  const mdxSource = await serialize(source, rest);

  return ReactDOMServer.renderToStaticMarkup(
    <MDXRemote {...mdxSource} components={components} />,
  );
}

export default serialize;
