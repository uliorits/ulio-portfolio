'use client';

import hljs from 'highlight.js';

function isSafeUrl(url) {
  return /^https?:\/\//i.test(url) || /^mailto:/i.test(url) || /^tel:/i.test(url) || url.startsWith('/');
}

function mediaLayoutClass(size, align) {
  const normalizedSize = ['content', 'wide', 'full'].includes(size) ? size : 'content';
  const normalizedAlign = ['left', 'center', 'right'].includes(align) ? align : 'center';
  const sizeClass =
    normalizedSize === 'full' ? 'w-full' : normalizedSize === 'wide' ? 'w-full max-w-5xl' : 'w-full max-w-3xl';
  const alignClass =
    normalizedSize === 'full' ? '' : normalizedAlign === 'left' ? 'mr-auto' : normalizedAlign === 'right' ? 'ml-auto' : 'mx-auto';

  return `${sizeClass} ${alignClass}`.trim();
}

function applyMarks(node, key) {
  let output = node.text || '';
  const marks = Array.isArray(node.marks) ? node.marks : [];

  marks.forEach((mark, index) => {
    const markKey = `${key}-mark-${index}`;

    if (mark.type === 'bold') {
      output = <strong key={markKey}>{output}</strong>;
      return;
    }

    if (mark.type === 'italic') {
      output = <em key={markKey}>{output}</em>;
      return;
    }

    if (mark.type === 'underline') {
      output = <u key={markKey}>{output}</u>;
      return;
    }

    if (mark.type === 'code') {
      output = <code key={markKey} className="rounded bg-black/5 px-1.5 py-0.5 text-[0.92em]">{output}</code>;
      return;
    }

    if (mark.type === 'link') {
      const href = mark?.attrs?.href || '#';
      const safeHref = isSafeUrl(href) ? href : '#';
      output = (
        <a
          key={markKey}
          className="underline decoration-black/35 underline-offset-4 transition hover:text-[color:var(--accent)]"
          href={safeHref}
          target={safeHref.startsWith('http') ? '_blank' : undefined}
          rel={safeHref.startsWith('http') ? 'noreferrer' : undefined}
        >
          {output}
        </a>
      );
    }
  });

  return output;
}

function renderRichContent(content, fallback = '') {
  if (!Array.isArray(content) || !content.length) {
    return fallback;
  }

  return content.map((node, index) => {
    const key = `inline-${index}`;

    if (node.type === 'text') {
      return <span key={key}>{applyMarks(node, key)}</span>;
    }

    if (node.type === 'hardBreak') {
      return <br key={key} />;
    }

    return null;
  });
}

function highlightCode(code, language) {
  try {
    if (language && hljs.getLanguage(language)) {
      return hljs.highlight(code || '', { language }).value;
    }

    return hljs.highlightAuto(code || '').value;
  } catch {
    return (code || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }
}

export default function ProjectBlockRenderer({ block }) {
  const { type, data = {} } = block;

  if (type === 'heading') {
    const level = Math.min(Math.max(Number(data.level) || 2, 1), 4);
    const content = renderRichContent(data.content, data.text);

    if (level === 1) {
      return <h1 className="text-3xl font-semibold tracking-[-0.04em] text-[#111111] sm:text-4xl">{content}</h1>;
    }

    if (level === 2) {
      return <h2 className="text-2xl font-semibold tracking-[-0.03em] text-[#111111] sm:text-3xl">{content}</h2>;
    }

    if (level === 3) {
      return <h3 className="text-xl font-semibold tracking-[-0.03em] text-[#111111] sm:text-2xl">{content}</h3>;
    }

    return <h4 className="text-lg font-semibold text-[#111111]">{content}</h4>;
  }

  if (type === 'paragraph') {
    return <p className="leading-8 text-[#5f5650]">{renderRichContent(data.content, data.text)}</p>;
  }

  if (type === 'image' && data.url) {
    const layout = mediaLayoutClass(data.size || data.widthMode, data.align);

    return (
      <figure className={`space-y-2 ${layout}`}>
        <img src={data.url} alt={data.alt || ''} className="block h-auto w-full rounded-[1rem] border border-black/10" />
        {data.caption ? <figcaption className="text-sm text-[#5f5650]">{data.caption}</figcaption> : null}
      </figure>
    );
  }

  if (type === 'videoEmbed' && data.url) {
    const layout = mediaLayoutClass(data.size || data.widthMode, data.align);

    return (
      <div className={layout}>
        <div className="aspect-video overflow-hidden rounded-[1.35rem] border border-black/12 bg-white/55 p-3">
          <iframe
            src={data.url}
            className="h-full w-full rounded-[1rem] border border-black/10"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            title={data.title || 'Embedded video'}
          />
        </div>
      </div>
    );
  }

  if (type === 'fileAttachment' && data.url && isSafeUrl(data.url)) {
    return (
      <a
        className="inline-flex items-center gap-2 rounded-full border border-black/12 bg-white/60 px-4 py-3 text-sm font-medium text-[#111111] transition hover:text-[color:var(--accent)]"
        href={data.url}
        target="_blank"
        rel="noreferrer"
      >
        {data.label || 'Open Attachment'}
      </a>
    );
  }

  if (type === 'list') {
    const richItems = Array.isArray(data.richItems) && data.richItems.length ? data.richItems : null;
    const plainItems = Array.isArray(data.items) ? data.items : [];

    if (data.style === 'numbered') {
      return (
        <ol className="list-decimal space-y-2 pl-5 text-[#5f5650]">
          {(richItems || plainItems).map((item, index) => (
            <li key={`list-numbered-${index}`}>
              {richItems ? renderRichContent(item.content, item.text) : item}
            </li>
          ))}
        </ol>
      );
    }

    return (
      <ul className="list-disc space-y-2 pl-5 text-[#5f5650]">
        {(richItems || plainItems).map((item, index) => (
          <li key={`list-bullet-${index}`}>{richItems ? renderRichContent(item.content, item.text) : item}</li>
        ))}
      </ul>
    );
  }

  if (type === 'codeBlock') {
    const language = data.language || 'plaintext';
    const highlighted = highlightCode(data.code || '', language);

    return (
      <pre className="overflow-x-auto rounded-[1.35rem] bg-[#171312] p-5 text-sm text-[#f8f2ec]">
        <code dangerouslySetInnerHTML={{ __html: highlighted }} />
      </pre>
    );
  }

  if (type === 'divider') {
    return <hr className="border-black/12" />;
  }

  if (type === 'callout') {
    return (
      <aside className="rounded-[1.35rem] border border-black/12 bg-white/58 p-5 text-[#5f5650]">
        {renderRichContent(data.content, data.text)}
      </aside>
    );
  }

  return null;
}
