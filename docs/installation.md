# Installation

**What this is.** How to add `@exponentialcms/richtext` to a project with each package manager and runtime. **When to
use it.** Setting up a project.

Quick example:

```bash
npm install @exponentialcms/richtext
```

## Package managers

| Tool | Command |
|---|---|
| npm | `npm install @exponentialcms/richtext` |
| pnpm | `pnpm add @exponentialcms/richtext` |
| Yarn | `yarn add @exponentialcms/richtext` |
| Bun | `bun add @exponentialcms/richtext` |
| Deno | `deno add npm:@exponentialcms/richtext`, or import `npm:@exponentialcms/richtext` directly |

The package has **no runtime dependencies** and needs no other `@exponentialcms/*` package. To fetch the XML from a
site you will usually also install `@exponentialcms/client`, but any GraphQL client works.

### From GitHub

To try a commit that is not released, install from GitHub. The package builds itself on install (`prepare`):

```bash
npm install github:se7enxweb/exponentialcms-richtext
pnpm add github:se7enxweb/exponentialcms-richtext
yarn add @exponentialcms/richtext@github:se7enxweb/exponentialcms-richtext
bun add github:se7enxweb/exponentialcms-richtext
```

Pin a commit for reproducible builds: `github:se7enxweb/exponentialcms-richtext#<commit>`.

## Runtimes

| Runtime | Version | Tested in CI | Notes |
|---|---|---|---|
| Node.js | 20, 22, 24 | yes, every push | unit tests, docs, examples; runtime cases on 22 |
| Bun | 1.x | yes, every push | the runtime cases (test/runtime/cases.mjs) |
| Deno | 2.x | yes, every push | the runtime cases; `import { parseRichText } from 'npm:@exponentialcms/richtext'` |
| Cloudflare Workers (workerd) | current | yes, every push | the runtime cases, through Miniflare |
| Vercel / Netlify edge, Deno Deploy | current | no | no Node API, no `DOMParser` needed |
| Browsers | current Chrome, Edge, Firefox, Safari | no | |
| React Native / Expo | current | no | |

The runtime cases parse, render and escape the same sample documents in each runtime and compare the output. "No"
means: the package is pure string processing with no platform API at all (not even `fetch` or `DOMParser`), so it
runs wherever modern JavaScript (ES2022) runs, but CI does not run there. Report a problem as a bug.

## Module formats

| Import | Resolves to |
|---|---|
| `import { parseRichText } from '@exponentialcms/richtext'` | `dist/esm/index.js` with types |
| `const { parseRichText } = require('@exponentialcms/richtext')` | `dist/cjs/index.js` with types |

`sideEffects: false`: a bundle that imports only `toText` and `parseRichText` leaves out the HTML and Markdown
renderers.

## TypeScript

The types work with `moduleResolution` `node16`, `nodenext` or `bundler`, with `strict` on. The tree types are
discriminated unions, so `switch (node.type)` narrows each case.

## Checking the installation

```bash
node --input-type=module -e "import('@exponentialcms/richtext').then(m => console.log(m.toText(m.parseRichText('<section><paragraph>ok</paragraph></section>'))))"
# ok
```
