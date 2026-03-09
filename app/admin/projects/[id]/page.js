import { notFound, redirect } from 'next/navigation';
import ProjectEditorWorkspace from '@/components/admin/editor/ProjectEditorWorkspace';
import { connectToDatabase } from '@/lib/db';
import { Project } from '@/lib/models';
import { requireAdmin } from '@/lib/request';

export const metadata = {
  title: 'Edit Project | Ulio Admin',
  robots: {
    index: false,
    follow: false
  }
};

export default async function EditProjectPage({ params }) {
  const session = await requireAdmin();

  if (!session) {
    redirect('/ulio/dev');
  }

  const resolvedParams = await params;
  const projectId = resolvedParams.id;

  await connectToDatabase();

  const project = await Project.findById(projectId).lean();

  if (!project) {
    notFound();
  }

  const safeProject = JSON.parse(JSON.stringify(project));

  return <ProjectEditorWorkspace initialProject={safeProject} isNew={false} />;
}
