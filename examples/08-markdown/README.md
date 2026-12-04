# 08: Markdown

**Shows:** `toMarkdown()` with lists, tables, literals, links and escaping.

```bash
npm run build && npm run examples -- 08
```

The output is CommonMark with GitHub-style pipe tables:

| Tree | Markdown |
|---|---|
| heading level n | `#` repeated n times (plus `headingOffset`, at most 6) |
| strong / emphasis | `**text**` / `*text*` |
| line break | two spaces and a newline |
| link | `[text](address)`, spaces and parentheses in the address percent-encoded; no address: the text |
| ordered / unordered list | `1. ` / `- `, nested items indented under their marker |
| table | a pipe table; the first row is the header row; cell content on one line |
| literal | a fenced code block; a fence inside is broken with a zero-width space |
| embed, anchor | left out |
| custom tag | its content |

Text is escaped (backslash, backtick, `*`, `_`, `[`, `]`, `<`, `>`, `#`, `|`, `!`, `~`, and a line start that looks
like a list item or a numbered item), so an editor's text never turns into markup.
