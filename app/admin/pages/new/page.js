import PageEditor from '@/components/admin/PageEditor';

export const dynamic = 'force-dynamic';

export default function NewPage() {
  return (
    <div>
      <h1 className="admin__title">New page</h1>
      <PageEditor page={{ slug: '', title: '', content: {}, hero_image_url: '', is_published: true, meta_title: '', meta_description: '' }} />
    </div>
  );
}
