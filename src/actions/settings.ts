'use server';

import { eq } from 'drizzle-orm';
import { getDb } from '@/db/client';
import { siteSettings } from '@/db/schema';
import { adminAction } from '@/lib/auth-guard';
import { CACHE_TAGS } from '@/lib/cache';
import {
  contactSettingsSchema,
  footerSettingsSchema,
  identitySettingsSchema,
  navigationSettingsSchema,
} from '@/lib/settings-schemas';

const SETTINGS_REVALIDATE_TAGS = [CACHE_TAGS.site, CACHE_TAGS.media, CACHE_TAGS.page('/')];

async function getDefaultSettingsRow() {
  const db = getDb();
  const [row] = await db
    .select()
    .from(siteSettings)
    .where(eq(siteSettings.key, 'default'))
    .limit(1);
  if (!row) {
    throw new Error('Site settings row ("default") not found.');
  }
  return row;
}

export const updateIdentitySettings = adminAction(
  identitySettingsSchema,
  async (input) => {
    const existing = await getDefaultSettingsRow();
    const db = getDb();

    await db
      .update(siteSettings)
      .set({
        siteName: input.siteName,
        tagline: input.tagline,
        faviconMediaId: input.faviconMediaId,
        ogImageMediaId: input.ogImageMediaId,
        seoDefaults: {
          titleTemplate: input.seoTitleTemplate || undefined,
          description: input.seoDescription || undefined,
        },
      })
      .where(eq(siteSettings.id, existing.id));

    return { saved: true };
  },
  { revalidateTags: SETTINGS_REVALIDATE_TAGS },
);

export const updateContactSettings = adminAction(
  contactSettingsSchema,
  async (input) => {
    const existing = await getDefaultSettingsRow();
    const db = getDb();

    await db
      .update(siteSettings)
      .set({
        contactEmail: input.contactEmail,
        socials: input.socials.map((s) => ({
          label: s.label,
          url: s.url,
          icon: s.icon,
        })),
        resumeMediaId: input.resumeMediaId,
        resumeUrlFallback: input.resumeUrlFallback || null,
      })
      .where(eq(siteSettings.id, existing.id));

    return { saved: true };
  },
  { revalidateTags: SETTINGS_REVALIDATE_TAGS },
);

export const updateNavigationSettings = adminAction(
  navigationSettingsSchema,
  async (input) => {
    const existing = await getDefaultSettingsRow();
    const db = getDb();

    await db
      .update(siteSettings)
      .set({
        navHome: input.navHome.map((n) => ({
          label: n.label,
          href: n.href,
          external: n.external,
        })),
        navSubpages: input.navSubpages.map((n) => ({
          label: n.label,
          href: n.href,
          external: n.external,
        })),
      })
      .where(eq(siteSettings.id, existing.id));

    return { saved: true };
  },
  { revalidateTags: SETTINGS_REVALIDATE_TAGS },
);

export const updateFooterSettings = adminAction(
  footerSettingsSchema,
  async (input) => {
    const existing = await getDefaultSettingsRow();
    const db = getDb();

    await db
      .update(siteSettings)
      .set({
        footer: {
          copyright: input.copyright,
          backToTopLabel: input.backToTopLabel,
          backToTopHref: input.backToTopHref,
          disciplineLabel: input.disciplineLabel,
          disciplineCta: {
            label: input.disciplineCtaLabel,
            href: input.disciplineCtaHref,
            external: input.disciplineCtaExternal,
          },
        },
      })
      .where(eq(siteSettings.id, existing.id));

    return { saved: true };
  },
  { revalidateTags: SETTINGS_REVALIDATE_TAGS },
);
