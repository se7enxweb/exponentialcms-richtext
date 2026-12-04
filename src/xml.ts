/**
 * A small XML reader for the stored rich text of Exponential (ezxmltext): elements with attributes (namespaced names
 * such as custom:size kept as they are), text, the five predefined entities and character references, CDATA,
 * comments and processing instructions skipped. No DTD, no external entities: nothing is ever fetched.
 */

/**
 * An element of the XML reader: its `name` as written (namespaced names such as `custom:size` kept whole), its
 * `attributes` (values decoded, in an object without a prototype, so `__proto__` is an ordinary attribute) and its
 * `children`.
 *
 * @example
 * ```ts
 * import { parseXml, type XmlElement } from '@exponentialcms/richtext';
 *
 * const root: XmlElement = parseXml('<paragraph align="center">Hi</paragraph>');
 * root.name;                  // 'paragraph'
 * root.attributes['align'];   // 'center'
 * root.children;              // [{ type: 'text', value: 'Hi' }]
 * ```
 */
export interface XmlElement {
  type: 'element';
  name: string;
  attributes: Record<string, string>;
  children: XmlNode[];
}

/**
 * A text node of the XML reader: entities and character references already decoded, CDATA included as text.
 * Adjacent text (text, CDATA, text around a comment) is merged into one node.
 *
 * @example
 * ```ts
 * import { parseXml, type XmlText } from '@exponentialcms/richtext';
 *
 * const text = parseXml('<p>a &amp; <![CDATA[<b>]]></p>').children[0] as XmlText;
 * text.value; // 'a & <b>'
 * ```
 */
export interface XmlText {
  type: 'text';
  value: string;
}

/**
 * A node of the XML reader: an element or a text.
 *
 * @example
 * ```ts
 * import { parseXml, type XmlNode } from '@exponentialcms/richtext';
 *
 * function textOf(node: XmlNode): string {
 *   return node.type === 'text' ? node.value : node.children.map(textOf).join('');
 * }
 * textOf(parseXml('<p>One <strong>two</strong></p>')); // 'One two'
 * ```
 */
export type XmlNode = XmlElement | XmlText;

/**
 * Thrown by {@link parseXml} (and so by `parseRichText`) for a text it does not read: a tag that is not closed or
 * does not match, an unquoted or unclosed attribute, a DTD or `<!` declaration, an unclosed comment, CDATA or
 * processing instruction, nesting deeper than {@link MAX_DEPTH}, or not exactly one root element. `position` is the
 * character offset where reading stopped; the message ends with `at <position>`.
 *
 * @example
 * ```ts
 * import { parseRichText, XmlParseError } from '@exponentialcms/richtext';
 *
 * try {
 *   parseRichText('<section><paragraph>open');
 * } catch (error) {
 *   if (error instanceof XmlParseError) console.warn('broken rich text at', error.position, error.message);
 * }
 * ```
 */
export class XmlParseError extends Error {
  readonly position: number;

  constructor(message: string, position: number) {
    super(`${message} at ${position}`);
    this.name = 'XmlParseError';
    this.position = position;
  }
}

const NAMED: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };

/**
 * Decodes the five predefined XML entities (`&amp; &lt; &gt; &quot; &apos;`) and decimal or hexadecimal character
 * references. Anything else (an unknown name such as `&nbsp;`, a reference to 0 or beyond U+10FFFF) is left as written.
 *
 * @param text - Text with entities.
 *
 * @example
 * ```ts
 * import { decodeEntities } from '@exponentialcms/richtext';
 *
 * decodeEntities('a &lt; b &amp;&amp; c');  // 'a < b && c'
 * decodeEntities('&#65;&#x42;');             // 'AB'
 * decodeEntities('&nbsp;&#0;');              // '&nbsp;&#0;' (left as written)
 * ```
 */
export function decodeEntities(text: string): string {
  return text.replace(/&(#x[0-9a-fA-F]+|#[0-9]+|[a-zA-Z]+);/g, (whole, ref: string) => {
    if (ref.startsWith('#x')) {
      const code = parseInt(ref.slice(2), 16);
      return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : whole;
    }
    if (ref.startsWith('#')) {
      const code = parseInt(ref.slice(1), 10);
      return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : whole;
    }
    return NAMED[ref] ?? whole;
  });
}

const NAME = /^[A-Za-z_][\w.:-]*/;

/**
 * The deepest element nesting the XML reader accepts: 256. The tree and the renderers recurse, so a hostile
 * document cannot exhaust the stack; a deeper document throws {@link XmlParseError}.
 *
 * @example
 * ```ts
 * import { MAX_DEPTH, parseXml, XmlParseError } from '@exponentialcms/richtext';
 *
 * const tooDeep = '<a>'.repeat(MAX_DEPTH + 10) + '</a>'.repeat(MAX_DEPTH + 10);
 * try {
 *   parseXml(tooDeep);
 * } catch (error) {
 *   console.log(error instanceof XmlParseError); // true
 * }
 * ```
 */
export const MAX_DEPTH = 256;

/**
 * Parses an XML document, or a fragment with one root, and returns the root element. A small reader made for the
 * stored rich text: elements, attributes (single or double quotes), text, the five entities and character
 * references, CDATA as text; comments and processing instructions (`<?xml ...?>`) are skipped. It reads no DTD and no
 * external entity, so it never fetches anything. Whitespace between elements is kept as text nodes.
 *
 * @param xml - The XML text.
 * @returns The single root element.
 * @throws XmlParseError for anything it does not read (see {@link XmlParseError}).
 *
 * @example
 * ```ts
 * import { parseXml } from '@exponentialcms/richtext';
 *
 * const root = parseXml('<?xml version="1.0"?><section><paragraph>Hi</paragraph></section>');
 * root.name;                     // 'section'
 * root.children[0]?.type;        // 'element'
 * ```
 */
export function parseXml(xml: string): XmlElement {
  const root: XmlElement = { type: 'element', name: '#document', attributes: {}, children: [] };
  const stack: XmlElement[] = [root];
  let i = 0;
  const top = (): XmlElement => stack[stack.length - 1] as XmlElement;
  const text = (value: string): void => {
    if (value === '') {
      return;
    }
    const children = top().children;
    const last = children[children.length - 1];
    if (last && last.type === 'text') {
      last.value += value;
    } else {
      children.push({ type: 'text', value });
    }
  };
  while (i < xml.length) {
    const lt = xml.indexOf('<', i);
    if (lt < 0) {
      text(decodeEntities(xml.slice(i)));
      break;
    }
    text(decodeEntities(xml.slice(i, lt)));
    if (xml.startsWith('<!--', lt)) {
      const end = xml.indexOf('-->', lt + 4);
      if (end < 0) throw new XmlParseError('unclosed comment', lt);
      i = end + 3;
    } else if (xml.startsWith('<![CDATA[', lt)) {
      const end = xml.indexOf(']]>', lt + 9);
      if (end < 0) throw new XmlParseError('unclosed CDATA', lt);
      text(xml.slice(lt + 9, end));
      i = end + 3;
    } else if (xml.startsWith('<?', lt)) {
      const end = xml.indexOf('?>', lt + 2);
      if (end < 0) throw new XmlParseError('unclosed processing instruction', lt);
      i = end + 2;
    } else if (xml.startsWith('<!', lt)) {
      throw new XmlParseError('a DTD or declaration is not read', lt);
    } else if (xml.startsWith('</', lt)) {
      const end = xml.indexOf('>', lt);
      if (end < 0) throw new XmlParseError('unclosed end tag', lt);
      const name = xml.slice(lt + 2, end).trim();
      const open = stack.pop();
      if (!open || open === root || open.name !== name) {
        throw new XmlParseError(`end tag </${name}> does not match <${open?.name ?? ''}>`, lt);
      }
      i = end + 1;
    } else {
      let j = lt + 1;
      const nameMatch = NAME.exec(xml.slice(j));
      if (!nameMatch) throw new XmlParseError('not a tag name', lt);
      // no prototype: an attribute named __proto__ is an attribute like any other
      const element: XmlElement = { type: 'element', name: nameMatch[0], attributes: Object.create(null) as Record<string, string>, children: [] };
      j += nameMatch[0].length;
      for (;;) {
        while (j < xml.length && /\s/.test(xml.charAt(j))) j++;
        if (xml.startsWith('/>', j)) {
          top().children.push(element);
          i = j + 2;
          break;
        }
        if (xml.charAt(j) === '>') {
          top().children.push(element);
          if (stack.length > MAX_DEPTH) {
            throw new XmlParseError(`nested deeper than ${MAX_DEPTH} elements`, lt);
          }
          stack.push(element);
          i = j + 1;
          break;
        }
        const attr = NAME.exec(xml.slice(j));
        if (!attr) throw new XmlParseError('not an attribute', j);
        j += attr[0].length;
        while (/\s/.test(xml.charAt(j))) j++;
        if (xml.charAt(j) !== '=') throw new XmlParseError('an attribute without a value', j);
        j++;
        while (/\s/.test(xml.charAt(j))) j++;
        const quote = xml.charAt(j);
        if (quote !== '"' && quote !== "'") throw new XmlParseError('an unquoted attribute', j);
        const close = xml.indexOf(quote, j + 1);
        if (close < 0) throw new XmlParseError('an unclosed attribute', j);
        element.attributes[attr[0]] = decodeEntities(xml.slice(j + 1, close));
        j = close + 1;
      }
    }
  }
  if (stack.length > 1) {
    throw new XmlParseError(`<${top().name}> is not closed`, xml.length);
  }
  const elements = root.children.filter((c): c is XmlElement => c.type === 'element');
  if (elements.length !== 1) {
    throw new XmlParseError('a document has exactly one root element', 0);
  }
  return elements[0] as XmlElement;
}
