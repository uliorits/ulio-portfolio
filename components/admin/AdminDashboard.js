'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import slugify from 'slugify';
import ConfirmModal from '@/components/admin/ConfirmModal';

const SECTION_KEYS = {
  dev: ['featuredProjects', 'technicalCapabilities', 'about', 'resume'],
  sc: ['coreSecurityCapabilities', 'securityProjects', 'certifications', 'toolsFrameworks', 'aboutApproach']
};

const SECTION_LABELS = {
  featuredProjects: 'Featured Projects',
  technicalCapabilities: 'Technical Capabilities',
  about: 'About',
  resume: 'Resume',
  coreSecurityCapabilities: 'Core Security Capabilities',
  securityProjects: 'Security Projects',
  certifications: 'Certifications',
  toolsFrameworks: 'Tools & Frameworks',
  aboutApproach: 'Approach'
};

const FEATURED_PROJECT_LIMIT = 5;

function deepClone(value) {
  return JSON.parse(JSON.stringify(value));
}

function sanitizeLinkItems(items = []) {
  return (items || [])
    .map((item) => ({
      label: String(item?.label || '').trim(),
      url: String(item?.url || '').trim()
    }))
    .filter((item) => item.label && item.url);
}

function trackDefaults(track) {
  return {
    track,
    hero: {
      name: 'Ulio',
      role: track === 'dev' ? 'Full-Stack Developer & UI Engineer' : 'Cybersecurity Engineer',
      subtitle: track === 'dev' ? '' : 'Focused on Defensive Security & Cloud Infrastructure Protection',
      ctas: []
    },
    sectionVisibility: Object.fromEntries(SECTION_KEYS[track].map((key) => [key, true])),
    sectionOrder: [...SECTION_KEYS[track]],
    socialLinks: [],
    resumeAsset: {
      url: '',
      label: ''
    },
    featuredProjectIds: [],
    theme: {
      accentColor: track === 'dev' ? '#33d07a' : '#4fe694'
    },
    about: {
      heading: track === 'dev' ? 'About' : 'Approach',
      body: ''
    }
  };
}

function globalDefaults() {
  return {
    identity: {
      name: 'Ulio',
      email: '',
      phone: '',
      location: '',
      tagline: ''
    },
    contact: {
      website: '',
      github: '',
      linkedin: ''
    }
  };
}

function makeTempId(prefix) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function matchEntity(candidate, target) {
  if (target._id) {
    return candidate._id === target._id;
  }

  return Boolean(target._tempId && candidate._tempId === target._tempId);
}

function emptyProject(track) {
  return {
    track,
    title: '',
    slug: '',
    summary: '',
    tags: [],
    status: 'draft',
    featured: false,
    coverImage: {
      url: ''
    },
    blocks: []
  };
}

function defaultBlockData(type) {
  if (type === 'heading') {
    return { text: 'Heading', level: 2 };
  }

  if (type === 'paragraph') {
    return { text: 'Paragraph text' };
  }

  if (type === 'image') {
    return { url: '', alt: '', caption: '' };
  }

  if (type === 'videoEmbed') {
    return { url: '', title: '' };
  }

  if (type === 'fileAttachment') {
    return { label: 'Attachment', url: '' };
  }

  if (type === 'list') {
    return { style: 'bulleted', items: [''] };
  }

  if (type === 'codeBlock') {
    return { language: 'plaintext', code: '' };
  }

  if (type === 'callout') {
    return { text: '', tone: 'info' };
  }

  return {};
}

function buildTrackSettingsMap(items = []) {
  const devSettings = items.find((item) => item.track === 'dev') || {};
  const scSettings = items.find((item) => item.track === 'sc') || {};

  return {
    dev: {
      ...trackDefaults('dev'),
      ...devSettings,
      featuredProjectIds: (devSettings.featuredProjectIds || []).slice(0, FEATURED_PROJECT_LIMIT)
    },
    sc: {
      ...trackDefaults('sc'),
      ...scSettings,
      featuredProjectIds: (scSettings.featuredProjectIds || []).slice(0, FEATURED_PROJECT_LIMIT)
    }
  };
}

function buildFooterMap(items = []) {
  return {
    dev: items.find((item) => item.track === 'dev') || { track: 'dev', links: [] },
    sc: items.find((item) => item.track === 'sc') || { track: 'sc', links: [] }
  };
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

function SectionOrderEditor({ track, settings, onChange }) {
  const move = (index, direction) => {
    const next = [...settings.sectionOrder];
    const target = index + direction;

    if (target < 0 || target >= next.length) {
      return;
    }

    [next[index], next[target]] = [next[target], next[index]];

    onChange({
      ...settings,
      sectionOrder: next
    });
  };

  return (
    <div className="space-y-2">
      {settings.sectionOrder.map((key, index) => (
        <div key={key} className="flex items-center justify-between rounded-xl border border-mint/70 px-3 py-2">
          <span className="text-sm text-ink">{SECTION_LABELS[key] || key}</span>
          <div className="flex gap-2">
            <button className="btn-secondary px-2 py-1 text-xs" type="button" onClick={() => move(index, -1)}>
              Up
            </button>
            <button className="btn-secondary px-2 py-1 text-xs" type="button" onClick={() => move(index, 1)}>
              Down
            </button>
          </div>
        </div>
      ))}

      {SECTION_KEYS[track]
        .filter((key) => !settings.sectionOrder.includes(key))
        .map((key) => (
          <button
            key={key}
            type="button"
            className="btn-secondary text-xs"
            onClick={() =>
              onChange({
                ...settings,
                sectionOrder: [...settings.sectionOrder, key]
              })
            }
          >
            Add {SECTION_LABELS[key]}
          </button>
        ))}
    </div>
  );
}

function LinkEditor({ items, onChange, label }) {
  const [draft, setDraft] = useState({ label: '', url: '' });
  const [draftError, setDraftError] = useState('');

  const updateItem = (index, field, value) => {
    onChange(items.map((item, itemIndex) => (itemIndex === index ? { ...item, [field]: value } : item)));
  };

  const addItem = () => {
    const nextItem = {
      label: draft.label.trim(),
      url: draft.url.trim()
    };

    if (!nextItem.label || !nextItem.url) {
      setDraftError('Add both a label and a URL before adding the link.');
      return;
    }

    onChange([...(items || []), nextItem]);
    setDraft({ label: '', url: '' });
    setDraftError('');
  };

  return (
    <div className="space-y-3">
      {(items || []).map((item, index) => (
        <div key={`${label}-${index}`} className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
          <input
            className="input"
            value={item.label || ''}
            placeholder="Label"
            onChange={(event) => updateItem(index, 'label', event.target.value)}
          />
          <input
            className="input"
            value={item.url || ''}
            placeholder="https:// or /path"
            onChange={(event) => updateItem(index, 'url', event.target.value)}
          />
          <button
            type="button"
            className="btn-secondary"
            onClick={() => onChange(items.filter((_, itemIndex) => itemIndex !== index))}
          >
            Remove
          </button>
        </div>
      ))}

      <div className="rounded-2xl border border-dashed border-line bg-fog/60 p-3">
        <div className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
          <input
            className="input"
            value={draft.label}
            placeholder="New link label"
            onChange={(event) => {
              setDraft((prev) => ({
                ...prev,
                label: event.target.value
              }));
              setDraftError('');
            }}
          />
          <input
            className="input"
            value={draft.url}
            placeholder="https:// or /path"
            onChange={(event) => {
              setDraft((prev) => ({
                ...prev,
                url: event.target.value
              }));
              setDraftError('');
            }}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault();
                addItem();
              }
            }}
          />
          <button type="button" className="btn-secondary" onClick={addItem}>
            Add To UI
          </button>
        </div>
        {draftError ? <p className="mt-2 text-xs text-red-400">{draftError}</p> : null}
      </div>
    </div>
  );
}

function BlockEditor({ blocks, onChange }) {
  const updateBlock = (index, nextBlock) => {
    const next = [...blocks];
    next[index] = nextBlock;
    onChange(next);
  };

  const updateData = (index, field, value) => {
    const block = blocks[index];
    updateBlock(index, {
      ...block,
      data: {
        ...(block.data || {}),
        [field]: value
      }
    });
  };

  const move = (index, direction) => {
    const next = [...blocks];
    const target = index + direction;

    if (target < 0 || target >= next.length) {
      return;
    }

    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  };

  return (
    <div className="space-y-3">
      {blocks.map((block, index) => (
        <div key={block.id || index} className="rounded-2xl border border-line bg-card/90 p-4">
          <div className="mb-3 grid gap-2 sm:grid-cols-[1fr_auto_auto_auto]">
            <select
              className="input"
              value={block.type}
              onChange={(event) =>
                updateBlock(index, {
                  ...block,
                  type: event.target.value,
                  data: defaultBlockData(event.target.value)
                })
              }
            >
              {['heading', 'paragraph', 'image', 'videoEmbed', 'fileAttachment', 'list', 'codeBlock', 'divider', 'callout'].map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
            <button className="btn-secondary" type="button" onClick={() => move(index, -1)}>
              Up
            </button>
            <button className="btn-secondary" type="button" onClick={() => move(index, 1)}>
              Down
            </button>
            <button
              className="btn-secondary"
              type="button"
              onClick={() => onChange(blocks.filter((_, blockIndex) => blockIndex !== index))}
            >
              Delete
            </button>
          </div>

          {block.type === 'heading' ? (
            <div className="grid gap-2 sm:grid-cols-[1fr_120px]">
              <input
                className="input"
                value={block.data?.text || ''}
                placeholder="Heading text"
                onChange={(event) => updateData(index, 'text', event.target.value)}
              />
              <input
                className="input"
                type="number"
                min="1"
                max="4"
                value={block.data?.level || 2}
                onChange={(event) => updateData(index, 'level', Number(event.target.value || 2))}
              />
            </div>
          ) : null}

          {block.type === 'paragraph' ? (
            <textarea
              className="input min-h-28"
              value={block.data?.text || ''}
              onChange={(event) => updateData(index, 'text', event.target.value)}
            />
          ) : null}

          {block.type === 'image' ? (
            <div className="space-y-2">
              <input
                className="input"
                value={block.data?.url || ''}
                placeholder="Image URL"
                onChange={(event) => updateData(index, 'url', event.target.value)}
              />
              <input
                className="input"
                value={block.data?.alt || ''}
                placeholder="Alt text"
                onChange={(event) => updateData(index, 'alt', event.target.value)}
              />
              <input
                className="input"
                value={block.data?.caption || ''}
                placeholder="Caption"
                onChange={(event) => updateData(index, 'caption', event.target.value)}
              />
            </div>
          ) : null}

          {block.type === 'videoEmbed' ? (
            <div className="space-y-2">
              <input
                className="input"
                value={block.data?.url || ''}
                placeholder="Embed URL"
                onChange={(event) => updateData(index, 'url', event.target.value)}
              />
              <input
                className="input"
                value={block.data?.title || ''}
                placeholder="Video title"
                onChange={(event) => updateData(index, 'title', event.target.value)}
              />
            </div>
          ) : null}

          {block.type === 'fileAttachment' ? (
            <div className="space-y-2">
              <input
                className="input"
                value={block.data?.label || ''}
                placeholder="Label"
                onChange={(event) => updateData(index, 'label', event.target.value)}
              />
              <input
                className="input"
                value={block.data?.url || ''}
                placeholder="File URL"
                onChange={(event) => updateData(index, 'url', event.target.value)}
              />
            </div>
          ) : null}

          {block.type === 'list' ? (
            <div className="space-y-2">
              <select
                className="input"
                value={block.data?.style || 'bulleted'}
                onChange={(event) => updateData(index, 'style', event.target.value)}
              >
                <option value="bulleted">Bulleted</option>
                <option value="numbered">Numbered</option>
              </select>
              <textarea
                className="input min-h-28"
                value={(block.data?.items || []).join('\n')}
                onChange={(event) =>
                  updateData(
                    index,
                    'items',
                    event.target.value
                      .split('\n')
                      .map((item) => item.trim())
                      .filter(Boolean)
                  )
                }
                placeholder="One item per line"
              />
            </div>
          ) : null}

          {block.type === 'codeBlock' ? (
            <div className="space-y-2">
              <input
                className="input"
                value={block.data?.language || ''}
                placeholder="Language"
                onChange={(event) => updateData(index, 'language', event.target.value)}
              />
              <textarea
                className="input min-h-32 font-mono"
                value={block.data?.code || ''}
                onChange={(event) => updateData(index, 'code', event.target.value)}
              />
            </div>
          ) : null}

          {block.type === 'callout' ? (
            <textarea
              className="input min-h-24"
              value={block.data?.text || ''}
              placeholder="Callout text"
              onChange={(event) => updateData(index, 'text', event.target.value)}
            />
          ) : null}
        </div>
      ))}

      <button
        type="button"
        className="btn-secondary"
        onClick={() =>
          onChange([
            ...blocks,
            {
              id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              type: 'paragraph',
              data: defaultBlockData('paragraph')
            }
          ])
        }
      >
        Add Block
      </button>
    </div>
  );
}

export default function AdminDashboard({ initialData, sessionEmail }) {
  const [scope, setScope] = useState('dev');
  const [trackSettingsMap, setTrackSettingsMap] = useState(() => buildTrackSettingsMap(initialData.trackSettings));
  const [footerMap, setFooterMap] = useState(() => buildFooterMap(initialData.footerLinks));
  const [globalSettings, setGlobalSettings] = useState(() => ({
    ...globalDefaults(),
    ...(initialData.globalSettings || {})
  }));
  const [projects, setProjects] = useState(initialData.projects || []);
  const [assets, setAssets] = useState(initialData.assets || []);
  const [groups, setGroups] = useState(initialData.groups || []);
  const [skills, setSkills] = useState(initialData.skills || []);
  const [certifications, setCertifications] = useState(initialData.certifications || []);
  const [projectDraft, setProjectDraft] = useState(null);
  const [isNewProject, setIsNewProject] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [isBusy, setIsBusy] = useState(false);
  const [uploadKind, setUploadKind] = useState('file');
  const [pendingDeleteProject, setPendingDeleteProject] = useState(null);
  const [isDeletingProject, setIsDeletingProject] = useState(false);
  const [activeProjectActionId, setActiveProjectActionId] = useState('');

  const scopedTrack = scope === 'global' ? 'dev' : scope;

  const scopedProjects = useMemo(
    () => projects.filter((project) => project.track === scopedTrack).sort((a, b) => a.title.localeCompare(b.title)),
    [projects, scopedTrack]
  );

  const scopedGroups = useMemo(
    () => groups.filter((group) => group.track === scopedTrack).sort((a, b) => a.order - b.order),
    [groups, scopedTrack]
  );

  const scopedSkills = useMemo(
    () => skills.filter((skill) => skill.track === scopedTrack).sort((a, b) => a.order - b.order),
    [skills, scopedTrack]
  );

  const scopedCertifications = useMemo(
    () => certifications.filter((certification) => certification.track === 'sc').sort((a, b) => a.order - b.order),
    [certifications]
  );

  useEffect(() => {
    if (scope === 'global') {
      return;
    }

    if (!projectDraft || projectDraft.track !== scope) {
      if (scopedProjects.length) {
        setProjectDraft(deepClone(scopedProjects[0]));
        setIsNewProject(false);
      } else {
        setProjectDraft(emptyProject(scope));
        setIsNewProject(true);
      }
    }
  }, [scope, scopedProjects, projectDraft]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);

    if (params.get('deleted') === '1') {
      setStatus('Project deleted');
      params.delete('deleted');

      const nextQuery = params.toString();
      const nextUrl = `${window.location.pathname}${nextQuery ? `?${nextQuery}` : ''}${window.location.hash}`;
      window.history.replaceState({}, '', nextUrl);
    }
  }, []);

  const setStatus = (message) => {
    setErrorMessage('');
    setStatusMessage(message);
  };

  const setError = (message) => {
    setStatusMessage('');
    setErrorMessage(message);
  };

  const updateTrackSettings = (track, next) => {
    setTrackSettingsMap((prev) => ({
      ...prev,
      [track]: next
    }));
  };

  const updateFooter = (track, links) => {
    setFooterMap((prev) => ({
      ...prev,
      [track]: {
        track,
        links
      }
    }));
  };

  const uploadAsset = async (file, track, kind = 'file') => {
    if (!file) {
      return null;
    }

    const formData = new FormData();
    formData.append('file', file);
    formData.append('track', track || 'global');
    formData.append('kind', kind);

    setIsBusy(true);

    try {
      const uploaded = await apiRequest('/api/admin/assets/upload', {
        method: 'POST',
        body: formData
      });

      setAssets((prev) => [uploaded, ...prev]);
      setStatus('Asset uploaded.');
      return uploaded;
    } catch (error) {
      setError(error.message);
      return null;
    } finally {
      setIsBusy(false);
    }
  };

  const deleteAsset = async (assetId) => {
    if (!assetId) {
      return;
    }

    const shouldDelete = window.confirm('Delete this file from the media library? This will also remove it from Cloudinary.');

    if (!shouldDelete) {
      return;
    }

    setIsBusy(true);

    try {
      await apiRequest(`/api/admin/assets/${assetId}`, {
        method: 'DELETE'
      });

      setAssets((prev) => prev.filter((asset) => asset._id !== assetId));
      setStatus('Asset deleted.');
    } catch (error) {
      setError(error.message);
    } finally {
      setIsBusy(false);
    }
  };

  const saveGlobalSettings = async () => {
    setIsBusy(true);

    try {
      const saved = await apiRequest('/api/admin/settings/global', {
        method: 'PUT',
        body: JSON.stringify(globalSettings)
      });

      setGlobalSettings(saved);
      setStatus('Global settings saved.');
    } catch (error) {
      setError(error.message);
    } finally {
      setIsBusy(false);
    }
  };

  const saveTrackSettings = async (track) => {
    setIsBusy(true);

    try {
      const payload = {
        ...trackSettingsMap[track],
        track,
        hero: {
          ...trackSettingsMap[track].hero,
          ctas: sanitizeLinkItems(trackSettingsMap[track].hero?.ctas || [])
        },
        socialLinks: sanitizeLinkItems(trackSettingsMap[track].socialLinks || []),
        featuredProjectIds: (trackSettingsMap[track].featuredProjectIds || []).filter(Boolean).slice(0, FEATURED_PROJECT_LIMIT),
        footerLinks: sanitizeLinkItems(footerMap[track]?.links || [])
      };

      const saved = await apiRequest(`/api/admin/settings/track/${track}`, {
        method: 'PUT',
        body: JSON.stringify(payload)
      });

      updateTrackSettings(track, saved.settings);
      updateFooter(track, saved.footer.links || []);
      setStatus(`${track.toUpperCase()} settings saved.`);
    } catch (error) {
      setError(error.message);
    } finally {
      setIsBusy(false);
    }
  };

  const resetProjectDraft = (track) => {
    setProjectDraft(emptyProject(track));
    setIsNewProject(true);
  };

  const selectProject = (project) => {
    setProjectDraft(deepClone(project));
    setIsNewProject(false);
  };

  const saveProject = async () => {
    if (!projectDraft) {
      return;
    }

    const payload = deepClone(projectDraft);

    if (!payload.slug && payload.title) {
      payload.slug = slugify(payload.title, { lower: true, strict: true });
      setProjectDraft(payload);
    }

    payload.tags = (Array.isArray(payload.tags) ? payload.tags : [])
      .map((tag) => String(tag).trim())
      .filter(Boolean);

    payload.blocks = (payload.blocks || []).map((block) => ({
      ...block,
      id: block.id || `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
    }));

    setIsBusy(true);

    try {
      const saved = await apiRequest(
        isNewProject ? '/api/admin/projects' : `/api/admin/projects/${projectDraft._id}`,
        {
          method: isNewProject ? 'POST' : 'PUT',
          body: JSON.stringify(payload)
        }
      );

      setProjects((prev) => {
        if (isNewProject) {
          return [saved, ...prev];
        }

        return prev.map((item) => (item._id === saved._id ? saved : item));
      });

      setProjectDraft(deepClone(saved));
      setIsNewProject(false);
      setStatus('Project saved.');
    } catch (error) {
      setError(error.message);
    } finally {
      setIsBusy(false);
    }
  };

  const toggleProjectStatus = async (project) => {
    if (!project?._id) {
      return;
    }

    const payload = {
      track: project.track,
      title: project.title || 'Untitled Project',
      slug: project.slug,
      summary: project.summary || '',
      tags: Array.isArray(project.tags) ? project.tags : [],
      status: project.status === 'published' ? 'draft' : 'published',
      featured: Boolean(project.featured),
      coverImage: project.coverImage?.url ? project.coverImage : { url: '' },
      blocks: Array.isArray(project.blocks) ? project.blocks : []
    };

    setIsBusy(true);
    setActiveProjectActionId(project._id);

    try {
      const updated = await apiRequest(`/api/admin/projects/${project._id}`, {
        method: 'PUT',
        body: JSON.stringify(payload)
      });

      setProjects((prev) => prev.map((item) => (item._id === updated._id ? updated : item)));
      setStatus(updated.status === 'published' ? 'Project published.' : 'Project moved to draft.');
    } catch (error) {
      setError(error.message);
    } finally {
      setIsBusy(false);
      setActiveProjectActionId('');
    }
  };

  const confirmDeleteProject = async () => {
    if (!pendingDeleteProject?._id) {
      return;
    }

    setIsBusy(true);
    setIsDeletingProject(true);
    setActiveProjectActionId(pendingDeleteProject._id);

    try {
      await apiRequest(`/api/admin/projects/${pendingDeleteProject._id}`, { method: 'DELETE' });
      setProjects((prev) => prev.filter((item) => item._id !== pendingDeleteProject._id));
      const deletedId = String(pendingDeleteProject._id);

      if (String(projectDraft?._id || '') === deletedId) {
        resetProjectDraft(scopedTrack);
      }

      setTrackSettingsMap((prev) => ({
        dev: {
          ...prev.dev,
          featuredProjectIds: (prev.dev?.featuredProjectIds || []).filter((id) => String(id) !== deletedId)
        },
        sc: {
          ...prev.sc,
          featuredProjectIds: (prev.sc?.featuredProjectIds || []).filter((id) => String(id) !== deletedId)
        }
      }));
      setPendingDeleteProject(null);
      setStatus('Project deleted');
    } catch (error) {
      setError(error.message);
    } finally {
      setIsBusy(false);
      setIsDeletingProject(false);
      setActiveProjectActionId('');
    }
  };

  const deleteProject = async () => {
    if (!projectDraft?._id) {
      return;
    }

    setPendingDeleteProject(projectDraft);
  };

  const saveGroup = async (group) => {
    try {
      const saved = await apiRequest(group._id ? `/api/admin/skills/groups/${group._id}` : '/api/admin/skills/groups', {
        method: group._id ? 'PUT' : 'POST',
        body: JSON.stringify(group)
      });

      setGroups((prev) => {
        if (!group._id) {
          return prev.map((item) => (matchEntity(item, group) ? saved : item));
        }

        return prev.map((item) => (item._id === saved._id ? saved : item));
      });

      setStatus('Skill group saved.');
    } catch (error) {
      setError(error.message);
    }
  };

  const deleteGroup = async (groupId) => {
    try {
      await apiRequest(`/api/admin/skills/groups/${groupId}`, { method: 'DELETE' });
      setGroups((prev) => prev.filter((item) => item._id !== groupId));
      setSkills((prev) => prev.filter((item) => item.groupId !== groupId));
      setStatus('Skill group deleted.');
    } catch (error) {
      setError(error.message);
    }
  };

  const saveSkill = async (skill) => {
    try {
      const saved = await apiRequest(skill._id ? `/api/admin/skills/${skill._id}` : '/api/admin/skills', {
        method: skill._id ? 'PUT' : 'POST',
        body: JSON.stringify(skill)
      });

      setSkills((prev) => {
        if (!skill._id) {
          return prev.map((item) => (matchEntity(item, skill) ? saved : item));
        }

        return prev.map((item) => (item._id === saved._id ? saved : item));
      });

      setStatus('Skill saved.');
    } catch (error) {
      setError(error.message);
    }
  };

  const deleteSkill = async (skillId) => {
    try {
      await apiRequest(`/api/admin/skills/${skillId}`, { method: 'DELETE' });
      setSkills((prev) => prev.filter((item) => item._id !== skillId));
      setStatus('Skill deleted.');
    } catch (error) {
      setError(error.message);
    }
  };

  const saveCertification = async (certification) => {
    try {
      const saved = await apiRequest(
        certification._id ? `/api/admin/certifications/${certification._id}` : '/api/admin/certifications',
        {
          method: certification._id ? 'PUT' : 'POST',
          body: JSON.stringify(certification)
        }
      );

      setCertifications((prev) => {
        if (!certification._id) {
          return prev.map((item) => (matchEntity(item, certification) ? saved : item));
        }

        return prev.map((item) => (item._id === saved._id ? saved : item));
      });

      setStatus('Certification saved.');
    } catch (error) {
      setError(error.message);
    }
  };

  const deleteCertification = async (certificationId) => {
    try {
      await apiRequest(`/api/admin/certifications/${certificationId}`, { method: 'DELETE' });
      setCertifications((prev) => prev.filter((item) => item._id !== certificationId));
      setStatus('Certification deleted.');
    } catch (error) {
      setError(error.message);
    }
  };

  const logout = async () => {
    await fetch('/api/admin/logout', { method: 'POST' });
    window.location.href = '/ulio/dev';
  };

  return (
    <main className="mx-auto flex w-full max-w-7xl flex-col gap-6 overflow-x-hidden px-4 py-6 sm:px-6 lg:px-8">
      <section className="panel flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-ink">Ulio Admin</h1>
          <p className="text-sm text-pine/75">Signed in as {sessionEmail || 'admin'}</p>
        </div>
        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto sm:justify-end">
          <Link href="/admin/settings" className="btn-secondary">
            Settings
          </Link>
          {['dev', 'sc', 'global'].map((item) => (
            <button
              key={item}
              type="button"
              className={`btn ${scope === item ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setScope(item)}
            >
              {item.toUpperCase()}
            </button>
          ))}
          <button className="btn-secondary" type="button" onClick={logout}>
            Logout
          </button>
        </div>
      </section>

      {statusMessage ? <p className="rounded-xl border border-line bg-card/90 px-4 py-3 text-sm text-moss">{statusMessage}</p> : null}
      {errorMessage ? <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{errorMessage}</p> : null}

      {scope === 'global' ? (
        <section className="panel space-y-4">
          <h2 className="text-xl font-semibold text-ink">Global Settings</h2>
          <div className="grid gap-3 md:grid-cols-2">
            <input
              className="input"
              value={globalSettings.identity?.name || ''}
              placeholder="Display Name"
              onChange={(event) =>
                setGlobalSettings((prev) => ({
                  ...prev,
                  identity: {
                    ...prev.identity,
                    name: event.target.value
                  }
                }))
              }
            />
            <input
              className="input"
              value={globalSettings.identity?.email || ''}
              placeholder="Email"
              onChange={(event) =>
                setGlobalSettings((prev) => ({
                  ...prev,
                  identity: {
                    ...prev.identity,
                    email: event.target.value
                  }
                }))
              }
            />
            <input
              className="input"
              value={globalSettings.identity?.phone || ''}
              placeholder="Phone"
              onChange={(event) =>
                setGlobalSettings((prev) => ({
                  ...prev,
                  identity: {
                    ...prev.identity,
                    phone: event.target.value
                  }
                }))
              }
            />
            <input
              className="input"
              value={globalSettings.identity?.location || ''}
              placeholder="Location"
              onChange={(event) =>
                setGlobalSettings((prev) => ({
                  ...prev,
                  identity: {
                    ...prev.identity,
                    location: event.target.value
                  }
                }))
              }
            />
            <input
              className="input md:col-span-2"
              value={globalSettings.identity?.tagline || ''}
              placeholder="Tagline"
              onChange={(event) =>
                setGlobalSettings((prev) => ({
                  ...prev,
                  identity: {
                    ...prev.identity,
                    tagline: event.target.value
                  }
                }))
              }
            />
            <input
              className="input"
              value={globalSettings.contact?.website || ''}
              placeholder="Website"
              onChange={(event) =>
                setGlobalSettings((prev) => ({
                  ...prev,
                  contact: {
                    ...prev.contact,
                    website: event.target.value
                  }
                }))
              }
            />
            <input
              className="input"
              value={globalSettings.contact?.github || ''}
              placeholder="GitHub URL"
              onChange={(event) =>
                setGlobalSettings((prev) => ({
                  ...prev,
                  contact: {
                    ...prev.contact,
                    github: event.target.value
                  }
                }))
              }
            />
            <input
              className="input md:col-span-2"
              value={globalSettings.contact?.linkedin || ''}
              placeholder="LinkedIn URL"
              onChange={(event) =>
                setGlobalSettings((prev) => ({
                  ...prev,
                  contact: {
                    ...prev.contact,
                    linkedin: event.target.value
                  }
                }))
              }
            />
          </div>
          <button className="btn-primary" type="button" onClick={saveGlobalSettings} disabled={isBusy}>
            Save Global Settings
          </button>
        </section>
      ) : (
        <>
          <section className="panel space-y-4" style={{ '--accent': trackSettingsMap[scope].theme?.accentColor || '#2f855a' }}>
            <h2 className="text-xl font-semibold text-ink">{scope.toUpperCase()} Track Settings</h2>

            <div className="grid gap-3 md:grid-cols-2">
              <input
                className="input"
                value={trackSettingsMap[scope].hero?.name || ''}
                placeholder="Hero Name"
                onChange={(event) =>
                  updateTrackSettings(scope, {
                    ...trackSettingsMap[scope],
                    hero: {
                      ...trackSettingsMap[scope].hero,
                      name: event.target.value
                    }
                  })
                }
              />
              <input
                className="input"
                value={trackSettingsMap[scope].hero?.role || ''}
                placeholder="Hero Role"
                onChange={(event) =>
                  updateTrackSettings(scope, {
                    ...trackSettingsMap[scope],
                    hero: {
                      ...trackSettingsMap[scope].hero,
                      role: event.target.value
                    }
                  })
                }
              />
              <textarea
                className="input min-h-24 md:col-span-2"
                value={trackSettingsMap[scope].hero?.subtitle || ''}
                placeholder="Hero Subtitle"
                onChange={(event) =>
                  updateTrackSettings(scope, {
                    ...trackSettingsMap[scope],
                    hero: {
                      ...trackSettingsMap[scope].hero,
                      subtitle: event.target.value
                    }
                  })
                }
              />
            </div>

            <div className="space-y-2">
              <h3 className="text-sm font-semibold uppercase tracking-wide text-pine/70">Hero CTAs</h3>
              <LinkEditor
                items={trackSettingsMap[scope].hero?.ctas || []}
                label="cta"
                onChange={(ctas) =>
                  updateTrackSettings(scope, {
                    ...trackSettingsMap[scope],
                    hero: {
                      ...trackSettingsMap[scope].hero,
                      ctas
                    }
                  })
                }
              />
              <button className="btn-secondary text-xs" type="button" onClick={() => saveTrackSettings(scope)} disabled={isBusy}>
                Save Hero CTAs
              </button>
            </div>

            <div className="space-y-2">
              <h3 className="text-sm font-semibold uppercase tracking-wide text-pine/70">Section Visibility</h3>
              <div className="grid gap-2 sm:grid-cols-2">
                {SECTION_KEYS[scope].map((sectionKey) => (
                  <label key={sectionKey} className="flex items-center gap-2 rounded-xl border border-mint/70 px-3 py-2 text-sm">
                    <input
                      type="checkbox"
                      checked={trackSettingsMap[scope].sectionVisibility?.[sectionKey] !== false}
                      onChange={(event) =>
                        updateTrackSettings(scope, {
                          ...trackSettingsMap[scope],
                          sectionVisibility: {
                            ...trackSettingsMap[scope].sectionVisibility,
                            [sectionKey]: event.target.checked
                          }
                        })
                      }
                    />
                    {SECTION_LABELS[sectionKey]}
                  </label>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <h3 className="text-sm font-semibold uppercase tracking-wide text-pine/70">Section Order</h3>
              <SectionOrderEditor
                track={scope}
                settings={trackSettingsMap[scope]}
                onChange={(next) => updateTrackSettings(scope, next)}
              />
            </div>

            <div className="space-y-2">
              <h3 className="text-sm font-semibold uppercase tracking-wide text-pine/70">About / Approach</h3>
              <input
                className="input"
                value={trackSettingsMap[scope].about?.heading || ''}
                placeholder="Section heading"
                onChange={(event) =>
                  updateTrackSettings(scope, {
                    ...trackSettingsMap[scope],
                    about: {
                      ...trackSettingsMap[scope].about,
                      heading: event.target.value
                    }
                  })
                }
              />
              <textarea
                className="input min-h-24"
                value={trackSettingsMap[scope].about?.body || ''}
                placeholder="Body copy"
                onChange={(event) =>
                  updateTrackSettings(scope, {
                    ...trackSettingsMap[scope],
                    about: {
                      ...trackSettingsMap[scope].about,
                      body: event.target.value
                    }
                  })
                }
              />
            </div>

            <div className="space-y-2">
              <h3 className="text-sm font-semibold uppercase tracking-wide text-pine/70">Social Links</h3>
              <LinkEditor
                items={trackSettingsMap[scope].socialLinks || []}
                label="social"
                onChange={(socialLinks) =>
                  updateTrackSettings(scope, {
                    ...trackSettingsMap[scope],
                    socialLinks
                  })
                }
              />
              <button className="btn-secondary text-xs" type="button" onClick={() => saveTrackSettings(scope)} disabled={isBusy}>
                Save Social Links
              </button>
            </div>

            <div className="space-y-2">
              <h3 className="text-sm font-semibold uppercase tracking-wide text-pine/70">Footer Links</h3>
              <LinkEditor items={footerMap[scope]?.links || []} label="footer" onChange={(links) => updateFooter(scope, links)} />
              <button className="btn-secondary text-xs" type="button" onClick={() => saveTrackSettings(scope)} disabled={isBusy}>
                Save Footer Links
              </button>
            </div>

            <div className="space-y-2">
              <h3 className="text-sm font-semibold uppercase tracking-wide text-pine/70">Track Theme</h3>
              <div className="flex items-center gap-3">
                <input
                  className="h-10 w-16 rounded border border-mint"
                  type="color"
                  value={trackSettingsMap[scope].theme?.accentColor || '#2f855a'}
                  onChange={(event) =>
                    updateTrackSettings(scope, {
                      ...trackSettingsMap[scope],
                      theme: {
                        ...trackSettingsMap[scope].theme,
                        accentColor: event.target.value
                      }
                    })
                  }
                />
                <input
                  className="input"
                  value={trackSettingsMap[scope].theme?.accentColor || ''}
                  onChange={(event) =>
                    updateTrackSettings(scope, {
                      ...trackSettingsMap[scope],
                      theme: {
                        ...trackSettingsMap[scope].theme,
                        accentColor: event.target.value
                      }
                    })
                  }
                />
              </div>
            </div>

            <div className="space-y-2">
              <h3 className="text-sm font-semibold uppercase tracking-wide text-pine/70">Resume File</h3>
              <div className="grid gap-2 sm:grid-cols-[1fr_auto]">
                <input
                  className="input"
                  value={trackSettingsMap[scope].resumeAsset?.label || ''}
                  placeholder="Resume button label"
                  onChange={(event) =>
                    updateTrackSettings(scope, {
                      ...trackSettingsMap[scope],
                      resumeAsset: {
                        ...trackSettingsMap[scope].resumeAsset,
                        label: event.target.value
                      }
                    })
                  }
                />
                <input
                  type="file"
                  className="input"
                  onChange={async (event) => {
                    const file = event.target.files?.[0];
                    const uploaded = await uploadAsset(file, scope, 'resume');

                    if (!uploaded) {
                      return;
                    }

                    updateTrackSettings(scope, {
                      ...trackSettingsMap[scope],
                      resumeAsset: {
                        assetId: uploaded._id,
                        url: uploaded.url,
                        label: trackSettingsMap[scope].resumeAsset?.label || 'Open Resume'
                      }
                    });
                  }}
                />
              </div>
              {trackSettingsMap[scope].resumeAsset?.url ? (
                <a
                  href={trackSettingsMap[scope].resumeAsset.url}
                  target="_blank"
                  rel="noreferrer"
                  className="text-sm text-moss"
                >
                  Open current resume
                </a>
              ) : null}
            </div>

            <div className="space-y-2">
              <h3 className="text-sm font-semibold uppercase tracking-wide text-pine/70">Featured Projects</h3>
              <p className="text-xs text-pine/70">
                Select up to {FEATURED_PROJECT_LIMIT} published projects. These appear on the public landing page.
              </p>
              <div className="grid gap-2 sm:grid-cols-2">
                {scopedProjects
                  .filter((project) => project.status === 'published')
                  .map((project) => {
                    const selected = (trackSettingsMap[scope].featuredProjectIds || []).includes(project._id);

                    return (
                      <label key={project._id} className="flex items-center gap-2 rounded-xl border border-mint/70 px-3 py-2 text-sm">
                        <input
                          type="checkbox"
                          checked={selected}
                          onChange={(event) => {
                            const existing = trackSettingsMap[scope].featuredProjectIds || [];

                            if (event.target.checked && existing.length >= FEATURED_PROJECT_LIMIT) {
                              setError(`Select up to ${FEATURED_PROJECT_LIMIT} featured projects.`);
                              return;
                            }

                            const next = event.target.checked
                              ? [...existing, project._id]
                              : existing.filter((id) => id !== project._id);

                            updateTrackSettings(scope, {
                              ...trackSettingsMap[scope],
                              featuredProjectIds: next
                            });
                          }}
                        />
                        {project.title}
                      </label>
                    );
                  })}
              </div>
              <div className="flex items-center justify-between gap-3">
                <p className="text-xs text-pine/70">
                  {(trackSettingsMap[scope].featuredProjectIds || []).length}/{FEATURED_PROJECT_LIMIT} selected
                </p>
                <button className="btn-secondary text-xs" type="button" onClick={() => saveTrackSettings(scope)} disabled={isBusy}>
                  Save Featured Projects
                </button>
              </div>
            </div>

            <button className="btn-primary" type="button" onClick={() => saveTrackSettings(scope)} disabled={isBusy}>
              Save {scope.toUpperCase()} Settings
            </button>
          </section>

          <section className="panel space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-semibold text-ink">Projects ({scope.toUpperCase()})</h2>
              <Link href={`/admin/projects/new?track=${scope}`} className="btn-primary">
                Create Project
              </Link>
            </div>

            <p className="text-sm text-pine/75">
              Notion-style editor is enabled. Use Edit to open real-time block editing with slash commands, autosave,
              drag handles, and preview mode.
            </p>

            {scopedProjects.length ? (
              <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                {scopedProjects.map((project) => (
                  <article key={project._id} className="rounded-xl border border-line bg-card/90 p-4 shadow-panel">
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <h3 className="text-base font-semibold text-ink">{project.title}</h3>
                      <span
                        className={`rounded-full px-2 py-1 text-xs font-medium ${
                          project.status === 'published' ? 'bg-mint/60 text-moss' : 'bg-fog text-pine/80'
                        }`}
                      >
                        {project.status}
                      </span>
                    </div>
                    <p className="mb-3 max-h-16 overflow-hidden text-sm text-pine/75">{project.summary || 'No summary yet.'}</p>
                    <div className="flex flex-col items-start justify-between gap-2 sm:flex-row sm:items-center">
                      <span className="text-xs text-pine/65">{project.track.toUpperCase()}</span>
                      <div className="flex w-full flex-wrap items-center justify-end gap-2 sm:w-auto">
                        <button
                          type="button"
                          className="btn-secondary px-2 py-1 text-xs"
                          onClick={() => toggleProjectStatus(project)}
                          disabled={isBusy}
                        >
                          {activeProjectActionId === project._id && isBusy
                            ? 'Saving...'
                            : project.status === 'published'
                              ? 'Unpublish'
                              : 'Publish'}
                        </button>
                        <button
                          type="button"
                          className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2 py-1 text-xs font-medium text-red-700 hover:border-red-300 hover:bg-red-50"
                          onClick={() => setPendingDeleteProject(project)}
                          disabled={isBusy}
                        >
                          <svg viewBox="0 0 24 24" aria-hidden="true" className="h-3.5 w-3.5" fill="currentColor">
                            <path d="M9 3h6l1 2h4v2H4V5h4l1-2Zm1 7h2v8h-2v-8Zm4 0h2v8h-2v-8ZM7 10h2v8H7v-8Zm-1 11h12a2 2 0 0 0 2-2V8H4v11a2 2 0 0 0 2 2Z" />
                          </svg>
                          Delete Project
                        </button>
                        <Link href={`/admin/projects/${project._id}`} className="btn-secondary px-2 py-1 text-xs">
                          Edit
                        </Link>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <p className="text-sm text-pine/70">No projects yet for this track. Create your first one.</p>
            )}
          </section>

          {false ? (
          <section className="grid gap-4 lg:grid-cols-[320px_1fr]">
            <aside className="panel space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold text-ink">Projects ({scope.toUpperCase()})</h2>
                <button className="btn-secondary" type="button" onClick={() => resetProjectDraft(scope)}>
                  New
                </button>
              </div>

              <div className="space-y-2">
                {scopedProjects.map((project) => (
                  <button
                    key={project._id}
                    type="button"
                    className={`w-full rounded-xl border px-3 py-2 text-left text-sm ${
                      projectDraft?._id === project._id ? 'border-moss bg-mint/40' : 'border-mint/70 hover:bg-mint/20'
                    }`}
                    onClick={() => selectProject(project)}
                  >
                    <div className="font-medium text-ink">{project.title}</div>
                    <div className="text-xs text-pine/70">{project.status}</div>
                  </button>
                ))}
              </div>
            </aside>

            <div className="panel space-y-4">
              <h2 className="text-lg font-semibold text-ink">Project Editor</h2>
              {projectDraft ? (
                <>
                  <div className="grid gap-3 md:grid-cols-2">
                    <input
                      className="input"
                      value={projectDraft.title || ''}
                      placeholder="Title"
                      onChange={(event) => setProjectDraft((prev) => ({ ...prev, title: event.target.value }))}
                    />
                    <div className="flex gap-2">
                      <input
                        className="input"
                        value={projectDraft.slug || ''}
                        placeholder="slug"
                        onChange={(event) => setProjectDraft((prev) => ({ ...prev, slug: event.target.value }))}
                      />
                      <button
                        className="btn-secondary whitespace-nowrap"
                        type="button"
                        onClick={() =>
                          setProjectDraft((prev) => ({
                            ...prev,
                            slug: slugify(prev.title || '', { lower: true, strict: true })
                          }))
                        }
                      >
                        Generate
                      </button>
                    </div>
                    <textarea
                      className="input min-h-24 md:col-span-2"
                      value={projectDraft.summary || ''}
                      placeholder="Summary"
                      onChange={(event) => setProjectDraft((prev) => ({ ...prev, summary: event.target.value }))}
                    />
                    <input
                      className="input md:col-span-2"
                      value={(projectDraft.tags || []).join(', ')}
                      placeholder="Tags (comma separated)"
                      onChange={(event) =>
                        setProjectDraft((prev) => ({
                          ...prev,
                          tags: event.target.value
                            .split(',')
                            .map((item) => item.trim())
                            .filter(Boolean)
                        }))
                      }
                    />
                    <select
                      className="input"
                      value={projectDraft.status || 'draft'}
                      onChange={(event) => setProjectDraft((prev) => ({ ...prev, status: event.target.value }))}
                    >
                      <option value="draft">Draft</option>
                      <option value="published">Published</option>
                    </select>
                    <label className="flex items-center gap-2 rounded-xl border border-mint/70 px-3 py-2 text-sm">
                      <input
                        type="checkbox"
                        checked={Boolean(projectDraft.featured)}
                        onChange={(event) => setProjectDraft((prev) => ({ ...prev, featured: event.target.checked }))}
                      />
                      Featured
                    </label>
                  </div>

                  <div className="space-y-2">
                    <h3 className="text-sm font-semibold uppercase tracking-wide text-pine/70">Cover Image</h3>
                    <div className="grid gap-2 sm:grid-cols-[1fr_auto]">
                      <input
                        className="input"
                        value={projectDraft.coverImage?.url || ''}
                        placeholder="Cover URL"
                        onChange={(event) =>
                          setProjectDraft((prev) => ({
                            ...prev,
                            coverImage: {
                              ...prev.coverImage,
                              url: event.target.value
                            }
                          }))
                        }
                      />
                      <input
                        type="file"
                        className="input"
                        onChange={async (event) => {
                          const file = event.target.files?.[0];
                          const uploaded = await uploadAsset(file, scope, 'image');

                          if (!uploaded) {
                            return;
                          }

                          setProjectDraft((prev) => ({
                            ...prev,
                            coverImage: {
                              assetId: uploaded._id,
                              url: uploaded.url
                            }
                          }));
                        }}
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <h3 className="text-sm font-semibold uppercase tracking-wide text-pine/70">Project Blocks</h3>
                    <BlockEditor
                      blocks={projectDraft.blocks || []}
                      onChange={(blocks) => setProjectDraft((prev) => ({ ...prev, blocks }))}
                    />
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button className="btn-primary" type="button" onClick={saveProject} disabled={isBusy}>
                      {isNewProject ? 'Create Project' : 'Save Project'}
                    </button>
                    {!isNewProject ? (
                      <button className="btn-secondary" type="button" onClick={deleteProject} disabled={isBusy}>
                        Delete Project
                      </button>
                    ) : null}
                  </div>
                </>
              ) : (
                <p className="text-sm text-pine/70">Select a project or create a new one.</p>
              )}
            </div>
          </section>
          ) : null}

          <section className="panel space-y-4">
            <h2 className="text-lg font-semibold text-ink">Skill Groups & Skills ({scope.toUpperCase()})</h2>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold uppercase tracking-wide text-pine/70">Groups</h3>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() =>
                    setGroups((prev) => [
                      ...prev,
                      {
                        _tempId: makeTempId('group'),
                        track: scope,
                        sectionKey: SECTION_KEYS[scope][0],
                        title: '',
                        description: '',
                        order: prev.filter((item) => item.track === scope).length
                      }
                    ])
                  }
                >
                  Add Group
                </button>
              </div>

              {scopedGroups.map((group, index) => (
                <div key={group._id || group._tempId || `new-group-${index}`} className="grid gap-2 rounded-xl border border-mint/70 p-3 md:grid-cols-6">
                  <select
                    className="input"
                    value={group.sectionKey || SECTION_KEYS[scope][0]}
                    onChange={(event) =>
                      setGroups((prev) =>
                        prev.map((item) =>
                          matchEntity(item, group)
                            ? {
                                ...item,
                                sectionKey: event.target.value
                              }
                            : item
                        )
                      )
                    }
                  >
                    {SECTION_KEYS[scope].map((section) => (
                      <option key={section} value={section}>
                        {SECTION_LABELS[section]}
                      </option>
                    ))}
                  </select>
                  <input
                    className="input"
                    value={group.title || ''}
                    placeholder="Group title"
                    onChange={(event) =>
                      setGroups((prev) =>
                        prev.map((item) =>
                          matchEntity(item, group)
                            ? {
                                ...item,
                                title: event.target.value
                              }
                            : item
                        )
                      )
                    }
                  />
                  <input
                    className="input"
                    value={group.description || ''}
                    placeholder="Description"
                    onChange={(event) =>
                      setGroups((prev) =>
                        prev.map((item) =>
                          matchEntity(item, group)
                            ? {
                                ...item,
                                description: event.target.value
                              }
                            : item
                        )
                      )
                    }
                  />
                  <input
                    className="input"
                    type="number"
                    min="0"
                    value={group.order || 0}
                    onChange={(event) =>
                      setGroups((prev) =>
                        prev.map((item) =>
                          matchEntity(item, group)
                            ? {
                                ...item,
                                order: Number(event.target.value || 0)
                              }
                            : item
                        )
                      )
                    }
                  />
                  <button type="button" className="btn-primary" onClick={() => saveGroup(group)}>
                    Save
                  </button>
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => {
                      if (group._id) {
                        deleteGroup(group._id);
                      } else {
                        setGroups((prev) => prev.filter((item) => !matchEntity(item, group)));
                      }
                    }}
                  >
                    Delete
                  </button>
                </div>
              ))}
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold uppercase tracking-wide text-pine/70">Skills</h3>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => {
                    const firstGroup = scopedGroups[0];

                    if (!firstGroup) {
                      setError('Create a skill group first.');
                      return;
                    }

                    setSkills((prev) => [
                      ...prev,
                      {
                        _tempId: makeTempId('skill'),
                        track: scope,
                        groupId: firstGroup._id,
                        name: '',
                        proficiency: '',
                        tags: [],
                        order: prev.filter((item) => item.track === scope).length
                      }
                    ]);
                  }}
                >
                  Add Skill
                </button>
              </div>

              {scopedSkills.map((skill, index) => (
                <div key={skill._id || skill._tempId || `new-skill-${index}`} className="grid gap-2 rounded-xl border border-mint/70 p-3 md:grid-cols-7">
                  <select
                    className="input"
                    value={skill.groupId || ''}
                    onChange={(event) =>
                      setSkills((prev) =>
                        prev.map((item) =>
                          matchEntity(item, skill)
                            ? {
                                ...item,
                                groupId: event.target.value
                              }
                            : item
                        )
                      )
                    }
                  >
                    {scopedGroups.map((group) => (
                      <option key={group._id} value={group._id}>
                        {group.title}
                      </option>
                    ))}
                  </select>
                  <input
                    className="input"
                    value={skill.name || ''}
                    placeholder="Skill"
                    onChange={(event) =>
                      setSkills((prev) =>
                        prev.map((item) =>
                          matchEntity(item, skill)
                            ? {
                                ...item,
                                name: event.target.value
                              }
                            : item
                        )
                      )
                    }
                  />
                  <input
                    className="input"
                    value={skill.proficiency || ''}
                    placeholder="Proficiency"
                    onChange={(event) =>
                      setSkills((prev) =>
                        prev.map((item) =>
                          matchEntity(item, skill)
                            ? {
                                ...item,
                                proficiency: event.target.value
                              }
                            : item
                        )
                      )
                    }
                  />
                  <input
                    className="input"
                    value={(skill.tags || []).join(', ')}
                    placeholder="Tags"
                    onChange={(event) =>
                      setSkills((prev) =>
                        prev.map((item) =>
                          matchEntity(item, skill)
                            ? {
                                ...item,
                                tags: event.target.value
                                  .split(',')
                                  .map((tag) => tag.trim())
                                  .filter(Boolean)
                              }
                            : item
                        )
                      )
                    }
                  />
                  <input
                    className="input"
                    type="number"
                    min="0"
                    value={skill.order || 0}
                    onChange={(event) =>
                      setSkills((prev) =>
                        prev.map((item) =>
                          matchEntity(item, skill)
                            ? {
                                ...item,
                                order: Number(event.target.value || 0)
                              }
                            : item
                        )
                      )
                    }
                  />
                  <button type="button" className="btn-primary" onClick={() => saveSkill(skill)}>
                    Save
                  </button>
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => {
                      if (skill._id) {
                        deleteSkill(skill._id);
                      } else {
                        setSkills((prev) => prev.filter((item) => !matchEntity(item, skill)));
                      }
                    }}
                  >
                    Delete
                  </button>
                </div>
              ))}
            </div>
          </section>

          {scope === 'sc' ? (
            <section className="panel space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold text-ink">Certifications</h2>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() =>
                    setCertifications((prev) => [
                      ...prev,
                      {
                        _tempId: makeTempId('certification'),
                        track: 'sc',
                        title: '',
                        issuer: '',
                        issuedOn: '',
                        expiresOn: '',
                        credentialUrl: '',
                        order: prev.length,
                        status: 'published'
                      }
                    ])
                  }
                >
                  Add Certification
                </button>
              </div>

              {scopedCertifications.map((certification, index) => (
                <div key={certification._id || certification._tempId || `new-cert-${index}`} className="grid gap-2 rounded-xl border border-mint/70 p-3 md:grid-cols-8">
                  <input
                    className="input"
                    value={certification.title || ''}
                    placeholder="Title"
                    onChange={(event) =>
                      setCertifications((prev) =>
                        prev.map((item) =>
                          matchEntity(item, certification)
                            ? {
                                ...item,
                                title: event.target.value
                              }
                            : item
                        )
                      )
                    }
                  />
                  <input
                    className="input"
                    value={certification.issuer || ''}
                    placeholder="Issuer"
                    onChange={(event) =>
                      setCertifications((prev) =>
                        prev.map((item) =>
                          matchEntity(item, certification)
                            ? {
                                ...item,
                                issuer: event.target.value
                              }
                            : item
                        )
                      )
                    }
                  />
                  <input
                    className="input"
                    type="date"
                    value={certification.issuedOn ? String(certification.issuedOn).slice(0, 10) : ''}
                    onChange={(event) =>
                      setCertifications((prev) =>
                        prev.map((item) =>
                          matchEntity(item, certification)
                            ? {
                                ...item,
                                issuedOn: event.target.value
                              }
                            : item
                        )
                      )
                    }
                  />
                  <input
                    className="input"
                    type="date"
                    value={certification.expiresOn ? String(certification.expiresOn).slice(0, 10) : ''}
                    onChange={(event) =>
                      setCertifications((prev) =>
                        prev.map((item) =>
                          matchEntity(item, certification)
                            ? {
                                ...item,
                                expiresOn: event.target.value
                              }
                            : item
                        )
                      )
                    }
                  />
                  <input
                    className="input"
                    value={certification.credentialUrl || ''}
                    placeholder="Credential URL"
                    onChange={(event) =>
                      setCertifications((prev) =>
                        prev.map((item) =>
                          matchEntity(item, certification)
                            ? {
                                ...item,
                                credentialUrl: event.target.value
                              }
                            : item
                        )
                      )
                    }
                  />
                  <select
                    className="input"
                    value={certification.status || 'published'}
                    onChange={(event) =>
                      setCertifications((prev) =>
                        prev.map((item) =>
                          matchEntity(item, certification)
                            ? {
                                ...item,
                                status: event.target.value
                              }
                            : item
                        )
                      )
                    }
                  >
                    <option value="published">Published</option>
                    <option value="draft">Draft</option>
                  </select>
                  <button type="button" className="btn-primary" onClick={() => saveCertification(certification)}>
                    Save
                  </button>
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => {
                      if (certification._id) {
                        deleteCertification(certification._id);
                      } else {
                        setCertifications((prev) => prev.filter((item) => !matchEntity(item, certification)));
                      }
                    }}
                  >
                    Delete
                  </button>
                </div>
              ))}
            </section>
          ) : null}
        </>
      )}

      <section className="panel space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-ink">Media Library</h2>
            <p className="text-sm text-pine/70">
              Reusable uploads for project covers, resumes, attachments, and embedded media.
            </p>
          </div>
          <div className="flex w-full flex-wrap items-center gap-2 lg:w-auto lg:justify-end">
            <select className="input sm:w-auto" value={uploadKind} onChange={(event) => setUploadKind(event.target.value)}>
              <option value="file">File</option>
              <option value="image">Image</option>
              <option value="video">Video</option>
              <option value="resume">Resume</option>
            </select>
            <input
              type="file"
              className="input sm:w-auto"
              onChange={async (event) => {
                const file = event.target.files?.[0];
                await uploadAsset(file, scope === 'global' ? 'global' : scope, uploadKind);
              }}
            />
          </div>
        </div>

        {assets.length ? (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {assets.map((asset) => (
              <article key={asset._id} className="rounded-xl border border-line bg-card/90 p-3 text-sm">
                <p className="font-medium text-ink">{asset.originalFilename || asset.title || 'Asset'}</p>
                <p className="text-xs text-pine/70">{asset.track || 'global'} · {asset.kind || 'file'}</p>
                <div className="mt-3 flex items-center gap-3">
                  <a href={asset.url} target="_blank" rel="noreferrer" className="inline-block text-moss">
                    Open
                  </a>
                  <button type="button" className="text-xs font-medium text-red-600" onClick={() => deleteAsset(asset._id)}>
                    Delete
                  </button>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <p className="text-sm text-pine/70">No assets uploaded yet.</p>
        )}
      </section>

      <ConfirmModal
        open={Boolean(pendingDeleteProject)}
        title="Delete Project"
        message="Are you sure you want to permanently delete this project?"
        confirmLabel="Delete"
        onCancel={() => {
          if (!isDeletingProject) {
            setPendingDeleteProject(null);
          }
        }}
        onConfirm={confirmDeleteProject}
        isLoading={isDeletingProject}
        tone="danger"
      />
    </main>
  );
}
