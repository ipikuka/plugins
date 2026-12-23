import type { Pluggable, PluggableList } from "unified";
import type { TocItem } from "remark-flexible-toc";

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
import remarkFlexibleToc from "remark-flexible-toc";
import remarkIns from "remark-ins";
import { remarkDefinitionList } from "remark-definition-list";
import remarkCustomHeaderId from "remark-custom-header-id";
import remarkMdxRemoveExpressions from "remark-mdx-remove-expressions";
import remarkAbbr from "@richardtowers/remark-abbr";
import remarkFootnotesExtra from "remark-footnotes-extra";

import remarkMdxTolerant from "remark-mdx-tolerant";
import remarkGuillemets from "remark-guillemets";

import { trademarks, typographic, math, orEqual } from "./textr-plugins.js";
import { toTitleCase } from "./utils.js";

type RemarkOptions = {
  format: "md" | "mdx";
  toc?: TocItem[];
};

export function remarkPlugins({ format, toc }: RemarkOptions): PluggableList {
  return [
    remarkAbbr,
    remarkMdxTolerant, // for MDX only, it does nothing without MDX (in markdown)
    ...(format === "mdx"
      ? [[remarkMdxRemoveExpressions, { onlyDangerousExpressions: true }] as Pluggable]
      : []),
    [smartypants, { dashes: "oldschool" }],
    [remarkFlexibleMarkers, { doubleEqualityCheck: "=:=" }],
    remarkIns,
    [remarkGfm, { singleTilde: false }],
    remarkGuillemets, // paired << >> into « », leaves (<<) (>>) to the textr `math` plugin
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
    remarkFootnotesExtra,
    [remarkFlexibleToc, { tocRef: toc }],
  ];
}
