/**
 * The rich text of Exponential (the stored XML of ezxmltext, the field `xml` of the GraphQL type RichText) as a typed
 * tree. Headings get their level from the nesting of sections (or their own level attribute). Elements the tree has
 * no node for (a custom tag, an element of a newer kernel) are kept as `custom` with their attributes.
 */

import { parseXml, type XmlElement, type XmlNode } from './xml.js';

/**
 * A node inside a paragraph, heading or link: `text`, `strong` (also from `<bold>`), `emphasis` (also from
 * `<emphasize>` and `<italic>`), `link`, `anchor`, `break` (between the `<line>`s of a paragraph), an inline `embed`
 * (`<embed-inline>`), or an inline `custom` tag (a custom tag, or any element the tree has no node for, with its
 * attributes kept).
 *
 * @example
 * ```ts
 * import type { Inline } from '@exponentialcms/richtext';
 *
 * function plain(nodes: Inline[]): string {
 *   return nodes
 *     .map((n) => (n.type === 'text' ? n.value : n.type === 'break' ? ' ' : 'children' in n ? plain(n.children) : ''))
 *     .join('');
 * }
 * ```
 */
export type Inline =
  | { type: 'text'; value: string }
  | { type: 'strong'; children: Inline[] }
  | { type: 'emphasis'; children: Inline[] }
  | { type: 'link'; attributes: LinkAttributes; children: Inline[] }
  | { type: 'anchor'; name: string }
  | { type: 'break' }
  | { type: 'embed'; inline: true; attributes: EmbedAttributes }
  | { type: 'custom'; name: string; inline: true; attributes: Record<string, string>; children: Inline[] };

/**
 * The attributes of a link, as the stored XML has them, ready for your link resolver: `href` (an address),
 * `urlId` (`url_id`, an entry of the site's URL table), `nodeId`, `objectId`, `objectRemoteId`, `nodeRemoteId`,
 * `anchor` (`anchor_name`), `target`, `title` (`title` or `xhtml:title`), `className` (`class`). Only attributes
 * present and not empty are set; ids are numbers only when the stored value is all digits.
 *
 * @example
 * ```ts
 * import { toHtml, type LinkAttributes } from '@exponentialcms/richtext';
 *
 * declare const urlTable: Map<number, string>;
 * function resolveLink(link: LinkAttributes): string | null | undefined {
 *   if (link.urlId !== undefined) return urlTable.get(link.urlId) ?? null;
 *   if (link.nodeId !== undefined) return `/content/view/full/${link.nodeId}`;
 *   return undefined; // use href as it is
 * }
 * const html = toHtml(doc, { resolveLink });
 * ```
 */
export interface LinkAttributes {
  /** An address (href), when the link has one. */
  href?: string;
  /** The id of the URL in the site's URL table (url_id): resolve it with a link resolver. */
  urlId?: number;
  nodeId?: number;
  objectId?: number;
  objectRemoteId?: string;
  nodeRemoteId?: string;
  anchor?: string;
  target?: string;
  title?: string;
  className?: string;
}

/**
 * The attributes of an embedded object (`<embed>` or `<embed-inline>`): `objectId` (`object_id`), `nodeId`
 * (`node_id`), `view`, `size` (an image alias such as `medium`), `align`, `className` (`class`), and `raw`, every
 * attribute as stored (`custom:...`, `id` ...).
 *
 * @example
 * ```ts
 * import { escapeHtml, toHtml, type EmbedAttributes } from '@exponentialcms/richtext';
 *
 * function renderEmbed(embed: EmbedAttributes, inline: boolean): string | null {
 *   if (embed.objectId === undefined) return null;
 *   const tag = inline ? 'span' : 'figure';
 *   return `<${tag} class="embed ${escapeHtml(embed.size ?? 'medium')}" data-object="${embed.objectId}"></${tag}>`;
 * }
 * const html = toHtml(doc, { renderEmbed });
 * ```
 */
export interface EmbedAttributes {
  objectId?: number;
  nodeId?: number;
  view?: string;
  size?: string;
  align?: string;
  className?: string;
  /** Every attribute as stored (custom:..., id ...). */
  raw: Record<string, string>;
}

/**
 * A cell of a table: `header` (a `<th>`), `colspan` and `rowspan` (from `xhtml:colspan`/`colspan`,
 * `xhtml:rowspan`/`rowspan`, digits only), `align`, and its `children`, which are blocks (a cell may hold
 * paragraphs, lists, even tables).
 *
 * @example
 * ```ts
 * import type { Block, TableCell } from '@exponentialcms/richtext';
 *
 * function headerTexts(table: Extract<Block, { type: 'table' }>): number {
 *   return table.rows.flat().filter((cell: TableCell) => cell.header).length;
 * }
 * ```
 */
export interface TableCell {
  header: boolean;
  colspan?: number;
  rowspan?: number;
  align?: string;
  children: Block[];
}

/**
 * A node that stands on its own: `paragraph` (with `align`, `className`), `heading` (`level` 1 to 6, `anchor`),
 * `list` (`ordered`, `items`: each item a list of blocks), `table` (`rows` of {@link TableCell}, `caption` from
 * `custom:caption`, `className`), `literal` (preformatted `value`, `className`), a block `embed`, or a block `custom`
 * tag (one that holds blocks, or an unknown element outside a paragraph).
 *
 * @example
 * ```ts
 * import type { Block } from '@exponentialcms/richtext';
 *
 * function outline(blocks: Block[]): string[] {
 *   return blocks.flatMap((b) =>
 *     b.type === 'heading'
 *       ? ['#'.repeat(b.level) + ' ' + b.children.map((c) => (c.type === 'text' ? c.value : '')).join('')]
 *       : b.type === 'custom'
 *         ? outline(b.children)
 *         : [],
 *   );
 * }
 * outline(doc.children);
 * ```
 */
export type Block =
  | { type: 'paragraph'; align?: string; className?: string; children: Inline[] }
  | { type: 'heading'; level: number; anchor?: string; children: Inline[] }
  | { type: 'list'; ordered: boolean; items: Block[][] }
  | { type: 'table'; rows: TableCell[][]; caption?: string; className?: string }
  | { type: 'literal'; className?: string; value: string }
  | { type: 'embed'; inline: false; attributes: EmbedAttributes }
  | { type: 'custom'; name: string; inline: false; attributes: Record<string, string>; children: Block[] };

/**
 * The tree of a rich text: `{ type: 'document', children: Block[] }`. Plain data (JSON-serializable), so it can be
 * cached, sent to a browser, or walked by your own renderer.
 *
 * @example
 * ```ts
 * import { parseRichText, type RichTextDocument } from '@exponentialcms/richtext';
 *
 * const tree: RichTextDocument = parseRichText('<section><paragraph>Hello</paragraph></section>');
 * JSON.stringify(tree); // '{"type":"document","children":[{"type":"paragraph","children":[{"type":"text","value":"Hello"}]}]}'
 * ```
 */
export interface RichTextDocument {
  type: 'document';
  children: Block[];
}

const INLINE = new Set(['strong', 'emphasize', 'link', 'anchor', 'line', 'embed-inline', '#text']);

function int(value: string | undefined): number | undefined {
  return value !== undefined && /^\d+$/.test(value) ? Number(value) : undefined;
}

/** The block elements a custom tag may hold: such a tag is a block (a factbox), else it is inline. */
const BLOCK = new Set(['paragraph', 'section', 'header', 'ol', 'ul', 'table', 'literal', 'embed']);

function holdsBlocks(element: XmlElement): boolean {
  return element.children.some((c) => c.type === 'element' && BLOCK.has(c.name));
}

function textOf(nodes: XmlNode[]): string {
  return nodes.map((n) => (n.type === 'text' ? n.value : textOf(n.children))).join('');
}

function optional<T extends object>(base: T, extra: Record<string, unknown>): T {
  for (const [key, value] of Object.entries(extra)) {
    if (value !== undefined && value !== '') {
      (base as Record<string, unknown>)[key] = value;
    }
  }
  return base;
}

function embedAttributes(e: XmlElement): EmbedAttributes {
  return optional<EmbedAttributes>({ raw: { ...e.attributes } }, {
    objectId: int(e.attributes['object_id']),
    nodeId: int(e.attributes['node_id']),
    view: e.attributes['view'],
    size: e.attributes['size'],
    align: e.attributes['align'],
    className: e.attributes['class'],
  });
}

function inlines(nodes: XmlNode[]): Inline[] {
  const out: Inline[] = [];
  for (const node of nodes) {
    if (node.type === 'text') {
      out.push({ type: 'text', value: node.value });
      continue;
    }
    switch (node.name) {
      case 'strong':
      case 'bold':
        out.push({ type: 'strong', children: inlines(node.children) });
        break;
      case 'emphasize':
      case 'italic':
        out.push({ type: 'emphasis', children: inlines(node.children) });
        break;
      case 'link':
        out.push({
          type: 'link',
          attributes: optional<LinkAttributes>({}, {
            href: node.attributes['href'],
            urlId: int(node.attributes['url_id']),
            nodeId: int(node.attributes['node_id']),
            objectId: int(node.attributes['object_id']),
            objectRemoteId: node.attributes['object_remote_id'],
            nodeRemoteId: node.attributes['node_remote_id'],
            anchor: node.attributes['anchor_name'],
            target: node.attributes['target'],
            title: node.attributes['title'] ?? node.attributes['xhtml:title'],
            className: node.attributes['class'],
          }),
          children: inlines(node.children),
        });
        break;
      case 'anchor':
        out.push({ type: 'anchor', name: node.attributes['name'] ?? '' });
        break;
      case 'line':
        // a line of a paragraph with line breaks: its content, then a break unless it is the last
        out.push(...inlines(node.children), { type: 'break' });
        break;
      case 'embed-inline':
        out.push({ type: 'embed', inline: true, attributes: embedAttributes(node) });
        break;
      default:
        out.push({ type: 'custom', name: node.attributes['name'] ?? node.name, inline: true, attributes: { ...node.attributes }, children: inlines(node.children) });
    }
  }
  // the break after the last line is not a break
  if (out[out.length - 1]?.type === 'break') {
    out.pop();
  }
  return out;
}

function blocks(nodes: XmlNode[], depth: number): Block[] {
  const out: Block[] = [];
  let run: XmlNode[] = [];
  const flush = (): void => {
    const children = inlines(run);
    run = [];
    if (children.some((c) => c.type !== 'text' || c.value.trim() !== '')) {
      out.push({ type: 'paragraph', children });
    }
  };
  for (const node of nodes) {
    if (node.type === 'text' || INLINE.has(node.name)) {
      run.push(node);
      continue;
    }
    flush();
    switch (node.name) {
      case 'section':
        out.push(...blocks(node.children, depth + 1));
        break;
      case 'header': {
        const level = int(node.attributes['level']) ?? Math.max(1, depth);
        out.push(optional({ type: 'heading', level: Math.min(6, Math.max(1, level)), children: inlines(node.children) } as Block, { anchor: node.attributes['anchor_name'] }));
        break;
      }
      case 'paragraph': {
        // a paragraph may hold blocks (a table, a list, an embed) between its text
        const parts: XmlNode[][] = [[]];
        const inner: Block[] = [];
        for (const child of node.children) {
          if (child.type === 'element' && !INLINE.has(child.name) && (child.name !== 'custom' || holdsBlocks(child))) {
            inner.push(...blocks([child], depth));
            parts.push([]);
          } else {
            (parts[parts.length - 1] as XmlNode[]).push(child);
          }
        }
        const first = parts[0] as XmlNode[];
        const firstInlines = inlines(first);
        if (firstInlines.length > 0 && firstInlines.some((c) => c.type !== 'text' || c.value.trim() !== '')) {
          out.push(optional({ type: 'paragraph', children: firstInlines } as Block, { align: node.attributes['align'], className: node.attributes['class'] }));
        }
        out.push(...inner);
        for (const part of parts.slice(1)) {
          const children = inlines(part);
          if (children.some((c) => c.type !== 'text' || c.value.trim() !== '')) {
            out.push({ type: 'paragraph', children });
          }
        }
        break;
      }
      case 'ol':
      case 'ul':
        out.push({
          type: 'list',
          ordered: node.name === 'ol',
          items: node.children.filter((c): c is XmlElement => c.type === 'element' && c.name === 'li').map((li) => blocks(li.children, depth)),
        });
        break;
      case 'table':
        out.push(optional({
          type: 'table',
          rows: node.children.filter((c): c is XmlElement => c.type === 'element' && c.name === 'tr').map((tr) =>
            tr.children.filter((c): c is XmlElement => c.type === 'element' && (c.name === 'td' || c.name === 'th')).map((cell) =>
              optional<TableCell>({ header: cell.name === 'th', children: blocks(cell.children, depth) }, {
                colspan: int(cell.attributes['xhtml:colspan'] ?? cell.attributes['colspan']),
                rowspan: int(cell.attributes['xhtml:rowspan'] ?? cell.attributes['rowspan']),
                align: cell.attributes['align'],
              }),
            ),
          ),
        } as Block, { caption: node.attributes['custom:caption'], className: node.attributes['class'] }));
        break;
      case 'literal':
        out.push(optional({ type: 'literal', value: textOf(node.children) } as Block, { className: node.attributes['class'] }));
        break;
      case 'embed':
        out.push({ type: 'embed', inline: false, attributes: embedAttributes(node) });
        break;
      default:
        out.push({ type: 'custom', name: node.attributes['name'] ?? node.name, inline: false, attributes: { ...node.attributes }, children: blocks(node.children, depth) });
    }
  }
  flush();
  return out;
}

/**
 * The tree of a stored rich text (the field `xml` of the GraphQL type `RichText`). An empty, blank, `null` or
 * `undefined` text is an empty document. Headings get their level from the nesting of `<section>`s (a `level`
 * attribute wins), clamped to 1 to 6. Blocks inside a paragraph (a table, a list, an embed, a custom tag that holds
 * blocks) are lifted out as blocks of their own, in order. Elements the tree has no node for are kept as `custom`.
 *
 * @param xml - The stored XML.
 * @throws XmlParseError when the text is not XML the reader accepts.
 *
 * @example
 * ```ts
 * import { parseRichText } from '@exponentialcms/richtext';
 *
 * const tree = parseRichText(
 *   '<section><section><header>Title</header><paragraph>Text with <strong>bold</strong>.</paragraph></section></section>',
 * );
 * tree.children[0]; // { type: 'heading', level: 1, children: [{ type: 'text', value: 'Title' }] }
 * ```
 */
export function parseRichText(xml: string | null | undefined): RichTextDocument {
  if (!xml || xml.trim() === '') {
    return { type: 'document', children: [] };
  }
  const root = parseXml(xml);
  // the stored document is one <section> (with the namespaces); its sections are the levels below
  return { type: 'document', children: root.name === 'section' ? blocks(root.children, 0) : blocks([root], 0) };
}
