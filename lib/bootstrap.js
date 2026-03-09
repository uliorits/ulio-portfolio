import {
  defaultCertifications,
  defaultFooterLinks,
  defaultGlobalSettings,
  defaultProjects,
  defaultSkillCatalog,
  defaultTrackSettings
} from '@/lib/defaults';
import { connectToDatabase } from '@/lib/db';
import { Certification, FooterLinks, GlobalSettings, Project, Skill, SkillGroup, TrackSettings } from '@/lib/models';

function buildTrackSettingsBackfill(currentSettings, defaults) {
  if (!currentSettings) {
    return null;
  }

  const patch = {};

  if (!(currentSettings.hero?.ctas || []).length && defaults.hero?.ctas?.length) {
    patch['hero.ctas'] = defaults.hero.ctas;
  }

  if (!(currentSettings.socialLinks || []).length && defaults.socialLinks?.length) {
    patch.socialLinks = defaults.socialLinks;
  }

  if (!currentSettings.about?.body && defaults.about?.body) {
    patch['about.body'] = defaults.about.body;
  }

  return Object.keys(patch).length ? patch : null;
}

async function seedSkillCatalog(track, catalog = []) {
  if (!catalog.length) {
    return;
  }

  const groupPayload = catalog.map(({ key, skills, ...group }) => ({
    ...group,
    track
  }));

  const createdGroups = await SkillGroup.insertMany(groupPayload);
  const groupIdByKey = new Map();

  createdGroups.forEach((group, index) => {
    groupIdByKey.set(catalog[index].key, group._id);
  });

  const skillPayload = catalog.flatMap((group) =>
    (group.skills || []).map((skill, index) => ({
      track,
      groupId: groupIdByKey.get(group.key),
      name: skill.name,
      proficiency: skill.proficiency || '',
      tags: skill.tags || [],
      order: skill.order ?? index
    }))
  );

  if (skillPayload.length) {
    await Skill.insertMany(skillPayload);
  }
}

export async function ensureBootstrapData() {
  await connectToDatabase();

  const [
    devSettings,
    scSettings,
    globalSettings,
    devFooter,
    scFooter,
    devProjectCount,
    scProjectCount,
    devGroupCount,
    scGroupCount,
    scCertificationCount
  ] = await Promise.all([
    TrackSettings.findOne({ track: 'dev' }),
    TrackSettings.findOne({ track: 'sc' }),
    GlobalSettings.findOne({ key: 'global' }),
    FooterLinks.findOne({ track: 'dev' }),
    FooterLinks.findOne({ track: 'sc' }),
    Project.countDocuments({ track: 'dev' }),
    Project.countDocuments({ track: 'sc' }),
    SkillGroup.countDocuments({ track: 'dev' }),
    SkillGroup.countDocuments({ track: 'sc' }),
    Certification.countDocuments({ track: 'sc' })
  ]);

  const tasks = [];

  if (!devSettings) {
    tasks.push(TrackSettings.create(defaultTrackSettings.dev));
  } else {
    const devBackfill = buildTrackSettingsBackfill(devSettings, defaultTrackSettings.dev);

    if (devBackfill) {
      tasks.push(TrackSettings.findOneAndUpdate({ track: 'dev' }, { $set: devBackfill }));
    }
  }

  if (!scSettings) {
    tasks.push(TrackSettings.create(defaultTrackSettings.sc));
  } else {
    const scBackfill = buildTrackSettingsBackfill(scSettings, defaultTrackSettings.sc);

    if (scBackfill) {
      tasks.push(TrackSettings.findOneAndUpdate({ track: 'sc' }, { $set: scBackfill }));
    }
  }

  if (!globalSettings) {
    tasks.push(GlobalSettings.create(defaultGlobalSettings));
  }

  if (!devFooter) {
    tasks.push(FooterLinks.create(defaultFooterLinks.dev));
  } else if (!(devFooter.links || []).length) {
    tasks.push(FooterLinks.findOneAndUpdate({ track: 'dev' }, { $set: { links: defaultFooterLinks.dev.links } }));
  }

  if (!scFooter) {
    tasks.push(FooterLinks.create(defaultFooterLinks.sc));
  } else if (!(scFooter.links || []).length) {
    tasks.push(FooterLinks.findOneAndUpdate({ track: 'sc' }, { $set: { links: defaultFooterLinks.sc.links } }));
  }

  if (tasks.length) {
    await Promise.all(tasks);
  }

  if (!devProjectCount) {
    await Project.insertMany(defaultProjects.dev);
  }

  if (!scProjectCount) {
    await Project.insertMany(defaultProjects.sc);
  }

  if (!devGroupCount) {
    await seedSkillCatalog('dev', defaultSkillCatalog.dev);
  }

  if (!scGroupCount) {
    await seedSkillCatalog('sc', defaultSkillCatalog.sc);
  }

  if (!scCertificationCount) {
    await Certification.insertMany(defaultCertifications);
  }
}
