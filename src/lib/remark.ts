import type { Pluggable, PluggableList } from "unified";

import remarkEmoji from "remark-emoji";
import remarkGfm from "remark-gfm";
import remarkGemoji from "remark-gemoji";
import remarkSuperSub from "remark-supersub";
import remarkTextr from "remark-textr";
import smartypants from "remark-smartypants";
import remarkFlexibleCodeTitles from "remark-flexible-code-titles";
import remarkFlexibleContainers, {
  type FlexibleContainerOptions,
} from "remark-flexible-containers";
import remarkFlexibleParagraphs from "remark-flexible-paragraphs";
import remarkFlexibleMarkers from "remark-flexible-markers";
import remarkIns from "remark-ins";
import { remarkDefinitionList } from "remark-definition-list";
import remarkCustomHeaderId from "remark-custom-header-id";
import remarkMdxRemoveExpressions from "remark-mdx-remove-expressions";
import remarkAbbr from "@richardtowers/remark-abbr";
import remarkInlineFootnote from "remark-inline-footnote";

import remarkMdxTolerant from "remark-mdx-tolerant";
import remarkGuillemets from "remark-guillemets";

import { trademarks, typographic, math, orEqual } from "./textr-plugins.js";
import { remarkAbbrText } from "./remark-abbr-text.js";
import { toTitleCase } from "./utils.js";

type RemarkOptions = {
  format: "md" | "mdx";
};

export function remarkPlugins({ format }: RemarkOptions): PluggableList {
  return [
    remarkAbbr,
    remarkAbbrText, // the text of an abbreviation as its child, for the quotes of smartypants
    ...(format === "mdx"
      ? [
          [
            remarkMdxTolerant,
            {
              tolerateCustomIdInBraces: true, // keeps {#my-id} as text, for remark-custom-header-id
              keepBracesInImageAlt: true, // keeps ![{data.alt}](src) as it is, for recma-mdx-interpolate
            },
          ] as Pluggable,
          [remarkMdxRemoveExpressions, { onlyDangerousExpressions: true }] as Pluggable,
        ]
      : []),
    [smartypants, { dashes: "oldschool" }],
    remarkFlexibleMarkers,
    remarkIns,
    [remarkGfm, { singleTilde: false }],
    remarkGuillemets, // paired << >> into « »
    [
      remarkTextr,
      {
        plugins: [orEqual, trademarks, typographic, math], // order is matter
      },
    ],
    remarkDefinitionList,
    remarkFlexibleParagraphs,
    remarkSuperSub,
    remarkGemoji,
    [
      remarkEmoji,
      {
        padSpaceAfter: false,
        emoticon: true,
      },
    ],
    [
      remarkFlexibleContainers,
      {
        title: () => null,
        containerTagName: "admonition",
        containerProperties: (type, title) => {
          return {
            ["data-type"]: type?.toLowerCase(),
            ["data-title"]: toTitleCase(title ?? type),
          };
        },
      } as FlexibleContainerOptions,
    ],
    remarkFlexibleCodeTitles,
    remarkCustomHeaderId,
    remarkInlineFootnote,
  ];
}
