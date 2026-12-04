// The tree is typed plain data: walk it for an outline, a word count, a renderer of your own.
import assert from 'node:assert/strict';
import { parseRichText, type Block, type Inline, type RichTextDocument, type TableCell } from '@exponentialcms/richtext';
import { headings, show, structures } from '../_samples/documents.js';

function inlineText(nodes: Inline[]): string {
  return nodes
    .map((node) => {
      switch (node.type) {
        case 'text': return node.value;
        case 'break': return ' ';
        case 'anchor': case 'embed': return '';
        default: return inlineText(node.children);
      }
    })
    .join('');
}

// an outline of the headings
function outline(blocks: Block[]): string[] {
  return blocks.flatMap((block): string[] => {
    if (block.type === 'heading') return [`${'  '.repeat(block.level - 1)}${inlineText(block.children)}`];
    if (block.type === 'custom') return outline(block.children);
    return [];
  });
}
const tree: RichTextDocument = parseRichText(headings);
show(outline(tree.children).join('\n'));
assert.deepEqual(outline(tree.children), ['Intro', '  Details', '    Fine print', '      Set by hand']);

// count words in every block, tables and lists included
function words(blocks: Block[]): number {
  let total = 0;
  const count = (text: string): number => text.split(/\s+/).filter(Boolean).length;
  for (const block of blocks) {
    switch (block.type) {
      case 'paragraph': case 'heading': total += count(inlineText(block.children)); break;
      case 'list': for (const item of block.items) total += words(item); break;
      case 'table': for (const cell of block.rows.flat() as TableCell[]) total += words(cell.children); break;
      case 'literal': total += count(block.value); break;
      case 'custom': total += words(block.children); break;
      case 'embed': break;
    }
  }
  return total;
}
const structured = parseRichText(structures);
show('words:', words(structured.children));
assert.deepEqual(structured.children.map((b) => b.type), ['paragraph', 'list', 'table', 'literal']);
assert.equal(words(structured.children), 23);

// the tree survives JSON: cache it, send it to a browser
assert.deepEqual(JSON.parse(JSON.stringify(structured)), structured);
