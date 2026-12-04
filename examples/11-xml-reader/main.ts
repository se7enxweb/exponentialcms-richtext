// The XML reader on its own: elements, attributes, text, entities, CDATA, and its errors.
import assert from 'node:assert/strict';
import { decodeEntities, parseXml, XmlParseError, type XmlElement, type XmlNode, type XmlText } from '@exponentialcms/richtext';
import { NS, show } from '../_samples/documents.js';

const root: XmlElement = parseXml(`<?xml version="1.0" encoding="utf-8"?><!-- stored --><section ${NS}><paragraph align='center'>A &amp; B <![CDATA[<raw>]]></paragraph><custom name="factbox" custom:title="T" /></section>`);
assert.equal(root.name, 'section');
assert.equal(root.attributes['xmlns:custom'], 'http://ez.no/namespaces/ezpublish3/custom/');
const paragraph = root.children[0] as XmlElement;
assert.equal(paragraph.attributes['align'], 'center');
const text = paragraph.children[0] as XmlText;
assert.equal(text.value, 'A & B <raw>', 'text, entities and CDATA merge into one node');
const custom = root.children[1] as XmlElement;
assert.deepEqual({ ...custom.attributes }, { name: 'factbox', 'custom:title': 'T' });

// walk any XML node
const count = (node: XmlNode): number => (node.type === 'text' ? 0 : 1 + node.children.reduce((n, c) => n + count(c), 0));
assert.equal(count(root), 3);

assert.equal(decodeEntities('&lt;&#x263A;&#9731;&apos;&unknown;'), '<☺☃\'&unknown;');

// every refusal carries the position where reading stopped
const broken: string[] = ['<a><b></a>', '<a>', '<a x=1/>', '<a x="1/>', '<!DOCTYPE a><a/>', '<a/><b/>', '', '<a><!-- open</a>', '<a b></a>'];
for (const source of broken) {
  assert.throws(() => parseXml(source), (error: unknown) => {
    assert.ok(error instanceof XmlParseError);
    assert.equal(typeof error.position, 'number');
    show(JSON.stringify(source), '->', error.message);
    return true;
  });
}
