import { Bold, Eye, Heading2, Heading3, Italic, Link2, List, Quote } from 'lucide-react';

export default function ContentToolbar({ textareaRef, value, onChange, showPreview, onTogglePreview }) {
  const insertSnippet = (before, after = '', placeholder = 'text') => {
    const el = textareaRef.current;
    if (!el) {
      onChange(`${value}${before}${placeholder}${after}`);
      return;
    }
    const start = el.selectionStart ?? value.length;
    const end = el.selectionEnd ?? value.length;
    const selected = value.slice(start, end) || placeholder;
    const next = `${value.slice(0, start)}${before}${selected}${after}${value.slice(end)}`;
    onChange(next);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + before.length, start + before.length + selected.length);
    });
  };

  return (
    <div className="editor-toolbar">
      <button
        type="button"
        className="btn btn-ghost btn-sm"
        title="Heading 2"
        onClick={() => insertSnippet('\n## ', '\n', 'Section Heading')}
      >
        <Heading2 size={15} />
      </button>
      <button
        type="button"
        className="btn btn-ghost btn-sm"
        title="Heading 3"
        onClick={() => insertSnippet('\n### ', '\n', 'Subheading')}
      >
        <Heading3 size={15} />
      </button>
      <button
        type="button"
        className="btn btn-ghost btn-sm"
        title="Bold"
        onClick={() => insertSnippet('**', '**', 'bold text')}
      >
        <Bold size={15} />
      </button>
      <button
        type="button"
        className="btn btn-ghost btn-sm"
        title="Italic"
        onClick={() => insertSnippet('*', '*', 'italic text')}
      >
        <Italic size={15} />
      </button>
      <button
        type="button"
        className="btn btn-ghost btn-sm"
        title="Bullet List"
        onClick={() => insertSnippet('\n- ', '\n', 'List item')}
      >
        <List size={15} />
      </button>
      <button
        type="button"
        className="btn btn-ghost btn-sm"
        title="Blockquote"
        onClick={() => insertSnippet('\n> ', '\n', 'Highlighted quote')}
      >
        <Quote size={15} />
      </button>
      <button
        type="button"
        className="btn btn-ghost btn-sm"
        title="Link"
        onClick={() => insertSnippet('[', '](https://example.com)', 'Link Label')}
      >
        <Link2 size={15} />
      </button>
      <div style={{ marginLeft: 'auto' }}>
        <button
          type="button"
          className={`btn btn-sm ${showPreview ? 'btn-primary' : 'btn-secondary'}`}
          onClick={onTogglePreview}
        >
          <Eye size={14} />
          <span>{showPreview ? 'Edit Markdown' : 'Live Preview'}</span>
        </button>
      </div>
    </div>
  );
}
