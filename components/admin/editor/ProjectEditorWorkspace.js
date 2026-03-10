'use client';

import { forwardRef, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import slugify from 'slugify';
import tippy from 'tippy.js';
import 'tippy.js/dist/tippy.css';
import { Extension, mergeAttributes, Node } from '@tiptap/core';
import CodeBlockLowlight from '@tiptap/extension-code-block-lowlight';
import { DragHandle } from '@tiptap/extension-drag-handle-react';
import Image from '@tiptap/extension-image';
import LinkExtension from '@tiptap/extension-link';
import Placeholder from '@tiptap/extension-placeholder';
import Underline from '@tiptap/extension-underline';
import { EditorContent, ReactRenderer, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Suggestion from '@tiptap/suggestion';
import { common, createLowlight } from 'lowlight';
import ConfirmModal from '@/components/admin/ConfirmModal';
import ProjectBlockRenderer from '@/components/public/ProjectBlockRenderer';
import { blocksToEditorDoc, editorDocToBlocks, normalizeProjectBlocks } from '@/lib/editor/projectBlocks';

const lowlight = createLowlight(common);
const SAVE_DEBOUNCE_MS = 1800;
const MEDIA_SIZES = ['content', 'wide', 'full'];
const MEDIA_ALIGNS = ['left', 'center', 'right'];

function clsx(...values) {
  return values.filter(Boolean).join(' ');
}

async function apiRequest(path, options = {}) {
  const headers = options.body instanceof FormData ? undefined : { 'Content-Type': 'application/json' };

  const response = await fetch(path, {
    ...options,
    headers: {
      ...(headers || {}),
      ...(options.headers || {})
    }
  });

  const payload = await response.json();

  if (!response.ok || !payload.success) {
    throw new Error(payload.error || 'Request failed');
  }

  return payload.data;
}

const CalloutNode = Node.create({
  name: 'callout',
  group: 'block',
  content: 'inline*',
  draggable: true,

  addAttributes() {
    return {
      tone: {
        default: 'info'
      }
    };
  },

  parseHTML() {
    return [{ tag: 'aside[data-type="callout"]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      'aside',
      mergeAttributes(HTMLAttributes, {
        'data-type': 'callout',
        class: 'editor-callout'
      }),
      0
    ];
  },

  addCommands() {
    return {
      setCallout:
        (attrs = {}) =>
        ({ commands }) =>
          commands.insertContent({
            type: this.name,
            attrs,
            content: [{ type: 'text', text: 'Callout' }]
          })
    };
  }
});

const VideoEmbedNode = Node.create({
  name: 'videoEmbed',
  group: 'block',
  atom: true,
  draggable: true,

  addAttributes() {
    return {
      url: {
        default: ''
      },
      title: {
        default: ''
      },
      size: {
        default: 'content',
        parseHTML: (element) => element.getAttribute('data-size') || element.getAttribute('size') || 'content',
        renderHTML: (attrs) => ({
          'data-size': MEDIA_SIZES.includes(attrs.size) ? attrs.size : 'content'
        })
      },
      align: {
        default: 'center',
        parseHTML: (element) => element.getAttribute('data-align') || element.getAttribute('align') || 'center',
        renderHTML: (attrs) => ({
          'data-align': MEDIA_ALIGNS.includes(attrs.align) ? attrs.align : 'center'
        })
      }
    };
  },

  parseHTML() {
    return [{ tag: 'div[data-type="video-embed"]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      'div',
      mergeAttributes(HTMLAttributes, {
        'data-type': 'video-embed',
        class: 'editor-video-embed'
      }),
      ['iframe', { src: HTMLAttributes.url || '', title: HTMLAttributes.title || 'Embedded video' }]
    ];
  },

  addCommands() {
    return {
      setVideoEmbed:
        (attrs = {}) =>
        ({ commands }) =>
          commands.insertContent({
            type: this.name,
            attrs: {
              size: 'content',
              align: 'center',
              ...attrs
            }
          })
    };
  }
});

const MediaImageExtension = Image.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      size: {
        default: 'content',
        parseHTML: (element) => element.getAttribute('data-size') || 'content',
        renderHTML: (attrs) => ({
          'data-size': MEDIA_SIZES.includes(attrs.size) ? attrs.size : 'content'
        })
      },
      align: {
        default: 'center',
        parseHTML: (element) => element.getAttribute('data-align') || 'center',
        renderHTML: (attrs) => ({
          'data-align': MEDIA_ALIGNS.includes(attrs.align) ? attrs.align : 'center'
        })
      }
    };
  }
});

const FileAttachmentNode = Node.create({
  name: 'fileAttachment',
  group: 'block',
  atom: true,
  draggable: true,

  addAttributes() {
    return {
      url: {
        default: ''
      },
      label: {
        default: 'Attachment'
      }
    };
  },

  parseHTML() {
    return [{ tag: 'div[data-type="file-attachment"]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      'div',
      mergeAttributes(HTMLAttributes, {
        'data-type': 'file-attachment',
        class: 'editor-file-attachment'
      }),
      ['a', { href: HTMLAttributes.url || '#', target: '_blank', rel: 'noreferrer noopener' }, HTMLAttributes.label || 'Attachment']
    ];
  },

  addCommands() {
    return {
      setFileAttachment:
        (attrs = {}) =>
        ({ commands }) =>
          commands.insertContent({
            type: this.name,
            attrs
          })
    };
  }
});

const LinkShortcutExtension = Extension.create({
  name: 'linkShortcut',

  addKeyboardShortcuts() {
    return {
      'Mod-k': () => {
        const current = this.editor.getAttributes('link').href || '';
        const href = typeof window !== 'undefined' ? window.prompt('Enter link URL', current) : null;

        if (href === null) {
          return true;
        }

        const trimmed = href.trim();

        if (!trimmed) {
          return this.editor.chain().focus().unsetLink().run();
        }

        return this.editor.chain().focus().extendMarkRange('link').setLink({ href: trimmed }).run();
      }
    };
  }
});

const SlashCommandList = forwardRef((props, ref) => {
  const { items, command } = props;
  const [selectedIndex, setSelectedIndex] = useState(0);

  const selectItem = useCallback(
    (index) => {
      const item = items[index];

      if (item) {
        command(item);
      }
    },
    [items, command]
  );

  useEffect(() => {
    setSelectedIndex(0);
  }, [items]);

  useImperativeHandle(ref, () => ({
    onKeyDown: ({ event }) => {
      if (!items.length) {
        return false;
      }

      if (event.key === 'ArrowUp') {
        setSelectedIndex((selectedIndex + items.length - 1) % items.length);
        return true;
      }

      if (event.key === 'ArrowDown') {
        setSelectedIndex((selectedIndex + 1) % items.length);
        return true;
      }

      if (event.key === 'Enter') {
        selectItem(selectedIndex);
        return true;
      }

      return false;
    }
  }));

  if (!items.length) {
    return null;
  }

  return (
    <div className="w-64 overflow-hidden rounded-xl border border-line bg-card/95 p-1 shadow-panel backdrop-blur">
      {items.map((item, index) => (
        <button
          key={item.title}
          type="button"
          className={clsx(
            'flex w-full items-start gap-2 rounded-lg px-3 py-2 text-left text-sm',
            selectedIndex === index ? 'bg-mint/50 text-ink' : 'text-pine/80 hover:bg-mint/30'
          )}
          onClick={() => selectItem(index)}
        >
          <span className="text-xs uppercase tracking-wide text-pine/70">{item.group}</span>
          <span className="font-medium">{item.title}</span>
        </button>
      ))}
    </div>
  );
});

SlashCommandList.displayName = 'SlashCommandList';

function createSlashCommandExtension(itemsProvider) {
  return Extension.create({
    name: 'slashCommand',

    addOptions() {
      return {
        suggestion: {
          char: '/',
          startOfLine: false,
          command: ({ editor, range, props }) => {
            props.action({ editor, range });
          },
          items: ({ query }) => {
            const normalized = query.toLowerCase();
            const allItems = itemsProvider();

            return allItems.filter((item) => item.title.toLowerCase().includes(normalized)).slice(0, 10);
          },
          render: () => {
            let component;
            let popup;

            return {
              onStart: (props) => {
                component = new ReactRenderer(SlashCommandList, {
                  props,
                  editor: props.editor
                });

                if (!props.clientRect) {
                  return;
                }

                popup = tippy('body', {
                  getReferenceClientRect: props.clientRect,
                  appendTo: () => document.body,
                  content: component.element,
                  showOnCreate: true,
                  interactive: true,
                  trigger: 'manual',
                  placement: 'bottom-start'
                });
              },

              onUpdate(props) {
                component.updateProps(props);

                if (!props.clientRect) {
                  return;
                }

                popup?.[0]?.setProps({
                  getReferenceClientRect: props.clientRect
                });
              },

              onKeyDown(props) {
                if (props.event.key === 'Escape') {
                  popup?.[0]?.hide();
                  return true;
                }

                return component?.ref?.onKeyDown(props) || false;
              },

              onExit() {
                popup?.[0]?.destroy();
                component?.destroy();
              }
            };
          }
        }
      };
    },

    addProseMirrorPlugins() {
      return [
        Suggestion({
          editor: this.editor,
          ...this.options.suggestion
        })
      ];
    }
  });
}

function formatSavedTimestamp(date) {
  if (!date) {
    return 'Not saved yet';
  }

  return `Saved ${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
}

function sanitizeEmbedUrl(rawUrl) {
  if (!rawUrl) {
    return '';
  }

  const value = rawUrl.trim();

  if (value.includes('youtube.com/watch?v=')) {
    const url = new URL(value);
    const id = url.searchParams.get('v');

    if (id) {
      return `https://www.youtube.com/embed/${id}`;
    }
  }

  if (value.includes('youtu.be/')) {
    const id = value.split('youtu.be/')[1]?.split('?')[0];

    if (id) {
      return `https://www.youtube.com/embed/${id}`;
    }
  }

  return value;
}

function asTagArray(tagsInput) {
  return String(tagsInput || '')
    .split(',')
    .map((tag) => tag.trim())
    .filter(Boolean);
}

function defaultProject(initialProject) {
  return {
    _id: initialProject?._id || null,
    track: initialProject?.track || 'dev',
    title: initialProject?.title || '',
    slug: initialProject?.slug || '',
    summary: initialProject?.summary || '',
    tagsInput: (initialProject?.tags || []).join(', '),
    status: initialProject?.status || 'draft',
    featured: Boolean(initialProject?.featured),
    coverImage: {
      assetId: initialProject?.coverImage?.assetId || '',
      url: initialProject?.coverImage?.url || ''
    }
  };
}

function createPayload(project, editorDoc, fallbackSlug = 'untitled-project') {
  const generatedSlug = project.slug || slugify(project.title || fallbackSlug, { lower: true, strict: true });

  return {
    track: project.track,
    title: project.title || 'Untitled Project',
    slug: generatedSlug,
    summary: project.summary || '',
    tags: asTagArray(project.tagsInput),
    status: project.status,
    featured: Boolean(project.featured),
    coverImage: project.coverImage,
    blocks: normalizeProjectBlocks(editorDocToBlocks(editorDoc))
  };
}

function normalizeMediaSize(value) {
  return MEDIA_SIZES.includes(value) ? value : 'content';
}

function normalizeMediaAlign(value) {
  return MEDIA_ALIGNS.includes(value) ? value : 'center';
}

function getSelectedMediaBlock(editorInstance) {
  const selection = editorInstance?.state?.selection;

  if (!selection) {
    return null;
  }

  const selectedNode = selection.node || selection.$from.nodeAfter || selection.$from.parent;

  if (!selectedNode) {
    return null;
  }

  const type = selectedNode.type?.name;

  if (type !== 'image' && type !== 'videoEmbed') {
    return null;
  }

  return {
    type,
    size: normalizeMediaSize(selectedNode.attrs?.size),
    align: normalizeMediaAlign(selectedNode.attrs?.align)
  };
}

export default function ProjectEditorWorkspace({ initialProject, isNew = false }) {
  const router = useRouter();
  const [project, setProject] = useState(() => defaultProject(initialProject));
  const [projectId, setProjectId] = useState(initialProject?._id || null);
  const [mode, setMode] = useState('split');
  const [saveState, setSaveState] = useState('idle');
  const [saveError, setSaveError] = useState('');
  const [lastSavedAt, setLastSavedAt] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [dirtyVersion, setDirtyVersion] = useState(0);
  const [selectedMedia, setSelectedMedia] = useState(null);

  const editorDocInitial = useMemo(() => blocksToEditorDoc(initialProject?.blocks || []), [initialProject?.blocks]);
  const [editorDoc, setEditorDoc] = useState(editorDocInitial);

  const imageInputRef = useRef(null);
  const fileInputRef = useRef(null);
  const fallbackSlugRef = useRef(`untitled-${Date.now().toString(36)}`);
  const lastSavedSignatureRef = useRef(
    JSON.stringify(createPayload(defaultProject(initialProject), editorDocInitial, fallbackSlugRef.current))
  );
  const saveTimeoutRef = useRef(null);
  const hasNavigatedToEditRef = useRef(false);

  const setField = useCallback((field, value) => {
    setProject((prev) => ({
      ...prev,
      [field]: value
    }));
    setDirtyVersion((prev) => prev + 1);
  }, []);

  const setCoverImage = useCallback((coverImage) => {
    setProject((prev) => ({
      ...prev,
      coverImage
    }));
    setDirtyVersion((prev) => prev + 1);
  }, []);

  const saveProject = useCallback(
    async () => {
      const payload = createPayload(project, editorDoc, fallbackSlugRef.current);
      const signature = JSON.stringify(payload);

      if (signature === lastSavedSignatureRef.current) {
        return;
      }

      setSaveState('saving');
      setSaveError('');

      try {
        const saved = await apiRequest(projectId ? `/api/admin/projects/${projectId}` : '/api/admin/projects', {
          method: projectId ? 'PUT' : 'POST',
          body: JSON.stringify(payload)
        });

        setProjectId(saved._id);
        setProject((prev) => ({
          ...prev,
          _id: saved._id,
          slug: saved.slug,
          title: saved.title,
          summary: saved.summary,
          tagsInput: (saved.tags || []).join(', '),
          status: saved.status,
          featured: saved.featured,
          track: saved.track,
          coverImage: saved.coverImage || { url: '' }
        }));

        lastSavedSignatureRef.current = signature;
        setSaveState('saved');
        setLastSavedAt(new Date());

        if (!projectId && !hasNavigatedToEditRef.current) {
          hasNavigatedToEditRef.current = true;
          router.replace(`/admin/projects/${saved._id}`);
        }

      } catch (error) {
        setSaveState('error');
        setSaveError(error.message || 'Failed to save project.');
      }
    },
    [project, editorDoc, projectId, router]
  );

  useEffect(() => {
    if (dirtyVersion === 0) {
      return;
    }

    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
    }

    saveTimeoutRef.current = setTimeout(() => {
      saveProject();
    }, SAVE_DEBOUNCE_MS);

    return () => {
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }
    };
  }, [dirtyVersion, saveProject]);

  const uploadAsset = useCallback(
    async (file, kind) => {
      if (!file) {
        return null;
      }

      setIsUploading(true);

      try {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('track', project.track);
        formData.append('kind', kind);

        const uploaded = await apiRequest('/api/admin/assets/upload', {
          method: 'POST',
          body: formData
        });

        return uploaded;
      } finally {
        setIsUploading(false);
      }
    },
    [project.track]
  );

  const deleteProject = useCallback(async () => {
    if (!projectId) {
      return;
    }

    setIsDeleting(true);
    setSaveState('idle');
    setSaveError('');

    try {
      await apiRequest(`/api/admin/projects/${projectId}`, {
        method: 'DELETE'
      });

      router.replace('/admin/projects?deleted=1');
    } catch (error) {
      setSaveState('error');
      setSaveError(error.message || 'Failed to delete project.');
      setIsDeleting(false);
    }
  }, [projectId, router]);

  const applyLink = useCallback((editor) => {
    const current = editor.getAttributes('link').href || '';
    const href = window.prompt('Enter link URL', current);

    if (href === null) {
      return;
    }

    if (!href.trim()) {
      editor.chain().focus().unsetLink().run();
      return;
    }

    editor.chain().focus().extendMarkRange('link').setLink({ href: href.trim() }).run();
  }, []);

  const slashItemsRef = useRef([]);
  const SlashCommandExtension = useMemo(() => createSlashCommandExtension(() => slashItemsRef.current), []);

  const editor = useEditor({
    editorProps: {
      attributes: {
        class: 'prose prose-emerald max-w-none rounded-2xl border border-line bg-card/92 px-6 py-6 shadow-panel focus:outline-none min-h-[520px]'
      }
    },
    extensions: [
      StarterKit.configure({
        heading: {
          levels: [1, 2, 3]
        }
      }),
      Underline,
      LinkExtension.configure({
        openOnClick: false,
        autolink: true,
        linkOnPaste: true
      }),
      Placeholder.configure({
        placeholder: 'Type / to open commands, or start writing...'
      }),
      MediaImageExtension.configure({
        inline: false,
        allowBase64: false
      }),
      CodeBlockLowlight.configure({ lowlight }),
      CalloutNode,
      VideoEmbedNode,
      FileAttachmentNode,
      LinkShortcutExtension,
      SlashCommandExtension
    ],
    content: editorDocInitial,
    onUpdate({ editor: editorInstance }) {
      setEditorDoc(editorInstance.getJSON());
      setDirtyVersion((prev) => prev + 1);
      setSelectedMedia(getSelectedMediaBlock(editorInstance));
    },
    onSelectionUpdate({ editor: editorInstance }) {
      setSelectedMedia(getSelectedMediaBlock(editorInstance));
    }
  });

  const openImageUpload = useCallback(() => {
    imageInputRef.current?.click();
  }, []);

  const openFileUpload = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  useEffect(() => {
    if (!editor) {
      return;
    }

    slashItemsRef.current = [
      {
        title: 'Text',
        group: 'Basic',
        action: ({ editor: editorInstance, range }) => {
          editorInstance.chain().focus().deleteRange(range).setParagraph().run();
        }
      },
      {
        title: 'Heading 1',
        group: 'Basic',
        action: ({ editor: editorInstance, range }) => {
          editorInstance.chain().focus().deleteRange(range).toggleHeading({ level: 1 }).run();
        }
      },
      {
        title: 'Heading 2',
        group: 'Basic',
        action: ({ editor: editorInstance, range }) => {
          editorInstance.chain().focus().deleteRange(range).toggleHeading({ level: 2 }).run();
        }
      },
      {
        title: 'Heading 3',
        group: 'Basic',
        action: ({ editor: editorInstance, range }) => {
          editorInstance.chain().focus().deleteRange(range).toggleHeading({ level: 3 }).run();
        }
      },
      {
        title: 'Bulleted List',
        group: 'Lists',
        action: ({ editor: editorInstance, range }) => {
          editorInstance.chain().focus().deleteRange(range).toggleBulletList().run();
        }
      },
      {
        title: 'Numbered List',
        group: 'Lists',
        action: ({ editor: editorInstance, range }) => {
          editorInstance.chain().focus().deleteRange(range).toggleOrderedList().run();
        }
      },
      {
        title: 'Callout',
        group: 'Blocks',
        action: ({ editor: editorInstance, range }) => {
          editorInstance.chain().focus().deleteRange(range).setCallout().run();
        }
      },
      {
        title: 'Code Block',
        group: 'Blocks',
        action: ({ editor: editorInstance, range }) => {
          editorInstance.chain().focus().deleteRange(range).toggleCodeBlock().run();
        }
      },
      {
        title: 'Divider',
        group: 'Blocks',
        action: ({ editor: editorInstance, range }) => {
          editorInstance.chain().focus().deleteRange(range).setHorizontalRule().run();
        }
      },
      {
        title: 'Image',
        group: 'Media',
        action: ({ editor: editorInstance, range }) => {
          editorInstance.chain().focus().deleteRange(range).run();
          openImageUpload();
        }
      },
      {
        title: 'Video Embed',
        group: 'Media',
        action: ({ editor: editorInstance, range }) => {
          editorInstance.chain().focus().deleteRange(range).run();
          const input = window.prompt('Paste video URL');
          const url = sanitizeEmbedUrl(input || '');

          if (!url) {
            return;
          }

          editorInstance
            .chain()
            .focus()
            .setVideoEmbed({
              url,
              title: 'Embedded video',
              size: 'content',
              align: 'center'
            })
            .run();
        }
      },
      {
        title: 'File Attachment',
        group: 'Media',
        action: ({ editor: editorInstance, range }) => {
          editorInstance.chain().focus().deleteRange(range).run();
          openFileUpload();
        }
      }
    ];
  }, [editor, openImageUpload, openFileUpload]);

  const previewBlocks = useMemo(() => normalizeProjectBlocks(editorDocToBlocks(editorDoc)), [editorDoc]);
  const applySelectedMediaLayout = useCallback(
    (patch) => {
      if (!editor || !selectedMedia) {
        return;
      }

      editor
        .chain()
        .focus()
        .updateAttributes(selectedMedia.type, {
          size: normalizeMediaSize(patch.size ?? selectedMedia.size),
          align: normalizeMediaAlign(patch.align ?? selectedMedia.align)
        })
        .run();
    },
    [editor, selectedMedia]
  );

  const viewModes = [
    { key: 'edit', label: 'Edit' },
    { key: 'preview', label: 'Preview' },
    { key: 'split', label: 'Split' }
  ];

  const saveTone =
    saveState === 'saving'
      ? 'text-moss'
      : saveState === 'saved'
        ? 'text-emerald-700'
        : saveState === 'error'
          ? 'text-red-600'
          : 'text-pine/70';

  const saveLabel =
    saveState === 'saving'
      ? 'Saving...'
      : saveState === 'saved'
        ? formatSavedTimestamp(lastSavedAt)
        : saveState === 'error'
          ? saveError || 'Save failed'
          : 'Waiting for changes';

  return (
    <main className="mx-auto flex w-full max-w-7xl flex-col gap-5 overflow-x-hidden px-4 py-6 sm:px-6 lg:px-8">
      <section className="panel flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-[0.12em] text-pine/70">Project Studio</p>
          <h1 className="text-2xl font-semibold text-ink">{isNew && !projectId ? 'Create Project' : 'Edit Project'}</h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link href="/admin/projects" className="btn-secondary">
            Back to Admin
          </Link>
          <Link href="/admin/settings" className="btn-secondary">
            Settings
          </Link>
          <button
            type="button"
            className="btn-secondary"
            disabled={isDeleting}
            onClick={() => {
              setProject((prev) => ({
                ...prev,
                status: prev.status === 'published' ? 'draft' : 'published'
              }));
              setDirtyVersion((prev) => prev + 1);
            }}
          >
            {project.status === 'published' ? 'Unpublish' : 'Publish'}
          </button>
          {projectId ? (
            <button
              type="button"
              className="btn-secondary border-red-300 text-red-700 hover:border-red-400 hover:text-red-800"
              onClick={() => setIsDeleteModalOpen(true)}
              disabled={isDeleting}
            >
              {isDeleting ? 'Deleting...' : 'Delete Project'}
            </button>
          ) : null}
          <button type="button" className="btn-primary" onClick={saveProject} disabled={isDeleting}>
            Save Now
          </button>
        </div>
      </section>

      <section className="panel grid gap-3 lg:grid-cols-2">
        <input
          className="input"
          value={project.title}
          placeholder="Project title"
          onChange={(event) => setField('title', event.target.value)}
        />
        <div className="flex min-w-0 gap-2">
          <input
            className="input min-w-0"
            value={project.slug}
            placeholder="project-slug"
            onChange={(event) => setField('slug', event.target.value)}
          />
          <button
            type="button"
            className="btn-secondary whitespace-nowrap"
            onClick={() => setField('slug', slugify(project.title || 'untitled-project', { lower: true, strict: true }))}
          >
            Generate
          </button>
        </div>

        <textarea
          className="input min-h-24 lg:col-span-2"
          value={project.summary}
          placeholder="Summary"
          onChange={(event) => setField('summary', event.target.value)}
        />

        <input
          className="input"
          value={project.tagsInput}
          placeholder="Tags (comma separated)"
          onChange={(event) => setField('tagsInput', event.target.value)}
        />

        <select className="input" value={project.track} onChange={(event) => setField('track', event.target.value)}>
          <option value="dev">Developer</option>
          <option value="sc">Cybersecurity</option>
        </select>

        <select className="input" value={project.status} onChange={(event) => setField('status', event.target.value)}>
          <option value="draft">Draft</option>
          <option value="published">Published</option>
        </select>

        <label className="flex items-center gap-2 rounded-xl border border-mint/70 px-3 py-2 text-sm text-ink">
          <input
            type="checkbox"
            checked={Boolean(project.featured)}
            onChange={(event) => setField('featured', event.target.checked)}
          />
          Featured project
        </label>

        <div className="grid gap-2 lg:col-span-2 lg:grid-cols-[1fr_auto]">
          <input
            className="input"
            value={project.coverImage?.url || ''}
            placeholder="Cover image URL"
            onChange={(event) =>
              setCoverImage({
                ...(project.coverImage || {}),
                url: event.target.value
              })
            }
          />
          <input
            className="input"
            type="file"
            accept="image/*"
            onChange={async (event) => {
              const file = event.target.files?.[0];
              const uploaded = await uploadAsset(file, 'image');

              if (!uploaded) {
                return;
              }

              setCoverImage({
                assetId: uploaded._id,
                url: uploaded.url
              });
            }}
          />
        </div>
      </section>

      <section className="panel space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            {viewModes.map((item) => (
              <button
                key={item.key}
                type="button"
                className={clsx('btn', mode === item.key ? 'btn-primary' : 'btn-secondary')}
                onClick={() => setMode(item.key)}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className={clsx('text-sm font-medium', saveTone)}>
            {saveLabel}
            {isUploading ? <span className="ml-2 text-pine/70">Uploading...</span> : null}
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn-secondary" onClick={() => editor?.chain().focus().toggleBold().run()}>
            Bold
          </button>
          <button type="button" className="btn-secondary" onClick={() => editor?.chain().focus().toggleItalic().run()}>
            Italic
          </button>
          <button type="button" className="btn-secondary" onClick={() => editor?.chain().focus().toggleUnderline().run()}>
            Underline
          </button>
          <button type="button" className="btn-secondary" onClick={() => editor && applyLink(editor)}>
            Link
          </button>
          <button type="button" className="btn-secondary" onClick={() => editor?.chain().focus().toggleHeading({ level: 1 }).run()}>
            H1
          </button>
          <button type="button" className="btn-secondary" onClick={() => editor?.chain().focus().toggleHeading({ level: 2 }).run()}>
            H2
          </button>
          <button type="button" className="btn-secondary" onClick={() => editor?.chain().focus().toggleBulletList().run()}>
            Bullet List
          </button>
          <button type="button" className="btn-secondary" onClick={() => editor?.chain().focus().toggleOrderedList().run()}>
            Numbered List
          </button>
          <button type="button" className="btn-secondary" onClick={() => editor?.chain().focus().setCallout().run()}>
            Callout
          </button>
          <button type="button" className="btn-secondary" onClick={() => editor?.chain().focus().toggleCodeBlock().run()}>
            Code
          </button>
          <button type="button" className="btn-secondary" onClick={() => editor?.chain().focus().setHorizontalRule().run()}>
            Divider
          </button>
          <button type="button" className="btn-secondary" onClick={openImageUpload}>
            Image
          </button>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => {
              const input = window.prompt('Paste video URL');
              const url = sanitizeEmbedUrl(input || '');

              if (!url || !editor) {
                return;
              }

              editor
                .chain()
                .focus()
                .setVideoEmbed({
                  url,
                  title: 'Embedded video',
                  size: 'content',
                  align: 'center'
                })
                .run();
            }}
          >
            Video
          </button>
          <button type="button" className="btn-secondary" onClick={openFileUpload}>
            File
          </button>
        </div>

        <div className="rounded-2xl border border-line bg-card/80 p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-pine/70">
              Media Layout {selectedMedia ? `· ${selectedMedia.type === 'image' ? 'Image' : 'Video'}` : ''}
            </p>
            {!selectedMedia ? <span className="text-xs text-pine/70">Select an image or video block to edit layout</span> : null}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="flex flex-wrap gap-2">
              {MEDIA_SIZES.map((size) => (
                <button
                  key={size}
                  type="button"
                  className={clsx(
                    'btn',
                    selectedMedia?.size === size ? 'btn-primary' : 'btn-secondary',
                    !selectedMedia ? 'cursor-not-allowed opacity-50' : ''
                  )}
                  onClick={() => applySelectedMediaLayout({ size })}
                  disabled={!selectedMedia}
                >
                  {size === 'content' ? 'Content' : size === 'wide' ? 'Wide' : 'Full'}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap gap-2 sm:justify-end">
              {MEDIA_ALIGNS.map((align) => (
                <button
                  key={align}
                  type="button"
                  className={clsx(
                    'btn',
                    selectedMedia?.align === align ? 'btn-primary' : 'btn-secondary',
                    !selectedMedia ? 'cursor-not-allowed opacity-50' : ''
                  )}
                  onClick={() => applySelectedMediaLayout({ align })}
                  disabled={!selectedMedia}
                >
                  {align[0].toUpperCase()}
                  {align.slice(1)}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className={clsx(mode === 'split' ? 'grid gap-4 xl:grid-cols-2' : '')}>
          {mode !== 'preview' ? (
            <div className="relative">
              {editor ? (
                <DragHandle editor={editor}>
                  <div className="rounded-md border border-line bg-fog/95 px-2 py-1 text-xs text-pine/70">Drag</div>
                </DragHandle>
              ) : null}
              <div className="overflow-x-auto">
                <EditorContent editor={editor} />
              </div>
            </div>
          ) : null}

          {mode !== 'edit' ? (
            <div className="rounded-2xl border border-line bg-card/92 px-6 py-6 shadow-panel">
              <article className="space-y-5">
                <h2 className="text-4xl font-semibold tracking-tight text-ink">{project.title || 'Untitled Project'}</h2>
                {project.summary ? <p className="text-lg leading-7 text-pine/85">{project.summary}</p> : null}
                {asTagArray(project.tagsInput).length ? (
                  <div className="flex flex-wrap gap-2 text-xs text-moss">
                    {asTagArray(project.tagsInput).map((tag) => (
                      <span key={tag} className="rounded-full border border-line bg-mint/50 px-3 py-1">
                        {tag}
                      </span>
                    ))}
                  </div>
                ) : null}
              </article>

              {project.coverImage?.url ? (
                <img src={project.coverImage.url} alt={project.title || 'Project cover'} className="mt-6 block h-auto w-full rounded-2xl border border-line" />
              ) : null}

              <section className="mt-8 space-y-6">
                {previewBlocks.map((block) => (
                  <ProjectBlockRenderer key={block.id} block={block} />
                ))}
              </section>
            </div>
          ) : null}
        </div>
      </section>

      <input
        ref={imageInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={async (event) => {
          const file = event.target.files?.[0];
          const uploaded = await uploadAsset(file, 'image');

          if (!uploaded || !editor) {
            return;
          }

          editor
            .chain()
            .focus()
            .setImage({
              src: uploaded.url,
              alt: uploaded.originalFilename || 'Image',
              size: 'content',
              align: 'center'
            })
            .run();
        }}
      />

      <input
        ref={fileInputRef}
        type="file"
        className="hidden"
        onChange={async (event) => {
          const file = event.target.files?.[0];
          const uploaded = await uploadAsset(file, 'file');

          if (!uploaded || !editor) {
            return;
          }

          editor
            .chain()
            .focus()
            .setFileAttachment({
              url: uploaded.url,
              label: uploaded.originalFilename || 'Attachment'
            })
            .run();
        }}
      />

      <ConfirmModal
        open={isDeleteModalOpen}
        title="Delete Project"
        message="Are you sure you want to permanently delete this project?"
        confirmLabel="Delete"
        onCancel={() => {
          if (!isDeleting) {
            setIsDeleteModalOpen(false);
          }
        }}
        onConfirm={async () => {
          setIsDeleteModalOpen(false);
          await deleteProject();
        }}
        isLoading={isDeleting}
        tone="danger"
      />
    </main>
  );
}
