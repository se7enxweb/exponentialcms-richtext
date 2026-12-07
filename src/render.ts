/**
 * Renders the tree to HTML, plain text or Markdown. Every text and attribute is escaped; addresses are kept only
 * with a safe scheme (http, https, mailto, tel, a path or an anchor). Links that point into the site (url_id,
 * node_id, object_id) take their address from `links` (the field `links` of RichText in GraphQL) or from a resolver
 * of yours; embeds need a renderer of yours. Without either a link keeps its text, an embed is left out.
 */

import type { Block, EmbedAttributes, Inline, LinkAttributes, RichTextDocument } from './tree.js';

/**
 * How {@link toHtml} and {@link toMarkdown} render the parts that need your knowledge of the site. Every option is
 * optional. `resolveLink` and `headingOffset` apply to HTML and Markdown; `renderEmbed` and `renderCustom` to HTML
 * only. {@link toText} takes no options.
 *
 * @example
 * ```ts
 * import { escapeHtml, toHtml, type RenderOptions } from '@exponentialcms/richtext';
 *
 * const options: RenderOptions = {
 *   resolveLink: (link) => (link.nodeId ? `/node/${link.nodeId}` : undefined),
 *   renderEmbed: (embed) => (embed.objectId ? `<img src="/image/${embed.objectId}/${escapeHtml(embed.size ?? 'medium')}" alt="">` : null),
 *   renderCustom: (name, attributes, children, inline) =>
 *     name === 'factbox' && !inline ? `<aside class="factbox"><h4>${escapeHtml(attributes['custom:title'] ?? '')}</h4>${children}</aside>` : children,
 *   headingOffset: 1,
 * };
 * const html = toHtml(doc, options);
 * ```
 */
export interface RenderOptions {
  /** The address of a link (href is used as it is when there is none). null: render the text without a link. */
  resolveLink?: (attributes: LinkAttributes) => string | null | undefined;
  /**
   * The links of the field as the GraphQL API answers them (`links { urlId nodeId objectId nodeRemoteId
   * objectRemoteId href anchor }` of RichText): a link whose `resolveLink` returns undefined (or with no
   * `resolveLink`) takes its address from here, see {@link hrefFromLinks}.
   */
  links?: readonly RichTextLink[] | null | undefined;
  /** HTML of an embedded object (already escaped by you); null: nothing. */
  renderEmbed?: (attributes: EmbedAttributes, inline: boolean) => string | null | undefined;
  /** HTML of a custom tag (its children rendered); default: a div or span with data-custom="<name>". */
  renderCustom?: (name: string, attributes: Record<string, string>, childrenHtml: string, inline: boolean) => string;
  /** Added to every heading level (1: h1 becomes h2), at most h6. */
  headingOffset?: number;
}

/**
 * A link of a rich text as the GraphQL API lists it (the type `RichTextLink`, the field `links` of `RichText`): the ids
 * the stored XML names and `href`, the address the site itself links to, resolved by the server with the reader's
 * rights (null when the reader may not read the content or the address is unsafe). Every field is optional, so a
 * query may ask for only some of them.
 *
 * @example
 * ```ts
 * import type { RichTextLink } from '@exponentialcms/richtext';
 *
 * const links: RichTextLink[] = [
 *   { urlId: 12, url: 'https://exponential.earth/', href: 'https://exponential.earth/' },
 *   { nodeId: 58, objectId: 57, href: 'https://example.com/about/company' },
 * ];
 * ```
 */
export interface RichTextLink {
  urlId?: number | null;
  url?: string | null;
  nodeId?: number | null;
  objectId?: number | null;
  nodeRemoteId?: string | null;
  objectRemoteId?: string | null;
  href?: string | null;
  anchor?: string | null;
}

/** The level of a heading after the offset, from 1 to 6. An offset that is not a finite number counts as 0 and a
 * fraction is cut to its whole part, so no option can produce `<hNaN>` or `<h2.5>`. */
function headingLevel(level: number, offset: number | undefined): number {
  const shift = typeof offset === 'number' && Number.isFinite(offset) ? Math.trunc(offset) : 0;
  const base = Number.isFinite(level) ? Math.trunc(level) : 1;
  return Math.min(6, Math.max(1, base + shift));
}

/**
 * The address of a link from the list of the GraphQL API (`RichText.links`), found by what the link names, in the
 * order the server resolves it: `urlId`, `nodeId`, `objectId`, `nodeRemoteId`, `objectRemoteId`. An entry with the
 * same anchor is preferred; the anchor the server added to the address of another entry is taken off (the renderers
 * add the link's own). Returns `undefined` when no entry names the link (the renderers then use the link's `href`),
 * and `null` when the entry has no address (the reader may not read the content, or it is unsafe): the renderers
 * then render the text without a link. The address is not checked here; the renderers pass it through
 * {@link safeHref}.
 *
 * @param attributes - The attributes of the link (a `link` node of the tree).
 * @param links - The list of the GraphQL answer.
 *
 * @example
 * ```ts
 * import { hrefFromLinks } from '@exponentialcms/richtext';
 *
 * const links = [{ urlId: 12, href: 'https://exponential.earth/' }, { nodeId: 58, href: '/about/company' }];
 * hrefFromLinks({ urlId: 12 }, links);   // 'https://exponential.earth/'
 * hrefFromLinks({ nodeId: 58 }, links);  // '/about/company'
 * hrefFromLinks({ nodeId: 99 }, links);  // undefined
 * ```
 */

export function hrefFromLinks(attributes: LinkAttributes, links: readonly RichTextLink[] | null | undefined): string | null | undefined {
  if (!links || links.length === 0) {
    return undefined;
  }
  let matches: (link: RichTextLink) => boolean;
  if (attributes.urlId !== undefined) {
    matches = (link) => link.urlId === attributes.urlId;
  } else if (attributes.nodeId !== undefined) {
    matches = (link) => link.nodeId === attributes.nodeId;
  } else if (attributes.objectId !== undefined) {
    matches = (link) => link.objectId === attributes.objectId;
  } else if (attributes.nodeRemoteId !== undefined) {
    matches = (link) => link.nodeRemoteId === attributes.nodeRemoteId;
  } else if (attributes.objectRemoteId !== undefined) {
    matches = (link) => link.objectRemoteId === attributes.objectRemoteId;
  } else {
    return undefined;
  }
  const candidates = links.filter((link) => link !== null && typeof link === 'object' && matches(link));
  const anchor = attributes.anchor ?? null;
  const entry = candidates.find((link) => (link.anchor ?? null) === anchor) ?? candidates[0];
  if (!entry) {
    return undefined;
  }
  const href = typeof entry.href === 'string' && entry.href !== '' ? entry.href : null;
  if (href === null) {
    return null;
  }
  // the server added the entry's own anchor: the renderers add the anchor of this link
  return entry.anchor && href.endsWith(`#${entry.anchor}`) ? href.slice(0, -(entry.anchor.length + 1)) : href;
}

/**
 * Escapes text for HTML content and double- or single-quoted attributes: `&`, `<`, `>`, `"` and `'`. Use it for
 * everything you put into the strings `renderEmbed` and `renderCustom` return.
 *
 * @param text - Any text.
 *
 * @example
 * ```ts
 * import { escapeHtml } from '@exponentialcms/richtext';
 *
 * escapeHtml(`<a href="x">Tom's</a>`); // '&lt;a href=&quot;x&quot;&gt;Tom&#39;s&lt;/a&gt;'
 * ```
 */
export function escapeHtml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

/**
 * An address that is safe in `href`: `http:`, `https:`, `mailto:`, `tel:`, a path, a query or an anchor (any
 * address without a scheme), returned trimmed; anything else gives `null`. Schemes hidden by spaces or control
 * characters (`java\tscript:`) are found, and protocol-relative addresses (`//host`, `\\host`, `\/host`) are refused.
 *
 * @param href - The address.
 *
 * @example
 * ```ts
 * import { safeHref } from '@exponentialcms/richtext';
 *
 * safeHref('https://example.com/a');   // 'https://example.com/a'
 * safeHref('/path?x=1#y');             // '/path?x=1#y'
 * safeHref('javascript:alert(1)');     // null
 * safeHref('//evil.example');          // null
 * ```
 */
export function safeHref(href: string | null | undefined): string | null {
  if (!href) {
    return null;
  }
  const trimmed = href.trim();
  // control characters and spaces inside the scheme hide javascript: from naive checks; browsers drop them
  // eslint-disable-next-line no-control-regex -- control characters are exactly what is removed here
  const probe = trimmed.replace(/[\u0000- \u007f]+/g, '').toLowerCase();
  // browsers read a backslash as a slash: \\host and \/host are other hosts
  if (probe.replace(/\\/g, '/').startsWith('//')) {
    return null;
  }
  const scheme = /^([a-z][a-z0-9+.-]*):/.exec(probe);
  if (!scheme) {
    return trimmed;
  }
  return ['http', 'https', 'mailto', 'tel'].includes(scheme[1] ?? '') ? trimmed : null;
}

/**
 * A link address as a Markdown link destination: parentheses, angle brackets and whitespace are percent-encoded, so
 * no address can end the link early or open an autolink (encodeURIComponent alone leaves `(` and `)` as they are).
 */
function markdownDestination(href: string): string {
  return href.replace(/[()<>\s]/g, (c) => (/[()<>]/.test(c) ? `%${c.charCodeAt(0).toString(16).toUpperCase()}` : encodeURIComponent(c)));
}

function linkHref(attributes: LinkAttributes, options: RenderOptions): string | null {
  let resolved = options.resolveLink ? options.resolveLink(attributes) : undefined;
  if (resolved === undefined) {
    resolved = hrefFromLinks(attributes, options.links);
  }
  const href = resolved === undefined ? (attributes.href ?? null) : resolved;
  if (href === null) {
    return null;
  }
  return safeHref(attributes.anchor && !href.includes('#') ? `${href}#${attributes.anchor}` : href);
}

function inlineHtml(nodes: Inline[], options: RenderOptions): string {
  return nodes
    .map((node): string => {
      switch (node.type) {
        case 'text':
          return escapeHtml(node.value);
        case 'strong':
          return `<strong>${inlineHtml(node.children, options)}</strong>`;
        case 'emphasis':
          return `<em>${inlineHtml(node.children, options)}</em>`;
        case 'break':
          return '<br />';
        case 'anchor':
          return node.name ? `<a id="${escapeHtml(node.name)}"></a>` : '';
        case 'link': {
          const inner = inlineHtml(node.children, options);
          const href = linkHref(node.attributes, options);
          if (href === null) {
            return inner;
          }
          const target = node.attributes.target === '_blank' ? ' target="_blank" rel="noopener noreferrer"' : '';
          const title = node.attributes.title ? ` title="${escapeHtml(node.attributes.title)}"` : '';
          return `<a href="${escapeHtml(href)}"${target}${title}>${inner}</a>`;
        }
        case 'embed':
          return options.renderEmbed?.(node.attributes, true) ?? '';
        case 'custom': {
          const inner = inlineHtml(node.children, options);
          return options.renderCustom
            ? options.renderCustom(node.name, node.attributes, inner, true)
            : `<span data-custom="${escapeHtml(node.name)}">${inner}</span>`;
        }
      }
    })
    .join('');
}

function blockHtml(nodes: Block[], options: RenderOptions): string {
  return nodes
    .map((node): string => {
      switch (node.type) {
        case 'paragraph': {
          const align = node.align && /^(left|right|center|justify)$/.test(node.align) ? ` class="text-${node.align}"` : '';
          return `<p${align}>${inlineHtml(node.children, options)}</p>`;
        }
        case 'heading': {
          const level = headingLevel(node.level, options.headingOffset);
          const id = node.anchor ? ` id="${escapeHtml(node.anchor)}"` : '';
          return `<h${level}${id}>${inlineHtml(node.children, options)}</h${level}>`;
        }
        case 'list': {
          const tag = node.ordered ? 'ol' : 'ul';
          return `<${tag}>${node.items.map((item) => `<li>${blockHtml(item, options)}</li>`).join('')}</${tag}>`;
        }
        case 'table': {
          const caption = node.caption ? `<caption>${escapeHtml(node.caption)}</caption>` : '';
          const rows = node.rows
            .map((row) => `<tr>${row.map((cell) => {
              const tag = cell.header ? 'th' : 'td';
              const span = `${cell.colspan && cell.colspan > 1 ? ` colspan="${cell.colspan}"` : ''}${cell.rowspan && cell.rowspan > 1 ? ` rowspan="${cell.rowspan}"` : ''}`;
              return `<${tag}${span}>${blockHtml(cell.children, options)}</${tag}>`;
            }).join('')}</tr>`)
            .join('');
          return `<table>${caption}<tbody>${rows}</tbody></table>`;
        }
        case 'literal':
          return `<pre>${escapeHtml(node.value)}</pre>`;
        case 'embed':
          return options.renderEmbed?.(node.attributes, false) ?? '';
        case 'custom': {
          const inner = blockHtml(node.children, options);
          return options.renderCustom
            ? options.renderCustom(node.name, node.attributes, inner, false)
            : `<div data-custom="${escapeHtml(node.name)}">${inner}</div>`;
        }
      }
    })
    .join('\n');
}

/**
 * HTML of a document. Every text and attribute is escaped; link addresses pass {@link safeHref} (an unsafe or
 * unresolved link keeps its text without `<a>`); `target="_blank"` gets `rel="noopener noreferrer"`; embeds and
 * custom tags are rendered by your options (embeds are left out without `renderEmbed`). Blocks are joined with a
 * newline.
 *
 * @param document - The tree.
 * @param options - See {@link RenderOptions}.
 *
 * @example
 * ```ts
 * import { parseRichText, toHtml } from '@exponentialcms/richtext';
 *
 * const html = toHtml(parseRichText(article.body.xml), {
 *   resolveLink: (link) => (link.nodeId ? `/node/${link.nodeId}` : undefined),
 *   headingOffset: 1,
 * });
 * ```
 */
export function toHtml(document: RichTextDocument, options: RenderOptions = {}): string {
  return blockHtml(document.children, options);
}

function inlineText(nodes: Inline[]): string {
  return nodes
    .map((node): string => {
      switch (node.type) {
        case 'text':
          return node.value;
        case 'break':
          return '\n';
        case 'anchor':
        case 'embed':
          return '';
        default:
          return inlineText(node.children);
      }
    })
    .join('');
}

function blockText(nodes: Block[]): string[] {
  const out: string[] = [];
  for (const node of nodes) {
    switch (node.type) {
      case 'paragraph':
      case 'heading':
        out.push(inlineText(node.children).trim());
        break;
      case 'list':
        node.items.forEach((item, i) => out.push(`${node.ordered ? `${i + 1}.` : '-'} ${blockText(item).join(' ')}`));
        break;
      case 'table':
        for (const row of node.rows) {
          out.push(row.map((cell) => blockText(cell.children).join(' ')).join('\t'));
        }
        break;
      case 'literal':
        out.push(node.value);
        break;
      case 'custom':
        out.push(...blockText(node.children));
        break;
      case 'embed':
        break;
    }
  }
  return out.filter((line) => line !== '');
}

/**
 * Plain text of a document: one paragraph per block, parted by an empty line; lines of a paragraph on their own
 * lines; list items as `- item` or `1. item`; table rows with cells parted by tabs; embeds and anchors left out.
 * Nothing is escaped: it is text, not HTML.
 *
 * @param document - The tree.
 *
 * @example
 * ```ts
 * import { parseRichText, toText } from '@exponentialcms/richtext';
 *
 * toText(parseRichText('<section><paragraph>One &amp; <strong>two</strong></paragraph><paragraph>Three</paragraph></section>'));
 * // 'One & two\n\nThree'
 * ```
 */
export function toText(document: RichTextDocument): string {
  return blockText(document.children).join('\n\n');
}

function escapeMarkdown(text: string): string {
  return text
    .replace(/([\\`*_[\]<>#|!~])/g, '\\$1')
    // a line that starts like a list, a quote or a heading underline
    .replace(/^(\s*)([-+=]|\d+[.)])(?=\s|$)/gm, (_m, space: string, marker: string) => `${space}${marker.replace(/([-+=.)])/, '\\$1')}`);
}

function inlineMarkdown(nodes: Inline[], options: RenderOptions): string {
  return nodes
    .map((node): string => {
      switch (node.type) {
        case 'text':
          return escapeMarkdown(node.value);
        case 'strong':
          return `**${inlineMarkdown(node.children, options)}**`;
        case 'emphasis':
          return `*${inlineMarkdown(node.children, options)}*`;
        case 'break':
          return '  \n';
        case 'link': {
          const inner = inlineMarkdown(node.children, options);
          const href = linkHref(node.attributes, options);
          return href === null ? inner : `[${inner}](${markdownDestination(href)})`;
        }
        case 'anchor':
        case 'embed':
          return '';
        case 'custom':
          return inlineMarkdown(node.children, options);
      }
    })
    .join('');
}

function blockMarkdown(nodes: Block[], options: RenderOptions, indent = ''): string[] {
  const out: string[] = [];
  for (const node of nodes) {
    switch (node.type) {
      case 'paragraph':
        out.push(indent + inlineMarkdown(node.children, options));
        break;
      case 'heading':
        out.push(`${'#'.repeat(headingLevel(node.level, options.headingOffset))} ${inlineMarkdown(node.children, options)}`);
        break;
      case 'list':
        out.push(
          node.items
            .map((item, i) => {
              const marker = node.ordered ? `${i + 1}. ` : '- ';
              const lines = blockMarkdown(item, options).join('\n').split('\n');
              return indent + marker + lines.map((line, j) => (j === 0 ? line : `${indent}${' '.repeat(marker.length)}${line}`)).join('\n');
            })
            .join('\n'),
        );
        break;
      case 'table': {
        const rows = node.rows.map((row) => `| ${row.map((cell) => blockMarkdown(cell.children, options).join(' ').replace(/\n/g, ' ')).join(' | ')} |`);
        if (rows.length > 0) {
          const width = node.rows[0]?.length ?? 1;
          rows.splice(1, 0, `|${' --- |'.repeat(width)}`);
        }
        out.push(rows.join('\n'));
        break;
      }
      case 'literal':
        out.push(`\`\`\`\n${node.value.replace(/```/g, '`​``')}\n\`\`\``);
        break;
      case 'custom':
        out.push(...blockMarkdown(node.children, options, indent));
        break;
      case 'embed':
        break;
    }
  }
  return out.filter((block) => block.trim() !== '');
}

/**
 * Markdown (CommonMark with pipe tables) of a document, for editors, search indexes and AI tools. Text is escaped
 * for Markdown (backslash, backtick, `*`, `_`, brackets, `<`, `>`, `#`, `|`, `!`, `~`, and line starts that look
 * like lists or headings); literals become fenced
 * code blocks; embeds and anchors are left out; custom tags keep their content. `resolveLink` and `headingOffset`
 * apply as in HTML.
 *
 * @param document - The tree.
 * @param options - `resolveLink`, `links`, `headingOffset`.
 *
 * @example
 * ```ts
 * import { parseRichText, toMarkdown } from '@exponentialcms/richtext';
 *
 * toMarkdown(parseRichText('<section><section><header>Hi</header><paragraph>A <emphasize>b</emphasize></paragraph></section></section>'));
 * // '# Hi\n\nA *b*'
 * ```
 */
export function toMarkdown(document: RichTextDocument, options: RenderOptions = {}): string {
  return blockMarkdown(document.children, options).join('\n\n');
}
