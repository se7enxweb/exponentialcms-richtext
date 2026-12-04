// Ambient names the documentation's code blocks may use without setting them up first (scripts/check-doc-blocks.mjs
// type-checks every block with this file). Each stands for something your own application has.
import type { RichTextDocument, RichTextLink } from '@exponentialcms/richtext';

declare global {
  /** The stored XML of a rich text field, as the GraphQL field `RichText.xml` answers it. */
  const xml: string;
  /** A parsed document, as `parseRichText(xml)` returns it. */
  const doc: RichTextDocument;
  /** A content item of your query: `{ body { xml links { urlId nodeId objectId href anchor } } }` of an ezxmltext field named body. */
  const article: { body: { xml: string | null; links?: RichTextLink[] } };
}

export {};
