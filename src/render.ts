/**
 * Renders the tree to HTML, plain text or Markdown. Every text and attribute is escaped; addresses are kept only
 * with a safe scheme (http, https, mailto, tel, a path or an anchor). Links that point into the site (url_id,
 * node_id, object_id) and embeds need a resolver of yours: without one a link keeps its text, an embed is left out.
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
  /** HTML of an embedded object (already escaped by you); null: nothing. */
  renderEmbed?: (attributes: EmbedAttributes, inline: boolean) => string | null | undefined;
  /** HTML of a custom tag (its children rendered); default: a div or span with data-custom="<name>". */
  renderCustom?: (name: string, attributes: Record<string, string>, childrenHtml: string, inline: boolean) => string;
  /** Added to every heading level (1: h1 becomes h2), at most h6. */
  headingOffset?: number;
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
  const resolved = options.resolveLink ? options.resolveLink(attributes) : undefined;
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
          const level = Math.min(6, Math.max(1, node.level + (options.headingOffset ?? 0)));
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
        out.push(`${'#'.repeat(Math.min(6, Math.max(1, node.level + (options.headingOffset ?? 0))))} ${inlineMarkdown(node.children, options)}`);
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
 * @param options - `resolveLink`, `headingOffset`.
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
