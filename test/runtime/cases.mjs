// Runtime cases of @exponentialcms/richtext: run by exponentialcms-ci's runtime matrix in Node.js, Bun, Deno and
// workerd. The package is pure string processing, so the cases need no server: they parse stored documents, render
// them to HTML, Markdown and text, and check that every runtime writes the same bytes, escapes the same way and
// filters the same addresses.
import {
  MAX_DEPTH,
  XmlParseError,
  decodeEntities,
  escapeHtml,
  hrefFromLinks,
  parseRichText,
  parseXml,
  safeHref,
  toHtml,
  toMarkdown,
  toText,
} from '../../dist/esm/index.js';

const NS = 'xmlns:image="http://ez.no/namespaces/ezpublish3/image/" xmlns:xhtml="http://ez.no/namespaces/ezpublish3/xhtml/" xmlns:custom="http://ez.no/namespaces/ezpublish3/custom/"';

const stored = `<?xml version="1.0" encoding="utf-8"?>
<section ${NS}><paragraph>Intro with <strong>bold</strong> &amp; <emphasize>stress</emphasize>, caf&#233; &#x1F600;.</paragraph><section><header anchor_name="top">Title &lt;1&gt;</header><paragraph><line>First line</line><line>Second line</line></paragraph><paragraph>See <link url_id="296" target="_blank">the site</link>, <link node_id="60" anchor_name="part">a node</link> and <link href="javascript:alert(1)">this</link>.</paragraph><section><header>Sub</header><paragraph><ul><li><paragraph>One</paragraph></li><li><paragraph>Two</paragraph></li></ul></paragraph><paragraph><table custom:caption="Prices"><tr><th>Item</th><th>Price</th></tr><tr><td xhtml:colspan="2"><paragraph>Free | now</paragraph></td></tr></table></paragraph><paragraph><embed view="embed" size="medium" object_id="58" /></paragraph><paragraph><literal class="code">a &lt; b</literal></paragraph><paragraph><custom name="factbox" custom:title="Note">Mind it</custom></paragraph></section></section></section>`;

const links = [
  { urlId: 296, url: 'https://exponential.earth/', href: 'https://exponential.earth/' },
  { nodeId: 60, href: '/about/company#part', anchor: 'part' },
];

/** A short, stable fingerprint of a string (FNV-1a, 32 bits), so a case can compare whole outputs across runtimes. */
const fnv = (text) => {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
};

export default [
  {
    name: 'parseRichText: the stored XML becomes the typed tree, with heading levels from the sections',
    async run({ assert }) {
      const doc = parseRichText(stored);
      assert.deepEqual(doc.children.map((b) => b.type), ['paragraph', 'heading', 'paragraph', 'paragraph', 'heading', 'list', 'table', 'embed', 'literal', 'paragraph']);
      const heading = doc.children[1];
      assert.deepEqual([heading.type, heading.level, heading.anchor, heading.children], ['heading', 1, 'top', [{ type: 'text', value: 'Title <1>' }]]);
      assert.equal(doc.children[4].level, 2);
      assert.equal(doc.children[6].caption, 'Prices');
      assert.equal(doc.children[6].rows[1][0].colspan, 2);
      assert.equal(doc.children[7].attributes.objectId, 58);
      assert.deepEqual(parseRichText(''), { type: 'document', children: [] });
      assert.deepEqual(parseRichText(null), { type: 'document', children: [] });
    },
  },
  {
    name: 'entities and characters outside the BMP decode the same everywhere',
    async run({ assert }) {
      const text = toText(parseRichText(stored));
      assert.ok(text.startsWith('Intro with bold & stress, caf\u00e9 \u{1F600}.'), text.slice(0, 60));
      assert.equal(decodeEntities('&lt;&#65;&#x42;&quot;&apos;&amp;'), '<AB"\'&');
    },
  },
  {
    name: 'toHtml: escaped text, links from `links` and the resolver, javascript: dropped, embeds and custom tags',
    async run({ assert }) {
      const html = toHtml(parseRichText(stored), {
        links,
        renderEmbed: (e) => `<figure data-object="${escapeHtml(String(e.objectId ?? ''))}"></figure>`,
        headingOffset: 1,
      });
      assert.ok(html.includes('<h2 id="top">Title &lt;1&gt;</h2>'), html);
      assert.ok(html.includes('<h3>Sub</h3>'), html);
      assert.ok(html.includes('href="https://exponential.earth/"'), html);
      assert.ok(html.includes('href="/about/company#part"'), html);
      assert.ok(!/javascript:/i.test(html), 'javascript: reached the HTML');
      assert.ok(html.includes('<figure data-object="58"></figure>'), html);
      assert.ok(html.includes('data-custom="factbox"'), html);
      assert.ok(html.includes('a &lt; b'), html);
      assert.equal(toHtml(parseRichText(stored), { links }), toHtml(parseRichText(stored), { links }), 'not deterministic');
    },
  },
  {
    name: 'safeHref: the same addresses pass and fail in every runtime, control characters included',
    async run({ assert }) {
      for (const ok of ['https://example.com/a?b=1#c', 'http://example.com', 'mailto:info@example.com', 'tel:+4930123', '/path', '#anchor', 'relative/path']) {
        assert.ok(safeHref(ok) !== null, `refused ${ok}`);
      }
      for (const bad of ['javascript:alert(1)', 'JaVaScRiPt:alert(1)', 'java\tscript:alert(1)', '\u0000javascript:alert(1)', ' javascript:alert(1)', 'data:text/html,<script>alert(1)</script>', 'vbscript:msgbox(1)']) {
        const result = safeHref(bad);
        assert.ok(result === null || !/script|data:/i.test(result), `let ${JSON.stringify(bad)} through as ${JSON.stringify(result)}`);
      }
      assert.equal(escapeHtml('<a href="x">\'&\'</a>'), '&lt;a href=&quot;x&quot;&gt;&#39;&amp;&#39;&lt;/a&gt;');
    },
  },
  {
    name: 'hostile markup in text and attributes never breaks out of its element',
    async run({ assert }) {
      const xml = `<section ${NS}><paragraph>&lt;script&gt;alert(1)&lt;/script&gt;<link href="https://e.com/&quot; onmouseover=&quot;x">t</link><custom name="x&quot; onclick=&quot;y">z</custom></paragraph></section>`;
      const html = toHtml(parseRichText(xml));
      assert.ok(!html.includes('<script'), html);
      // read the output back: each element keeps exactly the attributes the renderer writes, the rest stayed text
      const elements = [];
      const walk = (node) => {
        if (node.type !== 'element') return;
        elements.push(node);
        node.children.forEach(walk);
      };
      walk(parseXml(`<div>${html}</div>`));
      const a = elements.find((e) => e.name === 'a');
      const span = elements.find((e) => e.name === 'span');
      assert.deepEqual(Object.keys(a.attributes), ['href'], JSON.stringify(a.attributes));
      assert.equal(a.attributes.href, 'https://e.com/" onmouseover="x');
      assert.deepEqual(Object.keys(span.attributes), ['data-custom'], JSON.stringify(span.attributes));
    },
  },
  {
    name: 'toMarkdown and toText: the same bytes in every runtime',
    async run({ assert }) {
      const doc = parseRichText(stored);
      const md = toMarkdown(doc, { links });
      assert.ok(md.includes('**bold**'), md);
      assert.ok(md.includes('[the site](https://exponential.earth/)'), md);
      assert.ok(md.includes('| Item | Price |'), md);
      assert.ok(md.includes('Free \\| now'), md);
      const text = toText(doc);
      assert.ok(text.includes('Title <1>') && text.includes('First line\nSecond line'), text);
      // the fingerprints were taken in Node.js; every runtime must write exactly these bytes
      assert.deepEqual({ html: fnv(toHtml(doc, { links })), md: fnv(md), text: fnv(text) }, EXPECTED);
    },
  },
  {
    name: 'round trip: the text of a rendered tree survives parse, HTML, parse of that HTML as XML, text',
    async run({ assert }) {
      const doc = parseRichText(stored);
      const html = toHtml(doc);
      const reparsed = parseXml(`<div>${html}</div>`);
      const collect = (node) => (node.type === 'text' ? node.value : (node.children ?? []).map(collect).join(''));
      const words = collect(reparsed).replace(/\s+/g, ' ');
      for (const piece of ['Intro with bold & stress', 'Title <1>', 'the site', 'Free | now', 'a < b', 'Mind it']) {
        assert.ok(words.includes(piece), `lost ${JSON.stringify(piece)} in ${words}`);
      }
      assert.equal(hrefFromLinks({ nodeId: 60, anchor: 'part' }, links), '/about/company');
      assert.equal(hrefFromLinks({ nodeId: 99 }, links), undefined);
    },
  },
  {
    name: 'the XML reader refuses DTDs and deep nesting with XmlParseError, without exhausting the stack',
    async run({ assert }) {
      await assert.rejects(async () => parseXml('<!DOCTYPE x [<!ENTITY e SYSTEM "file:///etc/passwd">]><x>&e;</x>'), (e) => e instanceof XmlParseError);
      const deep = '<a>'.repeat(MAX_DEPTH + 1) + '</a>'.repeat(MAX_DEPTH + 1);
      const error = await assert.rejects(async () => parseXml(deep), (e) => e instanceof XmlParseError);
      assert.ok(typeof error.position === 'number', 'no position');
      const huge = '<a>'.repeat(100000);
      await assert.rejects(async () => parseXml(huge), (e) => e instanceof XmlParseError);
      assert.ok(parseXml('<a>'.repeat(MAX_DEPTH) + '</a>'.repeat(MAX_DEPTH)), 'the limit itself is refused');
    },
  },
];

const EXPECTED = { html: '10ce0370', md: '4c2f5dd6', text: '39f14639' };
