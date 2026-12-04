# SSR, SSG, the edge and components

**What this is.** Where to run `@exponentialcms/richtext` (server, build, edge, browser) and how to render the tree
with UI components instead of HTML strings. **When to use it.** Choosing where rendering happens in your framework.

Quick example, parse on the server, send the tree, render anywhere:

```ts
import { parseRichText, type RichTextDocument } from '@exponentialcms/richtext';

// server: a loader or a server component
const tree: RichTextDocument = parseRichText(article.body.xml);
const payload = JSON.stringify(tree); // plain data, safe to send to the browser
```

## Where it runs

| Where | Works | Notes |
|---|---|---|
| server rendering (Node, Bun, Deno) | yes | parse and render per request, or cache the output ([caching.md](caching.md)) |
| static builds (SSG) | yes | render at build time; a broken text should fail the build ([errors.md](errors.md)) |
| edge runtimes (Workers, edge functions) | yes | no Node API, no `DOMParser`; small bundle |
| browsers | yes | about the size of a small library; prefer sending HTML or the tree from the server |
| React Native | yes | render the tree to native components |

The package is pure functions over strings: no I/O, no timers, no globals. That makes it safe in any of these.

## Server rendering

```ts
import { parseRichText, toHtml } from '@exponentialcms/richtext';

export function articleBody(stored: string | null): string {
  return toHtml(parseRichText(stored), {
    headingOffset: 1,
    resolveLink: (link) => (link.nodeId !== undefined ? `/node/${link.nodeId}` : undefined),
  });
}
```

Insert the result as HTML in your template (`dangerouslySetInnerHTML`, `v-html`, `{@html}`, `set:html`). That is safe
**for the package's own output**, which escapes all text and filters addresses. It is only as safe as your
`renderEmbed` and `renderCustom` if you pass them: escape everything they write. See [security.md](security.md).

## Static builds

Render every text at build time and fail loudly on broken input:

```ts
import { parseRichText, toHtml, XmlParseError } from '@exponentialcms/richtext';

export function renderOrFail(contentId: number, stored: string | null): string {
  try {
    return toHtml(parseRichText(stored));
  } catch (error) {
    if (error instanceof XmlParseError) throw new Error(`content ${contentId}: rich text unreadable at ${error.position}`);
    throw error;
  }
}
```

## The edge

Nothing special: import and call. A Worker that renders a text from a KV-cached answer:

```ts
import { parseRichText, toHtml } from '@exponentialcms/richtext';

interface Env { ANSWERS: { get(key: string): Promise<string | null> } }

export default {
  async fetch(incoming: Request, env: Env): Promise<Response> {
    const stored = await env.ANSWERS.get(new URL(incoming.url).pathname);
    return new Response(toHtml(parseRichText(stored)), { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
  },
};
```

## Components

For React, Vue, Svelte, Solid or native views, render the tree to components instead of a string. Your framework
then escapes text and attributes, and links and embeds become your own components. The pattern is a `switch` per
node type; a complete framework-neutral sketch is in [renderers.md](renderers.md#writing-your-own-renderer). Keep two
rules of the built-in renderer:

1. run every link address through `safeHref` (your framework does **not** filter `javascript:` in `href`);
2. never insert a tree text as raw HTML.

A React-flavored inline renderer, typed but framework-free here:

```ts
import { safeHref, type Inline } from '@exponentialcms/richtext';

type Node = string | { type: string; props: Record<string, unknown>; children: Node[] };
const h = (type: string, props: Record<string, unknown>, ...children: Node[]): Node => ({ type, props, children });

export function renderInline(nodes: Inline[], resolve: (nodeId: number) => string): Node[] {
  return nodes.map((node): Node => {
    switch (node.type) {
      case 'text': return node.value;
      case 'strong': return h('strong', {}, ...renderInline(node.children, resolve));
      case 'emphasis': return h('em', {}, ...renderInline(node.children, resolve));
      case 'break': return h('br', {});
      case 'anchor': return h('a', { id: node.name });
      case 'link': {
        const href = safeHref(node.attributes.nodeId !== undefined ? resolve(node.attributes.nodeId) : node.attributes.href);
        const children = renderInline(node.children, resolve);
        return href === null ? h('span', {}, ...children) : h('a', { href }, ...children);
      }
      case 'embed': return h('Embed', { objectId: node.attributes.objectId, inline: true });
      case 'custom': return h('CustomTag', { name: node.name, attributes: node.attributes }, ...renderInline(node.children, resolve));
    }
  });
}
```

Framework packages of this SDK (`@exponentialcms/react`, `@exponentialcms/vue` and others) provide ready components
built on this tree; see their documentation.

## Where to parse

| Option | Pros | Cons |
|---|---|---|
| parse and render to HTML on the server | smallest client, fastest first paint | links and embeds fixed at render time |
| parse on the server, send the tree, render with components on the client | interactive embeds, your components | the tree is larger than the HTML |
| send the XML, parse in the browser | nothing on the server | parsing on every device; the package in the bundle |
