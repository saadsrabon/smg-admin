import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input, Label, Textarea } from '@/components/ui/input';

type Json = unknown;
type Obj = Record<string, Json>;

/** Choices offered as a dropdown instead of a free-text field. */
const SELECT_OPTIONS: Record<string, { value: string; label: string }[]> = {
  metric: [
    { value: 'familiesServed', label: 'Families served' },
    { value: 'tutoringEnrollment', label: 'Tutoring enrollment' },
    { value: 'studentImprovement', label: 'Student improvement' },
    { value: 'youthMentored', label: 'Youth mentored' },
    { value: 'localLeadersEmpowered', label: 'Local leaders empowered' },
    { value: 'roleplaySessions', label: 'Roleplay sessions' },
    { value: 'healthParticipants', label: 'Health participants' },
    { value: 'communityPrograms', label: 'Community programs' },
    { value: 'financialSustainability', label: 'Financial sustainability' },
    { value: 'livesImpacted', label: 'Lives impacted' },
  ],
  icon: [
    { value: 'education', label: 'Education' },
    { value: 'health', label: 'Health' },
    { value: 'social', label: 'Social' },
    { value: 'economic', label: 'Economic' },
  ],
  color: [
    { value: 'primary', label: 'Green (primary)' },
    { value: 'teal', label: 'Teal' },
    { value: 'orange', label: 'Orange' },
    { value: 'pink', label: 'Pink' },
  ],
};

const LINK_HINT = 'Page (/gallery), homepage section (#about), web address (https://…) or #volunteer to open the volunteer form.';

const HINTS: Record<string, string> = {
  href: LINK_HINT,
  link: LINK_HINT,
  ctaLink: LINK_HINT,
  learnMoreLink: LINK_HINT,
  viewGalleryLink: LINK_HINT,
  ctaButtonLink: LINK_HINT,
  volunteerButtonLink: LINK_HINT,
  metric: 'Number shown comes live from Google Sheets.',
  value: 'Optional. Leave empty to use the live number from Google Sheets.',
  highlightWord: 'Word in the title shown underlined in colour. Leave empty for none.',
  delaySeconds: 'Seconds after the page opens before the message appears.',
  enabled: 'Show this popup to visitors (once per visit).',
  visible: 'Show this section on the homepage.',
  sections: 'Order of the homepage sections. Use the arrows to reorder.',
  videoUrl: 'YouTube embed link, e.g. https://www.youtube.com/embed/VIDEO_ID?autoplay=1',
  annualProgressTitle: '{year} is replaced with the selected year.',
  color: 'Badge and bar colour.',
  icon: 'Icon shown on the card.',
  key: 'Internal id (links an item to its image). Set automatically.',
  slideLabels: 'One label per hero slide. Add or remove labels to change the number of slides.',
  years: 'Years offered in the year selector.',
  matrixChartUrl: 'Published Google Sheets chart link. Leave empty to hide the chart.',
};

const LONG_TEXT_KEYS = new Set([
  'content', 'description', 'storyBody', 'statement', 'purpose', 'subtitle', 'quote',
  'usOfficeAddress', 'address', 'signature', 'seoDescription', 'ctaText', 'successMessage', 'errorMessage',
  'formSuccess', 'formError', 'storyIntro', 'text',
]);

/** Lists whose items are fixed (can be reordered or toggled, not added or removed). */
const FIXED_LISTS = new Set(['sections']);
const READONLY_KEYS = new Set(['key']);

const LABELS: Record<string, string> = {
  seoTitle: 'Browser tab title (SEO)',
  seoDescription: 'Search engine description (SEO)',
  logoAlt: 'Logo description (alt text)',
  ctaText: 'Button / call-to-action text',
  href: 'Link',
};

export function humanize(key: string) {
  if (LABELS[key]) return LABELS[key];
  const words = key.replace(/_/g, ' ').replace(/([a-z0-9])([A-Z])/g, '$1 $2').toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

function isObj(v: Json): v is Obj {
  return !!v && typeof v === 'object' && !Array.isArray(v);
}

/** Empty copy of an item, used when adding a new entry to a list. */
function blank(template: Json): Json {
  if (typeof template === 'string') return '';
  if (typeof template === 'number') return 0;
  if (typeof template === 'boolean') return template;
  if (Array.isArray(template)) return [];
  if (isObj(template)) {
    const out: Obj = {};
    for (const [k, v] of Object.entries(template)) {
      if (k === 'key') out[k] = `item-${Date.now().toString(36)}`;
      else if (k in SELECT_OPTIONS && typeof v === 'string') out[k] = v;
      else out[k] = blank(v);
    }
    return out;
  }
  return '';
}

function move<T>(arr: T[], from: number, to: number): T[] {
  const next = [...arr];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

function FieldLabel({ name, hint }: { name: string; hint?: string }) {
  return (
    <div className="mb-1">
      <Label>{humanize(name)}</Label>
      {hint && <p className="text-xs text-muted mt-0.5">{hint}</p>}
    </div>
  );
}

function ValueField({
  name,
  value,
  template,
  onChange,
}: {
  name: string;
  value: Json;
  template: Json;
  onChange: (v: Json) => void;
}) {
  const hint = HINTS[name];
  const sample = value ?? template;

  if (typeof sample === 'boolean') {
    return (
      <label className="flex items-start gap-2 text-sm">
        <input
          type="checkbox"
          className="mt-1"
          checked={Boolean(value)}
          onChange={(e) => onChange(e.target.checked)}
        />
        <span>
          <span className="font-medium text-slate-700">{humanize(name)}</span>
          {hint && <span className="block text-xs text-muted">{hint}</span>}
        </span>
      </label>
    );
  }

  if (typeof sample === 'number') {
    return (
      <div>
        <FieldLabel name={name} hint={hint} />
        <Input
          type="number"
          value={value === undefined || value === null ? '' : String(value)}
          onChange={(e) => onChange(e.target.value === '' ? 0 : Number(e.target.value))}
        />
      </div>
    );
  }

  if (Array.isArray(sample)) {
    return (
      <ListField
        name={name}
        value={Array.isArray(value) ? value : []}
        template={Array.isArray(template) ? template : []}
        onChange={onChange}
      />
    );
  }

  if (isObj(sample)) {
    return (
      <fieldset className="rounded-lg border border-border p-4">
        <legend className="px-1 text-sm font-semibold">{humanize(name)}</legend>
        <ContentEditor value={isObj(value) ? value : {}} defaults={isObj(template) ? template : {}} onChange={onChange} />
      </fieldset>
    );
  }

  const str = value === undefined || value === null ? '' : String(value);

  if (READONLY_KEYS.has(name)) {
    return (
      <div>
        <FieldLabel name={name} hint={hint} />
        <Input value={str} readOnly className="bg-slate-50 text-muted" />
      </div>
    );
  }

  const options = SELECT_OPTIONS[name];
  if (options) {
    const known = options.some((o) => o.value === str);
    return (
      <div>
        <FieldLabel name={name} hint={hint} />
        <select
          className="flex h-10 w-full rounded-lg border border-border bg-white px-3 py-2 text-sm"
          value={str}
          onChange={(e) => onChange(e.target.value)}
        >
          {!known && <option value={str}>{str || '— choose —'}</option>}
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </div>
    );
  }

  const long = LONG_TEXT_KEYS.has(name) || str.length > 80 || str.includes('\n');
  return (
    <div>
      <FieldLabel name={name} hint={hint} />
      {long ? (
        <Textarea
          value={str}
          rows={name === 'content' ? 14 : Math.min(8, Math.max(3, Math.ceil(str.length / 90)))}
          onChange={(e) => onChange(e.target.value)}
        />
      ) : (
        <Input value={str} onChange={(e) => onChange(e.target.value)} />
      )}
    </div>
  );
}

function itemTitle(item: Json, index: number) {
  if (isObj(item)) {
    const label = item.title || item.label || item.author || item.value;
    if (label) return `${index + 1}. ${String(label)}`;
    if (item.key) return `${index + 1}. ${humanize(String(item.key))}`;
  }
  return `Item ${index + 1}`;
}

function ListField({
  name,
  value,
  template,
  onChange,
}: {
  name: string;
  value: Json[];
  template: Json[];
  onChange: (v: Json) => void;
}) {
  const fixed = FIXED_LISTS.has(name);
  const itemTemplate = template[0] ?? value[0] ?? '';
  const simple = !isObj(itemTemplate);

  const update = (i: number, v: Json) => onChange(value.map((item, j) => (j === i ? v : item)));
  const remove = (i: number) => onChange(value.filter((_, j) => j !== i));
  const add = () => onChange([...value, blank(itemTemplate)]);

  const controls = (i: number) => (
    <div className="flex gap-1 shrink-0">
      <Button type="button" variant="ghost" size="sm" disabled={i === 0} onClick={() => onChange(move(value, i, i - 1))} aria-label="Move up">
        <ArrowUp className="h-4 w-4" />
      </Button>
      <Button type="button" variant="ghost" size="sm" disabled={i === value.length - 1} onClick={() => onChange(move(value, i, i + 1))} aria-label="Move down">
        <ArrowDown className="h-4 w-4" />
      </Button>
      {!fixed && (
        <Button type="button" variant="ghost" size="sm" onClick={() => remove(i)} aria-label="Remove">
          <Trash2 className="h-4 w-4 text-red-600" />
        </Button>
      )}
    </div>
  );

  return (
    <div className="rounded-lg border border-border p-4 space-y-3">
      <FieldLabel name={name} hint={HINTS[name]} />
      {value.length === 0 && <p className="text-sm text-muted">Nothing here yet.</p>}
      {value.map((item, i) =>
        simple ? (
          <div key={i} className="flex items-start gap-2">
            <div className="flex-1">
              {String(item ?? '').length > 80 ? (
                <Textarea rows={3} value={String(item ?? '')} onChange={(e) => update(i, e.target.value)} />
              ) : (
                <Input value={String(item ?? '')} onChange={(e) => update(i, e.target.value)} />
              )}
            </div>
            {controls(i)}
          </div>
        ) : (
          <div key={i} className="rounded-lg border border-border bg-slate-50/60 p-4">
            <div className="flex items-center justify-between mb-3">
              <p className="text-sm font-semibold truncate">{itemTitle(item, i)}</p>
              {controls(i)}
            </div>
            <ContentEditor
              value={isObj(item) ? item : {}}
              defaults={isObj(itemTemplate) ? itemTemplate : {}}
              onChange={(v) => update(i, v)}
              hiddenKeys={fixed ? ['key'] : []}
            />
          </div>
        )
      )}
      {!fixed && (
        <Button type="button" variant="outline" size="sm" onClick={add}>
          <Plus className="h-4 w-4" />
          Add {simple ? 'line' : 'item'}
        </Button>
      )}
    </div>
  );
}

/**
 * Form for any CMS content object: text fields, numbers, on/off switches, lists and nested items.
 * `defaults` supplies field types and templates for new list items.
 */
export function ContentEditor({
  value,
  defaults = {},
  onChange,
  hiddenKeys = [],
}: {
  value: Obj;
  defaults?: Obj;
  onChange: (v: Obj) => void;
  hiddenKeys?: string[];
}) {
  const keys = [...new Set([...Object.keys(defaults), ...Object.keys(value)])].filter(
    (k) => k !== 'images' && !hiddenKeys.includes(k)
  );

  return (
    <div className="space-y-4">
      {keys.map((key) => (
        <ValueField
          key={key}
          name={key}
          value={value[key]}
          template={defaults[key]}
          onChange={(v) => onChange({ ...value, [key]: v })}
        />
      ))}
    </div>
  );
}
