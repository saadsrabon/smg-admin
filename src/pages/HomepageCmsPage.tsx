import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Card, CardTitle } from '@/components/ui/input';
import { TabsRoot, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { ContentEditor } from '@/components/cms/ContentEditor';
import { SectionImageManager, getImageSlots, type SectionImage } from '@/components/cms/SectionImageManager';
import { CMS_SHARED_FIELDS, type CmsSectionKey } from '@/lib/cmsDefaults';
import { useAuth, hasRole } from '@/hooks/useAuth';

type Content = Record<string, unknown>;

export const CMS_SECTIONS: { key: CmsSectionKey; label: string; description: string; group: string }[] = [
  { key: 'site', label: 'Site settings', group: 'Whole site', description: 'Logo, favicon, browser tab title and description, and the order and visibility of homepage sections.' },
  { key: 'header', label: 'Header & menu', group: 'Whole site', description: 'Top menu links, volunteer button and language switch text.' },
  { key: 'footer', label: 'Footer', group: 'Whole site', description: 'Footer text, link columns, the "Join our community" band and background photo. Contact details come from the Contact section.' },
  { key: 'volunteer_form', label: 'Volunteer form', group: 'Whole site', description: 'Text and choices of the volunteer application popup.' },
  { key: 'founder_modal', label: 'Founder message', group: 'Whole site', description: 'The founder message popup: text, on/off and delay.' },
  { key: 'hero', label: 'Hero', group: 'Homepage', description: 'Top banner: headline, buttons, statistics and slideshow.' },
  { key: 'about', label: 'About', group: 'Homepage', description: 'About section text, official details and video.' },
  { key: 'programs', label: 'Programs', group: 'Homepage', description: 'Program cards. Add, remove or reorder programs.' },
  { key: 'impact', label: 'Impact', group: 'Homepage', description: 'Featured story, achievements, statistics and testimonials.' },
  { key: 'photos', label: 'Photos', group: 'Homepage', description: 'Photo strip. Add items here, then upload their pictures in the Images tab.' },
  { key: 'activities', label: 'Activities', group: 'Homepage', description: 'Ongoing activity cards.' },
  { key: 'contact', label: 'Contact', group: 'Homepage', description: 'Contact details (also used in the footer) and the contact form text.' },
  { key: 'gallery_page', label: 'Gallery page', group: 'Other pages', description: 'Text on the /gallery page. Photos and categories are managed under Gallery.' },
  { key: 'analytics_page', label: 'Analytics page', group: 'Other pages', description: 'Text, metric cards and chart settings on the /analytics page.' },
];

const SECTIONS_WITH_IMAGES = new Set<CmsSectionKey>(['site', 'hero', 'about', 'programs', 'impact', 'photos', 'activities', 'footer']);

function sameImages(a: SectionImage[], b: SectionImage[]) {
  const key = (list: SectionImage[]) =>
    JSON.stringify([...list].filter((i) => i.url).map((i) => [i.key, i.url]).sort());
  return key(a) === key(b);
}

export function SectionEditor({ sectionKey }: { sectionKey: CmsSectionKey }) {
  const qc = useQueryClient();
  const { user } = useAuth();
  const canEditText = hasRole(user, ['super_admin', 'admin', 'manager']);
  const meta = CMS_SECTIONS.find((s) => s.key === sectionKey);

  const { data, isLoading, error } = useQuery({
    queryKey: ['cms-section', sectionKey],
    queryFn: () => api.getCmsSection(sectionKey),
  });

  const [contentEn, setContentEn] = useState<Content>({});
  const [contentBn, setContentBn] = useState<Content>({});
  const [separateBnImages, setSeparateBnImages] = useState(false);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    if (data) {
      setContentEn(data.contentEn || {});
      setContentBn(data.contentBn || {});
      setSeparateBnImages(
        !sameImages((data.contentEn?.images as SectionImage[]) || [], (data.contentBn?.images as SectionImage[]) || [])
      );
      setDirty(false);
    }
  }, [data]);

  const mutation = useMutation({
    mutationFn: () => api.updateCmsSection(sectionKey, { contentEn, contentBn }),
    onSuccess: (saved) => {
      qc.setQueryData(['cms-section', sectionKey], saved);
      setDirty(false);
      alert('Saved. The website shows the change within a minute.');
    },
    onError: (e) => alert((e as Error).message),
  });

  if (isLoading) return <p>Loading...</p>;
  if (error) return <p className="text-red-600">{(error as Error).message}</p>;

  const shared = CMS_SHARED_FIELDS[sectionKey] ?? [];
  const sharedImages = shared.includes('images');
  const slots = getImageSlots(sectionKey, contentEn, contentBn);
  const imagesEn = (contentEn.images as SectionImage[]) || [];
  const imagesBn = (contentBn.images as SectionImage[]) || [];

  const editEn = (c: Content) => {
    setContentEn(c);
    setDirty(true);
  };
  const editBn = (c: Content) => {
    setContentBn(c);
    setDirty(true);
  };
  const setBothImages = (imgs: SectionImage[]) => {
    setContentEn((c) => ({ ...c, images: imgs }));
    setContentBn((c) => ({ ...c, images: imgs }));
    setDirty(true);
  };

  return (
    <Card>
      <div className="flex items-start justify-between gap-4 mb-4">
        <div>
          <CardTitle>{meta?.label ?? sectionKey}</CardTitle>
          {meta?.description && <p className="text-sm text-muted mt-1">{meta.description}</p>}
        </div>
        <Button onClick={() => mutation.mutate()} disabled={mutation.isPending || !dirty}>
          {mutation.isPending ? 'Saving...' : dirty ? 'Save changes' : 'Saved'}
        </Button>
      </div>

      <TabsRoot defaultValue={canEditText ? 'en' : 'images'}>
        <TabsList>
          {canEditText && <TabsTrigger value="en">English</TabsTrigger>}
          {canEditText && <TabsTrigger value="bn">Bangla</TabsTrigger>}
          {slots.length > 0 && <TabsTrigger value="images">Images</TabsTrigger>}
        </TabsList>

        {canEditText && (
          <TabsContent value="en">
            {shared.filter((f) => f !== 'images').length > 0 && (
              <p className="text-xs text-muted mb-4">
                Settings marked as shared ({shared.filter((f) => f !== 'images').join(', ')}) apply to both languages.
              </p>
            )}
            <ContentEditor value={contentEn} defaults={data?.defaultsEn} onChange={editEn} />
          </TabsContent>
        )}
        {canEditText && (
          <TabsContent value="bn">
            {shared.filter((f) => f !== 'images').length > 0 && (
              <p className="text-xs text-muted mb-4">
                {shared.filter((f) => f !== 'images').join(', ')}: edited in the English tab (same for both languages).
              </p>
            )}
            <ContentEditor value={contentBn} defaults={data?.defaultsBn} onChange={editBn} hiddenKeys={shared} />
          </TabsContent>
        )}

        {slots.length > 0 && (
          <TabsContent value="images">
            {!sharedImages && (
              <label className="flex items-center gap-2 text-sm mb-4">
                <input
                  type="checkbox"
                  checked={separateBnImages}
                  onChange={(e) => {
                    const on = e.target.checked;
                    setSeparateBnImages(on);
                    if (!on) setBothImages(imagesEn);
                  }}
                />
                Use different images on the Bangla site
              </label>
            )}
            {separateBnImages && !sharedImages ? (
              <div className="space-y-6">
                <div>
                  <h4 className="text-sm font-semibold mb-2">English site</h4>
                  <SectionImageManager
                    images={imagesEn}
                    slots={slots}
                    folder={`smg-sections/${sectionKey}`}
                    onChange={(imgs) => editEn({ ...contentEn, images: imgs })}
                  />
                </div>
                <div>
                  <h4 className="text-sm font-semibold mb-2">Bangla site</h4>
                  <SectionImageManager
                    images={imagesBn}
                    slots={slots}
                    folder={`smg-sections/${sectionKey}`}
                    onChange={(imgs) => editBn({ ...contentBn, images: imgs })}
                  />
                </div>
              </div>
            ) : (
              <>
                <p className="text-sm text-muted mb-4">These images are used on both the English and Bangla site.</p>
                <SectionImageManager
                  images={imagesEn}
                  slots={slots}
                  folder={`smg-sections/${sectionKey}`}
                  onChange={setBothImages}
                />
              </>
            )}
          </TabsContent>
        )}
      </TabsRoot>
    </Card>
  );
}

export default function HomepageCmsPage() {
  const { user } = useAuth();
  const canEditText = hasRole(user, ['super_admin', 'admin', 'manager']);
  // Media managers can only change images, so they only see sections that have images.
  const sections = CMS_SECTIONS.filter((s) => canEditText || SECTIONS_WITH_IMAGES.has(s.key));
  const [active, setActive] = useState<CmsSectionKey>('hero');
  const groups = [...new Set(sections.map((s) => s.group))];

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Website content</h1>
      <div className="space-y-3 mb-6">
        {groups.map((group) => (
          <div key={group}>
            <p className="text-xs font-semibold uppercase tracking-wide text-muted mb-1.5">{group}</p>
            <div className="flex flex-wrap gap-2">
              {sections
                .filter((s) => s.group === group)
                .map((s) => (
                  <Button
                    key={s.key}
                    variant={active === s.key ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setActive(s.key)}
                  >
                    {s.label}
                  </Button>
                ))}
            </div>
          </div>
        ))}
      </div>
      <SectionEditor key={active} sectionKey={active} />
    </div>
  );
}
