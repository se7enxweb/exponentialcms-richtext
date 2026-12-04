// Never let one broken text break a page: fall back to the server's own rendering.
import assert from 'node:assert/strict';
import { parseRichText, toHtml, XmlParseError } from '@exponentialcms/richtext';
import { article, show } from '../_samples/documents.js';

interface RichTextField { xml: string | null; html: string | null }

function render(field: RichTextField | null): string {
  if (!field) return '';
  try {
    return toHtml(parseRichText(field.xml), { headingOffset: 1 });
  } catch (error) {
    if (!(error instanceof XmlParseError)) throw error;
    // the site's own rendering (ask for `html` together with `xml`), or nothing
    console.warn(`rich text not readable (${error.message}); using the server's HTML`);
    return field.html ?? '';
  }
}

assert.match(render({ xml: article, html: null }), /^<h2>Ten minutes of mobility<\/h2>/);
const originalWarn = console.warn;
console.warn = () => undefined;
assert.equal(render({ xml: '<section><paragraph>unclosed', html: '<p>unclosed</p>' }), '<p>unclosed</p>');
console.warn = originalWarn;
assert.equal(render({ xml: null, html: null }), '');
assert.equal(render(null), '');
show('fallbacks work');
