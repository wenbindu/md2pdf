export function emphasisEdit(text, start, end, mark) {
  const length = mark.length;
  if (start >= length && text.slice(start - length, start) === mark && text.slice(end, end + length) === mark) {
    return { from: start - length, to: end + length, insert: text.slice(start, end), start: start - length, end: end - length };
  }
  const selected = text.slice(start, end);
  if (!selected.includes("\n") && selected.length >= 2 * length && selected.startsWith(mark) && selected.endsWith(mark)) {
    return { from: start, to: end, insert: selected.slice(length, -length), start, end: end - 2 * length };
  }
  if (selected.includes("\n")) {
    const lines = selected.split("\n").map(line => line.match(/^(\s*(?:(?:#{1,6}|[-+*>]|\d+[.)])\s+)?)(.*?)(\s*)$/));
    const wrapped = lines.filter(([, , body]) => body).every(([, , body]) => body.startsWith(mark) && body.endsWith(mark));
    const insert = lines.map(([, prefix, body, suffix]) => {
      if (!body) return prefix + suffix;
      return prefix + (wrapped ? body.slice(length, -length) : mark + body + mark) + suffix;
    }).join("\n");
    return { from: start, to: end, insert, start, end: start + insert.length };
  }
  const content = selected.trim();
  const from = content ? start + selected.indexOf(content) : start;
  const to = content ? from + content.length : end;
  return { from, to, insert: mark + (content || selected) + mark, start: from + length, end: to + length };
}
