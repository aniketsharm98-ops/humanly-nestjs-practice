import { useLayoutEffect, useRef } from 'react';

export default function AutoWrapInput({
  id,
  value = '',
  onChange,
  placeholder = '',
  maxLength = 200,
  required = false,
  hasError = false,
  ariaInvalid,
}) {
  const ref = useRef(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = 'auto';
    const nextHeight = Math.min(Math.max(el.scrollHeight, 44), 150);
    el.style.height = `${nextHeight}px`;
    el.style.overflowY = el.scrollHeight > 150 ? 'auto' : 'hidden';
  }, [value]);

  const handleChange = (e) => {
    const cleaned = e.target.value.replace(/[\r\n]+/g, ' ');
    onChange(cleaned);
  };

  return (
    <textarea
      ref={ref}
      id={id}
      rows={1}
      className={`form-control form-control-wrap ${hasError ? 'is-invalid' : ''}`}
      placeholder={placeholder}
      maxLength={maxLength}
      value={value}
      onChange={handleChange}
      onKeyDown={(e) => {
        if (e.key === 'Enter') e.preventDefault();
      }}
      aria-invalid={ariaInvalid}
      required={required}
    />
  );
}
