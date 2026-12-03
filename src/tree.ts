/**
 * The rich text of Exponential (the stored XML of ezxmltext, the field `xml` of the GraphQL type RichText) as a typed
 * tree. Headings get their level from the nesting of sections (or their own level attribute). Elements the tree has
 * no node for (a custom tag, an element of a newer kernel) are kept as `custom` with their attributes.
 */

import { parseXml, type XmlElement, type XmlNode } from './xml.js';

export type Inline =
  | { type: 'text'; value: string }
  | { type: 'strong'; children: Inline[] }
  | { type: 'emphasis'; children: Inline[] }
  | { type: 'link'; attributes: LinkAttributes; children: Inline[] }
  | { type: 'anchor'; name: string }
  | { type: 'break' }
  | { type: 'embed'; inline: true; attributes: EmbedAttributes }
  | { type: 'custom'; name: string; inline: true; attributes: Record<string, string>; children: Inline[] };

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

export interface TableCell {
  header: boolean;
  colspan?: number;
  rowspan?: number;
  align?: string;
  children: Block[];
}

export type Block =
  | { type: 'paragraph'; align?: string; className?: string; children: Inline[] }
  | { type: 'heading'; level: number; anchor?: string; children: Inline[] }
  | { type: 'list'; ordered: boolean; items: Block[][] }
  | { type: 'table'; rows: TableCell[][]; caption?: string; className?: string }
  | { type: 'literal'; className?: string; value: string }
  | { type: 'embed'; inline: false; attributes: EmbedAttributes }
  | { type: 'custom'; name: string; inline: false; attributes: Record<string, string>; children: Block[] };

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

/** The tree of a stored rich text (`RichText.xml`). An empty or missing text is an empty document. */
export function parseRichText(xml: string | null | undefined): RichTextDocument {
  if (!xml || xml.trim() === '') {
    return { type: 'document', children: [] };
  }
  const root = parseXml(xml);
  // the stored document is one <section> (with the namespaces); its sections are the levels below
  return { type: 'document', children: root.name === 'section' ? blocks(root.children, 0) : blocks([root], 0) };
}
