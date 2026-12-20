import { useState } from 'react';
import { Trash2, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input, Label } from '@/components/ui/input';
import { uploadToCloudinary } from '@/lib/cloudinary';

export type SectionImage = { key: string; url: string; alt?: string; sortOrder?: number };
export type ImageSlot = { key: string; label: string };

type Content = Record<string, unknown>;

function asList(v: unknown): Record<string, unknown>[] {
  return Array.isArray(v) ? (v as Record<string, unknown>[]) : [];
}

function longest(a: unknown, b: unknown) {
  const x = asList(a);
  const y = asList(b);
  return x.length >= y.length ? x : y;
}

/** Image slots for a section, derived from its current content (so new list items get a slot). */
export function getImageSlots(sectionKey: string, en: Content, bn: Content): ImageSlot[] {
  switch (sectionKey) {
    case 'site':
      return [
        { key: 'logo', label: 'Logo (header and footer)' },
        { key: 'favicon', label: 'Browser tab icon (favicon)' },
      ];
    case 'hero':
      return longest(en.slideLabels, bn.slideLabels).map((label, i) => ({
        key: `slide-${i}`,
        label: `Slide ${i + 1}${label ? ` — ${String(label)}` : ''}`,
      }));
    case 'about':
      return [{ key: 'video-preview', label: 'Video preview image' }];
    case 'programs':
      return asList(en.programs).map((p, i) => ({
        key: String(p.key || `program-${i}`),
        label: `Program ${i + 1}${p.title ? ` — ${String(p.title)}` : ''}`,
      }));
    case 'impact':
      return [{ key: 'featured-story', label: 'Featured story' }];
    case 'photos':
      return longest(en.items, bn.items).map((item, i) => ({
        key: `photo-${i}`,
        label: `Photo ${i + 1}${asList(en.items)[i]?.title ? ` — ${String(asList(en.items)[i].title)}` : ''}`,
      }));
    case 'activities':
      return longest(en.activities, bn.activities).map((a, i) => ({
        key: `activity-${i}`,
        label: `Activity ${i + 1}${asList(en.activities)[i]?.title ? ` — ${String(asList(en.activities)[i].title)}` : ''}`,
      }));
    case 'footer':
      return [{ key: 'footer-bg', label: 'Footer background photo' }];
    default:
      return [];
  }
}

export function SectionImageManager({
  images,
  slots,
  folder,
  onChange,
}: {
  images: SectionImage[];
  slots: ImageSlot[];
  folder: string;
  onChange: (images: SectionImage[]) => void;
}) {
  const [uploading, setUploading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const getImage = (key: string) => images.find((i) => i.key === key);

  const patch = (key: string, values: Partial<SectionImage>) => {
    const existing = getImage(key);
    onChange(
      existing
        ? images.map((i) => (i.key === key ? { ...i, ...values } : i))
        : [...images, { key, url: '', sortOrder: slots.findIndex((s) => s.key === key), ...values }]
    );
  };

  const handleUpload = async (key: string, file: File) => {
    setUploading(key);
    setError(null);
    try {
      const { url } = await uploadToCloudinary(file, folder);
      patch(key, { url });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setUploading(null);
    }
  };

  if (slots.length === 0) return <p className="text-sm text-muted">This section has no images.</p>;

  return (
    <div className="space-y-3">
      {error && <p className="text-sm text-red-600">{error}</p>}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {slots.map((slot) => {
          const img = getImage(slot.key);
          return (
            <div key={slot.key} className="border border-border rounded-lg p-4 space-y-2">
              <p className="text-sm font-medium truncate">{slot.label}</p>
              {img?.url ? (
                <img src={img.url} alt={img.alt || slot.label} className="w-full h-32 object-cover rounded-lg" />
              ) : (
                <div className="w-full h-32 bg-slate-100 rounded-lg flex items-center justify-center text-muted text-sm text-center px-2">
                  No upload — the website shows its built-in image
                </div>
              )}
              <div className="flex gap-2">
                <label>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleUpload(slot.key, f);
                      e.target.value = '';
                    }}
                  />
                  <Button variant="outline" size="sm" asChild disabled={uploading === slot.key}>
                    <span>
                      <Upload className="h-4 w-4" />
                      {uploading === slot.key ? 'Uploading...' : img?.url ? 'Replace' : 'Upload'}
                    </span>
                  </Button>
                </label>
                {img?.url && (
                  <Button variant="ghost" size="sm" onClick={() => patch(slot.key, { url: '' })}>
                    <Trash2 className="h-4 w-4 text-red-600" />
                    Remove
                  </Button>
                )}
              </div>
              <div>
                <Label className="text-xs">Description for screen readers (alt text)</Label>
                <Input value={img?.alt ?? ''} onChange={(e) => patch(slot.key, { alt: e.target.value })} />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
