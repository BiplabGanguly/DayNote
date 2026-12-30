// Markdown strikethrough uses ~~text~~. Task-list items use [x].
// Never inject HTML into notes; react-markdown renders these markers safely.
const checklist = /^([ \t]*(?:[-+*]|\d+[.)])[ \t]+\[)([ xX])(\](?:[ \t]+|$))/;
const listPrefix = /^([ \t]*(?:(?:[-+*]|\d+[.)])[ \t]+)?)/;

function strikeText(text) {
  const match = text.match(/^([ \t]*)(.*?)([ \t]*)$/);
  if (!match || !match[2]) return text;
  const [, before, body, after] = match;
  return before + (body.startsWith('~~') && body.endsWith('~~') && body.length > 4
    ? body.slice(2, -2)
    : '~~' + body + '~~') + after;
}

function toggleLine(line) {
  if (checklist.test(line)) {
    return line.replace(checklist, (_, prefix, state, suffix) =>
      prefix + (state === ' ' ? 'x' : ' ') + suffix);
  }
  const prefix = line.match(listPrefix)?.[0] || '';
  return prefix + strikeText(line.slice(prefix.length));
}

// Return the new text and selection. A cursor alone operates on its current line;
// a multiline selection operates on all touched task lines.
export function toggleTaskCompletion(value, selectionStart, selectionEnd = selectionStart) {
  const start = Math.max(0, Math.min(value.length, selectionStart));
  const end = Math.max(start, Math.min(value.length, selectionEnd));
  const lineStart = start === 0 ? 0 : value.lastIndexOf('\n', start - 1) + 1;
  const lastSelected = end > start ? end - 1 : start;
  const nextNewline = value.indexOf('\n', lastSelected);
  const lineEnd = nextNewline === -1 ? value.length : nextNewline;
  const lines = value.slice(lineStart, lineEnd);

  // A checklist is always toggled as a whole. Multiline selections toggle each task.
  if (start === end || value.slice(start, end).includes('\n') ||
      checklist.test(lines) || (start === lineStart && end === lineEnd)) {
    const replacement = lines.split('\n').map(toggleLine).join('\n');
    const text = value.slice(0, lineStart) + replacement + value.slice(lineEnd);
    const cursor = lineStart + replacement.length;
    return { value: text, start: start === end ? cursor : lineStart, end: cursor };
  }

  // Preserve whitespace around a partial selection.
  const selected = value.slice(start, end);
  const lead = selected.length - selected.trimStart().length;
  const tail = selected.length - selected.trimEnd().length;
  const a = start + lead, b = end - tail;
  if (a >= b) return { value, start, end };
  const body = value.slice(a, b);

  // A selection retained by the first toggle is inside the delimiters.
  if (value.slice(a - 2, a) === '~~' && value.slice(b, b + 2) === '~~') {
    return { value: value.slice(0, a - 2) + body + value.slice(b + 2), start: a - 2, end: b - 2 };
  }
  if (body.startsWith('~~') && body.endsWith('~~') && body.length > 4) {
    const plain = body.slice(2, -2);
    return { value: value.slice(0, a) + plain + value.slice(b), start: a, end: a + plain.length };
  }
  return { value: value.slice(0, a) + '~~' + body + '~~' + value.slice(b), start: a + 2, end: b + 2 };
}

export function completeTaskInEditor(editor, onChange) {
  if (!editor || editor.readOnly || editor.disabled) return;
  const result = toggleTaskCompletion(editor.value, editor.selectionStart, editor.selectionEnd);
  if (result.value === editor.value ||
      (editor.maxLength >= 0 && result.value.length > editor.maxLength)) return;
  onChange(result.value);
  // The textarea is React-controlled, so restore selection after React commits.
  requestAnimationFrame(() => {
    if (!editor.isConnected) return;
    editor.focus({ preventScroll: true });
    editor.setSelectionRange(result.start, result.end);
  });
}

export function handleTaskCompletionKey(event, onChange) {
  // Option+X on macOS may emit a different character; the physical key is KeyX.
  if (!event.altKey || event.ctrlKey || event.metaKey || event.shiftKey ||
      event.nativeEvent?.isComposing ||
      (event.code !== 'KeyX' && event.key?.toLowerCase() !== 'x')) return;
  event.preventDefault();
  event.stopPropagation();
  if (!event.repeat) completeTaskInEditor(event.currentTarget, onChange);
}
