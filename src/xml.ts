/**
 * A small XML reader for the stored rich text of Exponential (ezxmltext): elements with attributes (namespaced names
 * such as custom:size kept as they are), text, the five predefined entities and character references, CDATA,
 * comments and processing instructions skipped. No DTD, no external entities: nothing is ever fetched.
 */

export interface XmlElement {
  type: 'element';
  name: string;
  attributes: Record<string, string>;
  children: XmlNode[];
}

export interface XmlText {
  type: 'text';
  value: string;
}

export type XmlNode = XmlElement | XmlText;

export class XmlParseError extends Error {
  readonly position: number;

  constructor(message: string, position: number) {
    super(`${message} at ${position}`);
    this.name = 'XmlParseError';
    this.position = position;
  }
}

const NAMED: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };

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

/** The deepest nesting read: the tree and its renderers recurse, so a hostile document cannot exhaust the stack. */
export const MAX_DEPTH = 256;

/** Parses a document (or a fragment with one root); returns the root element. */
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
