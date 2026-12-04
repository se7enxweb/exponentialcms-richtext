/**
 * @exponentialcms/richtext: the rich text of Exponential (ezxmltext) as a typed tree, rendered to HTML, plain text
 * or Markdown.
 *
 *   const doc = parseRichText(content.body.xml);
 *   const html = toHtml(doc, { resolveLink: (l) => (l.nodeId ? `/node/${l.nodeId}` : null) });
 */
export { parseRichText } from './tree.js';
export type { Block, EmbedAttributes, Inline, LinkAttributes, RichTextDocument, TableCell } from './tree.js';
export { escapeHtml, hrefFromLinks, safeHref, toHtml, toMarkdown, toText } from './render.js';
export type { RenderOptions, RichTextLink } from './render.js';
export { decodeEntities, MAX_DEPTH, parseXml, XmlParseError } from './xml.js';
export type { XmlElement, XmlNode, XmlText } from './xml.js';
