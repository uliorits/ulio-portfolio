import { Types } from 'mongoose';
import { connectToDatabase } from '@/lib/db';
import { ensureBootstrapData } from '@/lib/bootstrap';
import {
  Asset,
  Certification,
  FooterLinks,
  GlobalSettings,
  Project,
  Skill,
  SkillGroup,
  TrackSettings
} from '@/lib/models';

export async function getTrackPageData(track) {
  await connectToDatabase();
  await ensureBootstrapData();

  const [settings, footer, groups, skills, certifications] = await Promise.all([
    TrackSettings.findOne({ track }).lean(),
    FooterLinks.findOne({ track }).lean(),
    SkillGroup.find({ track }).sort({ sectionKey: 1, order: 1 }).lean(),
    Skill.find({ track }).sort({ order: 1 }).lean(),
    track === 'sc'
      ? Certification.find({ track: 'sc', status: 'published' }).sort({ order: 1, createdAt: -1 }).lean()
      : Promise.resolve([])
  ]);

  const selectedFeaturedIds = (settings?.featuredProjectIds || []).slice(0, 5);
  const featuredProjectQuery = selectedFeaturedIds.length
    ? { _id: { $in: selectedFeaturedIds }, track, status: 'published' }
    : { track, status: 'published', featured: true };

  let projects = await Project.find(featuredProjectQuery).lean();

  if (selectedFeaturedIds.length) {
    const featuredOrder = new Map(selectedFeaturedIds.map((id, index) => [String(id), index]));

    projects = projects.sort(
      (a, b) => (featuredOrder.get(String(a._id)) ?? Number.MAX_SAFE_INTEGER) - (featuredOrder.get(String(b._id)) ?? Number.MAX_SAFE_INTEGER)
    );
  } else {
    projects = projects.sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
  }

  projects = projects.slice(0, 5);

  const groupedSkills = groups.map((group) => ({
    ...group,
    skills: skills.filter((skill) => String(skill.groupId) === String(group._id))
  }));

  return {
    settings,
    footer,
    projects,
    skillGroups: groupedSkills,
    certifications
  };
}

export async function getPublishedProjectsByTrack(track) {
  await connectToDatabase();
  await ensureBootstrapData();

  return Project.find({ track, status: 'published' }).sort({ updatedAt: -1 }).lean();
}

export async function getProjectByTrackSlug(track, slug) {
  await connectToDatabase();

  return Project.findOne({
    track,
    slug,
    status: 'published'
  }).lean();
}

export async function getAdminSnapshot() {
  await connectToDatabase();
  await ensureBootstrapData();

  const [trackSettings, globalSettings, projects, assets, groups, skills, certifications, footerLinks] =
    await Promise.all([
      TrackSettings.find({}).lean(),
      GlobalSettings.findOne({ key: 'global' }).lean(),
      Project.find({}).sort({ updatedAt: -1 }).lean(),
      Asset.find({}).sort({ createdAt: -1 }).limit(100).lean(),
      SkillGroup.find({}).sort({ order: 1 }).lean(),
      Skill.find({}).sort({ order: 1 }).lean(),
      Certification.find({}).sort({ order: 1 }).lean(),
      FooterLinks.find({}).lean()
    ]);

  return {
    trackSettings,
    globalSettings,
    projects,
    assets,
    groups,
    skills,
    certifications,
    footerLinks
  };
}

export function toObjectId(id) {
  if (!id) {
    return undefined;
  }

  if (Types.ObjectId.isValid(id)) {
    return new Types.ObjectId(id);
  }

  return undefined;
}
