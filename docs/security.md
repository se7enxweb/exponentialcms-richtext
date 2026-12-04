# Security

**What this is.** The security model of `@exponentialcms/richtext`: what it guarantees about its output, what it
refuses to read, and what remains your job (callbacks, your own renderers). **When to use it.** Before rendering rich
text into pages, and in every review of a `renderEmbed`, `renderCustom` or custom renderer.

Quick example, the one rule for callbacks:

```ts
import { escapeHtml, parseRichText, toHtml } from '@exponentialcms/richtext';

const html = toHtml(parseRichText(xml), {
  // you return HTML: escape every value you put into it
  renderEmbed: (embed) => `<figure class="${escapeHtml(embed.size ?? '')}"></figure>`,
});
```

## Threat model

Rich text is written by editors, but also by imports, migrations, API clients with `graphql:write`, and anyone who
compromised an editor account. Treat the stored XML as **untrusted input**. The goals:

1. no script runs because of a stored text (no XSS);
2. no link leads to a dangerous scheme;
3. no input makes the parser fetch anything, read files, or exhaust memory or stack through nesting;
4. no text can break out of its element or attribute.

## What the package guarantees

| Guarantee | How |
|---|---|
| every text is escaped in HTML | `escapeHtml` on every text node: `& < > " '` |
| every attribute value written is escaped | the same, inside double quotes |
| only a fixed set of elements is written | `p`, `h1`-`h6`, `strong`, `em`, `a`, `br`, `ul`, `ol`, `li`, `table`, `caption`, `tbody`, `tr`, `th`, `td`, `pre`, `div`/`span` (only with `data-custom`) |
| only a fixed set of attributes is written | `href`, `target` (`_blank` only), `rel`, `title`, `id`, `class` (`text-left/right/center/justify` only), `colspan`, `rowspan`, `data-custom` |
| no event handlers, no `style`, no stored `class` | stored attributes are never copied to the output |
| link addresses are filtered | `safeHref`: only `http:`, `https:`, `mailto:`, `tel:` and addresses without a scheme; schemes hidden by whitespace or control characters are found; `//host`, `\\host`, `\/host` are refused |
| your resolver cannot bypass the filter | its result passes `safeHref` too |
| new windows cannot script the opener | `target="_blank"` always with `rel="noopener noreferrer"` |
| Markdown output cannot turn text into markup | Markdown syntax characters and list-like line starts are escaped; literal fences are broken |
| the XML reader is safe | no DTD, no entity declarations, no external entities (no XXE), unknown entities not expanded, nesting limited to 256, attribute objects without a prototype (`__proto__` is just a name) |

## What remains your job

### Callbacks return raw HTML

`renderEmbed` and `renderCustom` return strings inserted **as they are**. Every value from the tree that you put in
(sizes, captions, `custom:` attributes, names) must go through `escapeHtml`, inside quoted attributes. `childrenHtml`
of `renderCustom` is already safe; do not escape it again.

```ts
import { escapeHtml, type EmbedAttributes } from '@exponentialcms/richtext';

// wrong: a caption with a quote breaks out of the attribute
// (embed) => `<img alt="${embed.raw['custom:caption']}">`

// right
const renderEmbed = (embed: EmbedAttributes): string => `<img alt="${escapeHtml(embed.raw['custom:caption'] ?? '')}">`;
```

Do not put tree values into `<script>`, `style` attributes, `on*` attributes, or unquoted attributes: escaping is not
enough there.

### Addresses you build

Values like `embed.size` or `embed.view` come from the stored text. Do not build URLs from them without checking them
against the values you expect (an allow-list of image aliases):

```ts
const ALIASES = new Set(['small', 'medium', 'large']);
const alias = (size: string | undefined): string => (size && ALIASES.has(size) ? size : 'medium');
```

### Your own renderer

If you render the tree yourself (components), you take over: run `href`s through `safeHref`, never insert tree text
as HTML, and let your framework escape.

### Markdown consumers

`toMarkdown` output is safe as Markdown text. A Markdown renderer that allows raw HTML would still only see escaped
`\<` sequences from text. Configure your Markdown renderer to disallow raw HTML anyway, since other content may
reach it.

### Plain text is not HTML

`toText` output is unescaped. Escape it (or set it as text) before it goes into a page.

### Input size

The package sets no size limit. Text from the CMS is bounded by the CMS; text from strangers should be limited by you
before parsing (a few hundred kilobytes is generous for any article).

### Links that reveal content

Stored ids can point to content the reader may not see. See [authentication.md](authentication.md#links-and-embeds-can-name-content-the-reader-may-not-see).

## Content Security Policy

The built-in HTML contains no inline scripts or styles, so it works under a strict CSP (`script-src 'self'`,
`style-src 'self'`), unless your callbacks add inline code.

## Reporting a vulnerability

Report security problems privately to the maintainers (the repository's security policy on GitHub, or
info@se7enx.com), not in a public issue. Include the package version and a minimal stored XML that shows it.
