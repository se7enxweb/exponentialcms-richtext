/**
 * Sample stored rich texts for the examples: the XML Exponential keeps for an ezxmltext field and answers as
 * `RichText.xml` in GraphQL. They stand in for a server (this package never talks to one): replace them with the
 * `xml` of your own query.
 *
 *   { node(urlAlias: "about") { ... on ng_article { body { xml } } } }
 */

/** The namespaces every stored document declares on its root section. */
export const NS =
  'xmlns:image="http://ez.no/namespaces/ezpublish3/image/" xmlns:xhtml="http://ez.no/namespaces/ezpublish3/xhtml/" xmlns:custom="http://ez.no/namespaces/ezpublish3/custom/"';

/** A short article: a heading, two paragraphs, bold and emphasis. */
export const article = `<?xml version="1.0" encoding="utf-8"?>
<section ${NS}><section><header>Ten minutes of mobility</header><paragraph>Start with your <strong>neck</strong>, then your <emphasize>shoulders</emphasize>.</paragraph><paragraph>Breathe out &amp; relax.</paragraph></section></section>`;

/** Links of every kind: an address, the URL table, a node, an object, an anchor, a new window, an unsafe one. */
export const links = `<?xml version="1.0" encoding="utf-8"?>
<section ${NS}><paragraph>See <link href="https://www.example.com/">our site</link>, <link url_id="296" target="_blank">the shop</link>, <link node_id="60" anchor_name="prices">the prices</link>, <link object_id="58" xhtml:title="About us">about us</link>, <link href="mailto:info@example.com">mail</link> and <link href="javascript:alert(1)">this</link>.<anchor name="end" /></paragraph></section>`;

/** Embedded objects: a block image and an inline embed. */
export const embeds = `<?xml version="1.0" encoding="utf-8"?>
<section ${NS}><paragraph>Before the image.</paragraph><paragraph><embed view="embed" size="medium" align="right" object_id="312" custom:caption="The harbour" /></paragraph><paragraph>An icon <embed-inline view="embed-inline" size="small" node_id="868" /> in the text.</paragraph></section>`;

/** Custom tags: a block factbox (holds paragraphs) and an inline underline. */
export const customTags = `<?xml version="1.0" encoding="utf-8"?>
<section ${NS}><paragraph>Read this<custom name="factbox" custom:title="Did you know?"><paragraph>Water is <strong>wet</strong>.</paragraph></custom>and <custom name="underline">this</custom>.</paragraph></section>`;

/** Nested sections give heading levels; a level attribute wins; anchors become ids. */
export const headings = `<?xml version="1.0" encoding="utf-8"?>
<section ${NS}><section><header anchor_name="intro">Intro</header><section><header>Details</header><section><header>Fine print</header></section></section></section><section><header level="4">Set by hand</header></section></section>`;

/** A list, a table with a header row, a spanning cell and a caption, a literal, and lines. */
export const structures = `<?xml version="1.0" encoding="utf-8"?>
<section ${NS}><paragraph><line>Line one</line><line>Line two</line></paragraph><paragraph><ol><li><paragraph>First</paragraph></li><li><paragraph>Second</paragraph><ul><li><paragraph>Nested</paragraph></li></ul></li></ol></paragraph><paragraph><table custom:caption="Opening hours"><tr><th>Day</th><th>Hours</th></tr><tr><td><paragraph>Monday</paragraph></td><td><paragraph>9 to 17</paragraph></td></tr><tr><td xhtml:colspan="2"><paragraph>Closed on holidays</paragraph></td></tr></table></paragraph><paragraph><literal class="code">if (a &lt; b) { return; }</literal></paragraph></section>`;

/** Text that only looks dangerous: markup and Markdown syntax inside text must stay text. */
export const tricky = `<?xml version="1.0" encoding="utf-8"?>
<section ${NS}><paragraph>&lt;script&gt;alert(1)&lt;/script&gt; and *stars* and [brackets](x)</paragraph><paragraph>- not a list</paragraph><paragraph>1. not a number</paragraph></section>`;

/** Prints unless the examples runner asked for quiet output. */
export function show(...values: unknown[]): void {
  if (process.env['EXAMPLES_QUIET'] !== '1') console.log(...values);
}
