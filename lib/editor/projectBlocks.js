function uid(prefix = 'block') {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

const MEDIA_SIZES = new Set(['content', 'wide', 'full']);
const MEDIA_ALIGNS = new Set(['left', 'center', 'right']);

function ensureArray(value) {
  return Array.isArray(value) ? value : [];
}

function normalizeMediaSize(value) {
  return MEDIA_SIZES.has(value) ? value : 'content';
}

function normalizeMediaAlign(value) {
  return MEDIA_ALIGNS.has(value) ? value : 'center';
}

function plainTextFromNodeContent(content = []) {
  return ensureArray(content)
    .map((node) => {
      if (node?.type === 'text') {
        return node.text || '';
      }

      if (node?.content) {
        return plainTextFromNodeContent(node.content);
      }

      return '';
    })
    .join('');
}

function toParagraphBlock(node) {
  return {
    id: uid('paragraph'),
    type: 'paragraph',
    data: {
      text: plainTextFromNodeContent(node.content || []),
      content: ensureArray(node.content)
    }
  };
}

function toHeadingBlock(node) {
  return {
    id: uid('heading'),
    type: 'heading',
    data: {
      level: node?.attrs?.level || 2,
      text: plainTextFromNodeContent(node.content || []),
      content: ensureArray(node.content)
    }
  };
}

function toListBlock(node, style) {
  const itemContents = ensureArray(node.content)
    .map((itemNode) => {
      const paragraph = ensureArray(itemNode?.content).find((child) => child?.type === 'paragraph');
      const rich = ensureArray(paragraph?.content);

      return {
        text: plainTextFromNodeContent(rich),
        content: rich
      };
    })
    .filter((item) => item.text || item.content?.length);

  return {
    id: uid('list'),
    type: 'list',
    data: {
      style,
      items: itemContents.map((item) => item.text),
      richItems: itemContents
    }
  };
}

function toCodeBlock(node) {
  return {
    id: uid('code'),
    type: 'codeBlock',
    data: {
      language: node?.attrs?.language || 'plaintext',
      code: plainTextFromNodeContent(node.content || [])
    }
  };
}

function toImageBlock(node) {
  return {
    id: uid('image'),
    type: 'image',
    data: {
      url: node?.attrs?.src || '',
      alt: node?.attrs?.alt || '',
      caption: node?.attrs?.title || '',
      size: normalizeMediaSize(node?.attrs?.size),
      align: normalizeMediaAlign(node?.attrs?.align)
    }
  };
}

function toCalloutBlock(node) {
  return {
    id: uid('callout'),
    type: 'callout',
    data: {
      tone: node?.attrs?.tone || 'info',
      text: plainTextFromNodeContent(node.content || []),
      content: ensureArray(node.content)
    }
  };
}

function toVideoBlock(node) {
  return {
    id: uid('video'),
    type: 'videoEmbed',
    data: {
      url: node?.attrs?.url || '',
      title: node?.attrs?.title || '',
      size: normalizeMediaSize(node?.attrs?.size),
      align: normalizeMediaAlign(node?.attrs?.align)
    }
  };
}

function toFileBlock(node) {
  return {
    id: uid('file'),
    type: 'fileAttachment',
    data: {
      url: node?.attrs?.url || '',
      label: node?.attrs?.label || 'Attachment'
    }
  };
}

export function editorDocToBlocks(doc) {
  const blocks = [];
  const content = ensureArray(doc?.content);

  content.forEach((node, index) => {
    if (!node || typeof node !== 'object') {
      return;
    }

    if (node.type === 'paragraph') {
      if (!plainTextFromNodeContent(node.content || '') && !ensureArray(node.content).length) {
        return;
      }

      const block = toParagraphBlock(node);
      block.id = node?.attrs?.blockId || `paragraph-${index}`;
      blocks.push(block);
      return;
    }

    if (node.type === 'heading') {
      const block = toHeadingBlock(node);
      block.id = node?.attrs?.blockId || `heading-${index}`;
      blocks.push(block);
      return;
    }

    if (node.type === 'bulletList') {
      const block = toListBlock(node, 'bulleted');
      block.id = node?.attrs?.blockId || `list-bulleted-${index}`;
      blocks.push(block);
      return;
    }

    if (node.type === 'orderedList') {
      const block = toListBlock(node, 'numbered');
      block.id = node?.attrs?.blockId || `list-numbered-${index}`;
      blocks.push(block);
      return;
    }

    if (node.type === 'codeBlock') {
      const block = toCodeBlock(node);
      block.id = node?.attrs?.blockId || `code-${index}`;
      blocks.push(block);
      return;
    }

    if (node.type === 'image') {
      const block = toImageBlock(node);
      block.id = node?.attrs?.blockId || `image-${index}`;
      blocks.push(block);
      return;
    }

    if (node.type === 'horizontalRule') {
      blocks.push({
        id: node?.attrs?.blockId || `divider-${index}`,
        type: 'divider',
        data: {}
      });
      return;
    }

    if (node.type === 'callout') {
      const block = toCalloutBlock(node);
      block.id = node?.attrs?.blockId || `callout-${index}`;
      blocks.push(block);
      return;
    }

    if (node.type === 'videoEmbed') {
      const block = toVideoBlock(node);
      block.id = node?.attrs?.blockId || `video-${index}`;
      blocks.push(block);
      return;
    }

    if (node.type === 'fileAttachment') {
      const block = toFileBlock(node);
      block.id = node?.attrs?.blockId || `file-${index}`;
      blocks.push(block);
    }
  });

  return blocks;
}

function createInlineContent(text) {
  return text ? [{ type: 'text', text }] : [];
}

function listItemsFromBlock(block) {
  if (Array.isArray(block?.data?.richItems) && block.data.richItems.length) {
    return block.data.richItems;
  }

  return ensureArray(block?.data?.items).map((item) => ({
    text: String(item || ''),
    content: createInlineContent(String(item || ''))
  }));
}

function blockToEditorNode(block) {
  const data = block?.data || {};

  if (block?.type === 'heading') {
    return {
      type: 'heading',
      attrs: {
        level: Number(data.level) || 2
      },
      content: ensureArray(data.content).length ? ensureArray(data.content) : createInlineContent(data.text)
    };
  }

  if (block?.type === 'paragraph') {
    return {
      type: 'paragraph',
      content: ensureArray(data.content).length ? ensureArray(data.content) : createInlineContent(data.text)
    };
  }

  if (block?.type === 'list') {
    const listType = data.style === 'numbered' ? 'orderedList' : 'bulletList';

    return {
      type: listType,
      content: listItemsFromBlock(block).map((item) => ({
        type: 'listItem',
        content: [
          {
            type: 'paragraph',
            content: ensureArray(item.content).length ? ensureArray(item.content) : createInlineContent(item.text)
          }
        ]
      }))
    };
  }

  if (block?.type === 'callout') {
    return {
      type: 'callout',
      attrs: {
        tone: data.tone || 'info'
      },
      content: ensureArray(data.content).length ? ensureArray(data.content) : createInlineContent(data.text)
    };
  }

  if (block?.type === 'image') {
    return {
      type: 'image',
      attrs: {
        src: data.url || '',
        alt: data.alt || '',
        title: data.caption || '',
        size: normalizeMediaSize(data.size || data.widthMode),
        align: normalizeMediaAlign(data.align)
      }
    };
  }

  if (block?.type === 'videoEmbed') {
    return {
      type: 'videoEmbed',
      attrs: {
        url: data.url || '',
        title: data.title || '',
        size: normalizeMediaSize(data.size || data.widthMode),
        align: normalizeMediaAlign(data.align)
      }
    };
  }

  if (block?.type === 'fileAttachment') {
    return {
      type: 'fileAttachment',
      attrs: {
        url: data.url || '',
        label: data.label || 'Attachment'
      }
    };
  }

  if (block?.type === 'codeBlock') {
    return {
      type: 'codeBlock',
      attrs: {
        language: data.language || 'plaintext'
      },
      content: createInlineContent(data.code || '')
    };
  }

  if (block?.type === 'divider') {
    return {
      type: 'horizontalRule'
    };
  }

  return null;
}

export function blocksToEditorDoc(blocks = []) {
  const content = ensureArray(blocks)
    .map((block) => blockToEditorNode(block))
    .filter(Boolean);

  if (!content.length) {
    content.push({
      type: 'paragraph'
    });
  }

  return {
    type: 'doc',
    content
  };
}

export function normalizeProjectBlocks(blocks = []) {
  return ensureArray(blocks)
    .map((block) => ({
      id: block.id || uid(block.type || 'block'),
      type: block.type,
      data: block.data || {}
    }))
    .filter((block) => block.type);
}
