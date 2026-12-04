# Authentication

**What this is.** Why `@exponentialcms/richtext` needs no credentials, and what governs the XML you give it. **When to
use it.** Wondering where keys go, or why a link or embed shows content a visitor should not see.

Quick example: the package never sends a request, so there is nothing to sign in:

```ts
import { parseRichText, toHtml } from '@exponentialcms/richtext';

const html = toHtml(parseRichText(xml)); // pure function: no network, no keys
```

## Where credentials matter

The XML comes from your GraphQL request, and **that** request decides what you get:

| Step | Who checks rights |
|---|---|
| fetching `RichText.xml` | the server, with the policies of the user your request runs as (anonymous, an API key, an OAuth token) |
| rendering it | nobody: this package renders whatever XML it is given |
| loading embedded objects and link targets | the server again, in your second query, for the same user |

So: fetch the XML with the credentials of whoever will read the page. Signing in, keys, scopes and OAuth are covered
in `@exponentialcms/client`'s documentation and in [exponential-background.md](exponential-background.md#signing-in-anonymous-keys-tokens).

## Links and embeds can name content the reader may not see

A rich text stores ids (`node_id`, `object_id`, `url_id`). The server does **not** filter them by the reader's rights
when it answers `xml`: an editor may have linked or embedded content that the anonymous visitor may not read.

- In `resolveLink`, turning an id into an address reveals at most that an id exists. If even that matters, resolve
  only ids you have loaded (and the server answered) for the same user, and return `null` for the rest.
- In `renderEmbed`, render only objects your second query returned. The server answers unreadable content as `null`,
  so render nothing for it.

```ts
import { parseRichText, toHtml } from '@exponentialcms/richtext';

declare const readable: Map<number, string>; // objectId -> address, from a query made as the reader
const html = toHtml(parseRichText(xml), {
  resolveLink: (link) => (link.objectId !== undefined ? (readable.get(link.objectId) ?? null) : undefined),
});
```

## Drafts

The XML of a draft (`preview(token:)`, `content(id:, version:)`) renders the same way. Make the page private (no
shared cache): see [caching.md](caching.md#drafts).
