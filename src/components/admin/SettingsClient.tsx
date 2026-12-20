'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import Link from 'next/link';
import { useState } from 'react';
import { useForm, useWatch, type UseFormReturn } from 'react-hook-form';
import type { MediaItem } from '@/actions/media';
import {
  updateContactSettings,
  updateFooterSettings,
  updateIdentitySettings,
  updateNavigationSettings,
} from '@/actions/settings';
import type { SiteSettingsRow } from '@/db/queries/site';
import {
  contactSettingsSchema,
  footerSettingsSchema,
  identitySettingsSchema,
  navigationSettingsSchema,
  type ContactSettingsInput,
  type FooterSettingsInput,
  type IdentitySettingsInput,
  type NavigationSettingsInput,
} from '@/lib/settings-schemas';
import { Field } from './Field';
import { FormError } from './FormError';
import { HistoryDrawer } from './HistoryDrawer';
import { MediaPicker } from './MediaPicker';
import { MediaThumbnail } from './MediaThumbnail';
import { DragHandleButton, SortableList } from './SortableList';
import { SubmitButton } from './SubmitButton';
import { Switch } from './Switch';
import { Textarea } from './Textarea';
import { TextInput } from './TextInput';
import { useToast } from './Toast';
import { useUnsavedChanges } from './useUnsavedChanges';

type SettingsTab = 'identity' | 'contact' | 'navigation' | 'footer';

const TABS: { id: SettingsTab; label: string }[] = [
  { id: 'identity', label: 'Identity & SEO' },
  { id: 'contact', label: 'Contact & Social' },
  { id: 'navigation', label: 'Navigation' },
  { id: 'footer', label: 'Footer' },
];

function applyServerFieldErrors<T extends Record<string, unknown>>(
  form: UseFormReturn<T>,
  fieldErrors?: Record<string, string[] | undefined>,
) {
  if (!fieldErrors) return;
  for (const [key, messages] of Object.entries(fieldErrors)) {
    if (key === '_form' || !messages?.[0]) continue;
    form.setError(key as Parameters<UseFormReturn<T>['setError']>[0], {
      type: 'server',
      message: messages[0],
    });
  }
}

export function SettingsClient({
  settings,
  initialMedia,
}: {
  settings: SiteSettingsRow;
  initialMedia: Record<string, MediaItem>;
}) {
  const toast = useToast();
  const [activeTab, setActiveTab] = useState<SettingsTab>('identity');
  const [mediaMap, setMediaMap] = useState<Record<string, MediaItem>>(initialMedia);
  const [pickerTarget, setPickerTarget] = useState<'favicon' | 'og' | 'resume' | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);

  // --- Form 1: Identity & SEO ---
  const identityForm = useForm<IdentitySettingsInput>({
    resolver: zodResolver(identitySettingsSchema),
    defaultValues: {
      siteName: settings.siteName,
      tagline: settings.tagline,
      faviconMediaId: settings.faviconMediaId,
      ogImageMediaId: settings.ogImageMediaId,
      seoTitleTemplate: settings.seoDefaults?.titleTemplate ?? '',
      seoDescription: settings.seoDefaults?.description ?? '',
    },
  });

  // --- Form 2: Contact & Social ---
  const contactForm = useForm<ContactSettingsInput>({
    resolver: zodResolver(contactSettingsSchema),
    defaultValues: {
      contactEmail: settings.contactEmail,
      socials: (settings.socials ?? []).map((s, i) => ({
        id: `social-${i}-${s.icon}`,
        label: s.label,
        url: s.url,
        icon: s.icon,
      })),
      resumeMediaId: settings.resumeMediaId,
      resumeUrlFallback: settings.resumeUrlFallback ?? '',
    },
  });

  // --- Form 3: Navigation ---
  const navForm = useForm<NavigationSettingsInput>({
    resolver: zodResolver(navigationSettingsSchema),
    defaultValues: {
      navHome: (settings.navHome ?? []).map((n, i) => ({
        id: `home-${i}-${n.label}`,
        label: n.label,
        href: n.href,
        external: Boolean(n.external),
      })),
      navSubpages: (settings.navSubpages ?? []).map((n, i) => ({
        id: `sub-${i}-${n.label}`,
        label: n.label,
        href: n.href,
        external: Boolean(n.external),
      })),
    },
  });

  // --- Form 4: Footer ---
  const footerForm = useForm<FooterSettingsInput>({
    resolver: zodResolver(footerSettingsSchema),
    defaultValues: {
      copyright: settings.footer.copyright,
      backToTopLabel: settings.footer.backToTopLabel,
      backToTopHref: settings.footer.backToTopHref,
      disciplineLabel: settings.footer.disciplineLabel,
      disciplineCtaLabel: settings.footer.disciplineCta.label,
      disciplineCtaHref: settings.footer.disciplineCta.href,
      disciplineCtaExternal: Boolean(settings.footer.disciplineCta.external),
    },
  });

  const anyDirty =
    identityForm.formState.isDirty ||
    contactForm.formState.isDirty ||
    navForm.formState.isDirty ||
    footerForm.formState.isDirty;
  useUnsavedChanges(anyDirty);

  const [identityError, setIdentityError] = useState<string | null>(null);
  const [contactError, setContactError] = useState<string | null>(null);
  const [navError, setNavError] = useState<string | null>(null);
  const [footerError, setFooterError] = useState<string | null>(null);

  const faviconId = useWatch({ control: identityForm.control, name: 'faviconMediaId' });
  const ogId = useWatch({ control: identityForm.control, name: 'ogImageMediaId' });
  const resumeId = useWatch({ control: contactForm.control, name: 'resumeMediaId' });
  const socials = useWatch({ control: contactForm.control, name: 'socials' }) ?? [];
  const navHome = useWatch({ control: navForm.control, name: 'navHome' }) ?? [];
  const navSubpages = useWatch({ control: navForm.control, name: 'navSubpages' }) ?? [];
  const disciplineCtaExternal = useWatch({
    control: footerForm.control,
    name: 'disciplineCtaExternal',
  });

  const onSaveIdentity = identityForm.handleSubmit(async (data) => {
    setIdentityError(null);
    const res = await updateIdentitySettings(data);
    if (!res.ok) {
      setIdentityError(res.error);
      applyServerFieldErrors(identityForm, res.fieldErrors);
      toast.error(res.error);
      return;
    }
    identityForm.reset(data);
    toast.success('Identity & SEO settings saved.');
  });

  const onSaveContact = contactForm.handleSubmit(async (data) => {
    setContactError(null);
    const res = await updateContactSettings(data);
    if (!res.ok) {
      setContactError(res.error);
      applyServerFieldErrors(contactForm, res.fieldErrors);
      toast.error(res.error);
      return;
    }
    contactForm.reset(data);
    toast.success('Contact & social settings saved.');
  });

  const onSaveNav = navForm.handleSubmit(async (data) => {
    setNavError(null);
    const res = await updateNavigationSettings(data);
    if (!res.ok) {
      setNavError(res.error);
      applyServerFieldErrors(navForm, res.fieldErrors);
      toast.error(res.error);
      return;
    }
    navForm.reset(data);
    toast.success('Navigation settings saved.');
  });

  const onSaveFooter = footerForm.handleSubmit(async (data) => {
    setFooterError(null);
    const res = await updateFooterSettings(data);
    if (!res.ok) {
      setFooterError(res.error);
      applyServerFieldErrors(footerForm, res.fieldErrors);
      toast.error(res.error);
      return;
    }
    footerForm.reset(data);
    toast.success('Footer settings saved.');
  });

  const switchTab = (next: SettingsTab) => {
    setActiveTab(next);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-neutral-900">Settings</h1>
          <p className="mt-1 text-sm text-neutral-600">
            Site-wide identity, contact details, navigation menus, and footer copy.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setHistoryOpen(true)}
            className="inline-flex w-fit rounded-md border border-neutral-300 bg-white px-3.5 py-2 text-sm font-medium text-neutral-800 transition hover:bg-neutral-100"
          >
            History
          </button>
          <button
            type="button"
            onClick={() => {
              void (async () => {
                const res = await fetch('/api/admin/backup');
                if (!res.ok) {
                  toast.error('Failed to download backup.');
                  return;
                }
                const blob = await res.blob();
                const url = URL.createObjectURL(blob);
                const link = document.createElement('a');
                link.href = url;
                link.download = `portfolio-backup-${new Date().toISOString().slice(0, 10)}.json`;
                link.click();
                URL.revokeObjectURL(url);
                toast.success('Backup downloaded.');
              })();
            }}
            className="inline-flex w-fit rounded-md border border-neutral-300 bg-white px-3.5 py-2 text-sm font-medium text-neutral-800 transition hover:bg-neutral-100"
          >
            Download content backup
          </button>
          <Link
            href="/admin/settings/account"
            className="inline-flex w-fit rounded-md border border-neutral-300 bg-white px-3.5 py-2 text-sm font-medium text-neutral-800 transition hover:bg-neutral-100"
          >
            Account &amp; password
          </Link>
        </div>
      </div>

      {/* Tabs */}
      <div
        role="tablist"
        aria-label="Settings sections"
        className="flex flex-wrap gap-1.5 border-b border-neutral-200 pb-3"
      >
        {TABS.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => switchTab(tab.id)}
              className={`rounded-md px-3.5 py-2 text-sm font-medium transition ${
                active
                  ? 'bg-neutral-900 text-white'
                  : 'text-neutral-700 hover:bg-neutral-100 hover:text-neutral-900'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* 1. Identity & SEO */}
      {activeTab === 'identity' ? (
        <form
          onSubmit={onSaveIdentity}
          className="max-w-2xl space-y-5 rounded-lg border border-neutral-200 bg-white p-6"
        >
          <Field
            id="siteName"
            label="Site name"
            required
            error={identityForm.formState.errors.siteName?.message}
          >
            <TextInput id="siteName" {...identityForm.register('siteName')} />
          </Field>

          <Field
            id="tagline"
            label="Tagline"
            error={identityForm.formState.errors.tagline?.message}
          >
            <TextInput id="tagline" {...identityForm.register('tagline')} />
          </Field>

          {/* Favicon */}
          <div className="space-y-2">
            <span className="block text-sm font-medium text-neutral-800">Favicon</span>
            <div className="flex flex-wrap items-center gap-4">
              <div className="size-16 overflow-hidden rounded-md border border-neutral-200 bg-neutral-100">
                {faviconId && mediaMap[faviconId] ? (
                  <MediaThumbnail item={mediaMap[faviconId]!} />
                ) : (
                  <div className="flex h-full items-center justify-center text-xs text-neutral-400">
                    None
                  </div>
                )}
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setPickerTarget('favicon')}
                  className="rounded-md border border-neutral-300 bg-white px-3 py-1.5 text-xs font-medium text-neutral-800 hover:bg-neutral-100"
                >
                  Choose image
                </button>
                {faviconId ? (
                  <button
                    type="button"
                    onClick={() =>
                      identityForm.setValue('faviconMediaId', null, { shouldDirty: true })
                    }
                    className="rounded-md px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50"
                  >
                    Remove
                  </button>
                ) : null}
              </div>
            </div>
          </div>

          {/* OG Image */}
          <div className="space-y-2">
            <span className="block text-sm font-medium text-neutral-800">Default OG image</span>
            <div className="flex flex-wrap items-center gap-4">
              <div className="h-16 w-28 overflow-hidden rounded-md border border-neutral-200 bg-neutral-100">
                {ogId && mediaMap[ogId] ? (
                  <MediaThumbnail item={mediaMap[ogId]!} />
                ) : (
                  <div className="flex h-full items-center justify-center text-xs text-neutral-400">
                    Auto
                  </div>
                )}
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setPickerTarget('og')}
                  className="rounded-md border border-neutral-300 bg-white px-3 py-1.5 text-xs font-medium text-neutral-800 hover:bg-neutral-100"
                >
                  Choose image
                </button>
                {ogId ? (
                  <button
                    type="button"
                    onClick={() =>
                      identityForm.setValue('ogImageMediaId', null, { shouldDirty: true })
                    }
                    className="rounded-md px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50"
                  >
                    Remove
                  </button>
                ) : null}
              </div>
            </div>
            {!ogId ? (
              <p className="rounded-md border border-neutral-200 bg-neutral-50 px-3 py-2 text-xs text-neutral-600">
                No custom OG image set — the site automatically serves the generated social preview
                image at <code>/opengraph-image</code> (1200×630 PNG using your site name and
                tagline).
              </p>
            ) : null}
          </div>

          <Field
            id="seoTitleTemplate"
            label="SEO title template"
            description="Use %s for the page title (for example: %s — Mann Majethiya)."
            error={identityForm.formState.errors.seoTitleTemplate?.message}
          >
            <TextInput id="seoTitleTemplate" {...identityForm.register('seoTitleTemplate')} />
          </Field>

          <Field
            id="seoDescription"
            label="Default SEO description"
            error={identityForm.formState.errors.seoDescription?.message}
          >
            <Textarea id="seoDescription" {...identityForm.register('seoDescription')} />
          </Field>

          <FormError message={identityError} />

          <div className="flex items-center gap-3 pt-2">
            <SubmitButton isPending={identityForm.formState.isSubmitting}>
              Save Identity &amp; SEO
            </SubmitButton>
            {identityForm.formState.isDirty ? (
              <span className="text-xs text-amber-700">Unsaved changes</span>
            ) : null}
          </div>
        </form>
      ) : null}

      {/* 2. Contact & Social */}
      {activeTab === 'contact' ? (
        <form
          onSubmit={onSaveContact}
          className="max-w-2xl space-y-6 rounded-lg border border-neutral-200 bg-white p-6"
        >
          <Field
            id="contactEmail"
            label="Public contact email"
            required
            error={contactForm.formState.errors.contactEmail?.message}
          >
            <TextInput id="contactEmail" type="email" {...contactForm.register('contactEmail')} />
          </Field>

          {/* Social links sortable list */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-neutral-800">Social links</span>
              <button
                type="button"
                onClick={() =>
                  contactForm.setValue(
                    'socials',
                    [
                      ...socials,
                      {
                        id: `social-${Date.now()}`,
                        label: '',
                        url: 'https://',
                        icon: 'link',
                      },
                    ],
                    { shouldDirty: true },
                  )
                }
                className="rounded-md border border-neutral-300 bg-white px-3 py-1.5 text-xs font-medium text-neutral-800 hover:bg-neutral-100"
              >
                + Add social link
              </button>
            </div>

            {socials.length === 0 ? (
              <p className="rounded-md border border-dashed border-neutral-300 p-4 text-center text-xs text-neutral-500">
                No social links yet.
              </p>
            ) : (
              <SortableList
                items={socials.map((s, idx) => ({ ...s, id: s.id ?? `social-${idx}` }))}
                onReorder={(next) => contactForm.setValue('socials', next, { shouldDirty: true })}
              >
                {({ item, index, handleProps }) => (
                  <div className="flex flex-col gap-2 rounded-md border border-neutral-200 bg-neutral-50 p-3 sm:flex-row sm:items-center">
                    <DragHandleButton {...handleProps} />
                    <div className="grid flex-1 grid-cols-1 gap-2 sm:grid-cols-[1fr_2fr_0.8fr]">
                      <TextInput
                        aria-label={`Social label ${index + 1}`}
                        placeholder="Label"
                        value={item.label}
                        onChange={(e) => {
                          const next = [...socials];
                          next[index] = { ...next[index]!, label: e.target.value };
                          contactForm.setValue('socials', next, { shouldDirty: true });
                        }}
                      />
                      <TextInput
                        aria-label={`Social URL ${index + 1}`}
                        placeholder="https://..."
                        value={item.url}
                        onChange={(e) => {
                          const next = [...socials];
                          next[index] = { ...next[index]!, url: e.target.value };
                          contactForm.setValue('socials', next, { shouldDirty: true });
                        }}
                      />
                      <TextInput
                        aria-label={`Social icon key ${index + 1}`}
                        placeholder="icon key"
                        value={item.icon}
                        onChange={(e) => {
                          const next = [...socials];
                          next[index] = { ...next[index]!, icon: e.target.value };
                          contactForm.setValue('socials', next, { shouldDirty: true });
                        }}
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        contactForm.setValue(
                          'socials',
                          socials.filter((_, i) => i !== index),
                          { shouldDirty: true },
                        )
                      }
                      className="self-end rounded px-2 py-1 text-xs font-medium text-red-700 hover:bg-red-50 sm:self-center"
                    >
                      Remove
                    </button>
                  </div>
                )}
              </SortableList>
            )}
            {contactForm.formState.errors.socials?.message ? (
              <p className="text-xs text-red-700">{contactForm.formState.errors.socials.message}</p>
            ) : null}
          </div>

          {/* CV PDF Picker */}
          <div className="space-y-2 border-t border-neutral-200 pt-4">
            <span className="block text-sm font-medium text-neutral-800">CV file (PDF)</span>
            <div className="flex flex-wrap items-center gap-3">
              <div className="min-w-0 flex-1 rounded-md border border-neutral-200 bg-neutral-50 px-3 py-2 text-xs text-neutral-700">
                {resumeId && mediaMap[resumeId] ? mediaMap[resumeId]!.filename : 'No PDF selected'}
              </div>
              <button
                type="button"
                onClick={() => setPickerTarget('resume')}
                className="rounded-md border border-neutral-300 bg-white px-3 py-2 text-xs font-medium text-neutral-800 hover:bg-neutral-100"
              >
                Choose PDF
              </button>
              {resumeId ? (
                <button
                  type="button"
                  onClick={() => contactForm.setValue('resumeMediaId', null, { shouldDirty: true })}
                  className="rounded-md px-2.5 py-2 text-xs font-medium text-red-700 hover:bg-red-50"
                >
                  Remove
                </button>
              ) : null}
            </div>
          </div>

          <Field
            id="resumeUrlFallback"
            label="CV fallback URL"
            description="Used only if no PDF is selected above (must start with https://)."
            error={contactForm.formState.errors.resumeUrlFallback?.message}
          >
            <TextInput
              id="resumeUrlFallback"
              placeholder="https://..."
              {...contactForm.register('resumeUrlFallback')}
            />
          </Field>

          <FormError message={contactError} />

          <div className="flex items-center gap-3 pt-2">
            <SubmitButton isPending={contactForm.formState.isSubmitting}>
              Save Contact &amp; Social
            </SubmitButton>
            {contactForm.formState.isDirty ? (
              <span className="text-xs text-amber-700">Unsaved changes</span>
            ) : null}
          </div>
        </form>
      ) : null}

      {/* 3. Navigation */}
      {activeTab === 'navigation' ? (
        <form
          onSubmit={onSaveNav}
          className="max-w-3xl space-y-8 rounded-lg border border-neutral-200 bg-white p-6"
        >
          {/* Home page menu */}
          <NavListEditor
            title="Home page menu"
            description="Shown in the floating navigation bar on the home page. URLs must start with /, #, ./#, or https://."
            items={navHome.map((n, i) => ({ ...n, id: n.id ?? `home-${i}` }))}
            onChange={(next) =>
              navForm.setValue('navHome', next, {
                shouldDirty: true,
                shouldValidate: navForm.formState.isSubmitted,
              })
            }
            errors={navForm.formState.errors.navHome}
            prefix="home"
          />

          {/* Sub-page menu */}
          <div className="border-t border-neutral-200 pt-6">
            <NavListEditor
              title="Sub-page menu"
              description="Shown on discipline pages (e.g. /video-editing)."
              items={navSubpages.map((n, i) => ({ ...n, id: n.id ?? `sub-${i}` }))}
              onChange={(next) =>
                navForm.setValue('navSubpages', next, {
                  shouldDirty: true,
                  shouldValidate: navForm.formState.isSubmitted,
                })
              }
              errors={navForm.formState.errors.navSubpages}
              prefix="sub"
            />
          </div>

          <FormError message={navError} />

          <div className="flex items-center gap-3 pt-2">
            <SubmitButton isPending={navForm.formState.isSubmitting}>Save Navigation</SubmitButton>
            {navForm.formState.isDirty ? (
              <span className="text-xs text-amber-700">Unsaved changes</span>
            ) : null}
          </div>
        </form>
      ) : null}

      {/* 4. Footer */}
      {activeTab === 'footer' ? (
        <form
          onSubmit={onSaveFooter}
          className="max-w-2xl space-y-5 rounded-lg border border-neutral-200 bg-white p-6"
        >
          <Field
            id="copyright"
            label="Copyright text"
            required
            error={footerForm.formState.errors.copyright?.message}
          >
            <TextInput id="copyright" {...footerForm.register('copyright')} />
          </Field>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field
              id="backToTopLabel"
              label="Back-to-top label"
              required
              error={footerForm.formState.errors.backToTopLabel?.message}
            >
              <TextInput id="backToTopLabel" {...footerForm.register('backToTopLabel')} />
            </Field>
            <Field
              id="backToTopHref"
              label="Back-to-top link"
              required
              error={footerForm.formState.errors.backToTopHref?.message}
            >
              <TextInput id="backToTopHref" {...footerForm.register('backToTopHref')} />
            </Field>
          </div>

          <div className="space-y-4 border-t border-neutral-200 pt-4">
            <h2 className="text-sm font-semibold text-neutral-900">Sub-page footer</h2>
            <Field
              id="disciplineLabel"
              label="Sub-page footer label"
              required
              error={footerForm.formState.errors.disciplineLabel?.message}
            >
              <TextInput id="disciplineLabel" {...footerForm.register('disciplineLabel')} />
            </Field>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field
                id="disciplineCtaLabel"
                label="All disciplines button label"
                required
                error={footerForm.formState.errors.disciplineCtaLabel?.message}
              >
                <TextInput id="disciplineCtaLabel" {...footerForm.register('disciplineCtaLabel')} />
              </Field>
              <Field
                id="disciplineCtaHref"
                label="All disciplines link"
                required
                error={footerForm.formState.errors.disciplineCtaHref?.message}
              >
                <TextInput id="disciplineCtaHref" {...footerForm.register('disciplineCtaHref')} />
              </Field>
            </div>

            <div className="flex items-center gap-3">
              <Switch
                id="disciplineCtaExternal"
                label="Open All disciplines link in a new tab"
                checked={Boolean(disciplineCtaExternal)}
                onChange={(val) =>
                  footerForm.setValue('disciplineCtaExternal', val, { shouldDirty: true })
                }
              />
              <label htmlFor="disciplineCtaExternal" className="text-sm text-neutral-700">
                Open in a new tab
              </label>
            </div>
          </div>

          <FormError message={footerError} />

          <div className="flex items-center gap-3 pt-2">
            <SubmitButton isPending={footerForm.formState.isSubmitting}>Save Footer</SubmitButton>
            {footerForm.formState.isDirty ? (
              <span className="text-xs text-amber-700">Unsaved changes</span>
            ) : null}
          </div>
        </form>
      ) : null}

      {/* Shared MediaPicker */}
      <MediaPicker
        open={pickerTarget !== null}
        onClose={() => setPickerTarget(null)}
        imagesOnly={pickerTarget === 'favicon' || pickerTarget === 'og'}
        pdfOnly={pickerTarget === 'resume'}
        title={
          pickerTarget === 'favicon'
            ? 'Choose favicon (images only)'
            : pickerTarget === 'og'
              ? 'Choose default OG image (images only)'
              : 'Choose CV file (PDF only)'
        }
        onSelect={(item) => {
          setMediaMap((prev) => ({ ...prev, [item.id]: item }));
          if (pickerTarget === 'favicon') {
            identityForm.setValue('faviconMediaId', item.id, { shouldDirty: true });
          } else if (pickerTarget === 'og') {
            identityForm.setValue('ogImageMediaId', item.id, { shouldDirty: true });
          } else if (pickerTarget === 'resume') {
            contactForm.setValue('resumeMediaId', item.id, { shouldDirty: true });
          }
        }}
      />

      <HistoryDrawer
        open={historyOpen}
        onClose={() => setHistoryOpen(false)}
        entityType="site_settings"
        entityId={settings.id}
        title="Settings revision history"
        onRestored={() => window.location.reload()}
      />
    </div>
  );
}

type NavErrors =
  | {
      [index: number]:
        | {
            label?: { message?: string };
            href?: { message?: string };
          }
        | undefined;
      message?: string;
    }
  | undefined;

function NavListEditor({
  title,
  description,
  items,
  onChange,
  errors,
  prefix,
}: {
  title: string;
  description: string;
  items: Array<{ id: string; label: string; href: string; external: boolean }>;
  onChange: (next: Array<{ id: string; label: string; href: string; external: boolean }>) => void;
  errors?: NavErrors;
  prefix: string;
}) {
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-neutral-900">{title}</h2>
          <p className="text-xs text-neutral-500">{description}</p>
        </div>
        <button
          type="button"
          onClick={() =>
            onChange([
              ...items,
              { id: `${prefix}-${Date.now()}`, label: '', href: '#', external: false },
            ])
          }
          className="rounded-md border border-neutral-300 bg-white px-3 py-1.5 text-xs font-medium text-neutral-800 hover:bg-neutral-100"
        >
          + Add link
        </button>
      </div>

      {items.length === 0 ? (
        <p className="rounded-md border border-dashed border-neutral-300 p-4 text-center text-xs text-neutral-500">
          No menu items yet.
        </p>
      ) : (
        <SortableList items={items} onReorder={onChange}>
          {({ item, index, handleProps }) => (
            <div className="flex flex-col gap-2.5 rounded-md border border-neutral-200 bg-neutral-50 p-3 sm:flex-row sm:items-center">
              <DragHandleButton {...handleProps} />
              <div className="grid flex-1 grid-cols-1 gap-2 sm:grid-cols-2">
                <div>
                  <TextInput
                    aria-label={`${title} label ${index + 1}`}
                    placeholder="Label"
                    value={item.label}
                    onChange={(e) => {
                      const next = [...items];
                      next[index] = { ...next[index]!, label: e.target.value };
                      onChange(next);
                    }}
                  />
                  {errors?.[index]?.label?.message ? (
                    <p className="mt-0.5 text-xs text-red-700">{errors[index]!.label!.message}</p>
                  ) : null}
                </div>
                <div>
                  <TextInput
                    aria-label={`${title} href ${index + 1}`}
                    placeholder="#section or /path"
                    value={item.href}
                    onChange={(e) => {
                      const next = [...items];
                      next[index] = { ...next[index]!, href: e.target.value };
                      onChange(next);
                    }}
                  />
                  {errors?.[index]?.href?.message ? (
                    <p className="mt-0.5 text-xs text-red-700">{errors[index]!.href!.message}</p>
                  ) : null}
                </div>
              </div>
              <div className="flex items-center justify-between gap-3 sm:justify-end">
                <div className="flex items-center gap-2">
                  <Switch
                    id={`${prefix}-ext-${item.id}`}
                    label={`Open ${item.label || 'link'} in a new tab`}
                    checked={item.external}
                    onChange={(val) => {
                      const next = [...items];
                      next[index] = { ...next[index]!, external: val };
                      onChange(next);
                    }}
                  />
                  <span className="text-xs whitespace-nowrap text-neutral-600">New tab</span>
                </div>
                <button
                  type="button"
                  onClick={() => onChange(items.filter((_, i) => i !== index))}
                  className="rounded px-2 py-1 text-xs font-medium text-red-700 hover:bg-red-50"
                >
                  Remove
                </button>
              </div>
            </div>
          )}
        </SortableList>
      )}
    </div>
  );
}
