import { redirect } from 'next/navigation';
import ProjectEditorWorkspace from '@/components/admin/editor/ProjectEditorWorkspace';
import { requireAdmin } from '@/lib/request';

export const metadata = {
  title: 'Create Project | Ulio Admin',
  robots: {
    index: false,
    follow: false
  }
};

export default async function NewProjectPage({ searchParams }) {
  const session = await requireAdmin();

  if (!session) {
    redirect('/ulio/dev');
  }

  const resolvedSearchParams = await searchParams;
  const track = resolvedSearchParams?.track === 'sc' ? 'sc' : 'dev';

  const initialProject = {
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

  return <ProjectEditorWorkspace initialProject={initialProject} isNew />;
}
