import { sql } from 'drizzle-orm';
import {
  boolean,
  check,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';

// ---------------------------------------------------------------------------
// Enums
// ---------------------------------------------------------------------------

export const contentStatusEnum = pgEnum('content_status', ['draft', 'published']);
export const skillGroupDisplayEnum = pgEnum('skill_group_display', ['bars', 'chips']);
export const revisionActionEnum = pgEnum('revision_action', ['create', 'update', 'delete']);

// ---------------------------------------------------------------------------
// Shared JSON types
// ---------------------------------------------------------------------------

export type NavItemJson = {
  label: string;
  href: string;
  external?: boolean;
  cta?: boolean;
};

export type SocialLinkJson = {
  label: string;
  url: string;
  icon: string;
};

export type SeoJson = {
  title?: string;
  description?: string;
  ogMediaId?: string;
  noindex?: boolean;
};

export type SeoDefaultsJson = {
  titleTemplate?: string;
  description?: string;
};

export type FooterJson = {
  copyright: string;
  backToTopLabel: string;
  backToTopHref: string;
  disciplineLabel: string;
  disciplineCta: NavItemJson;
};

export type EmptyStateJson = {
  text: string;
  href: string;
};

export type SpecItemJson = {
  label: string;
  value: string;
};

export type MediaTabJson = {
  label: string;
  kind: 'image' | 'youtube' | 'video';
  mediaId?: string;
  youtubeUrl?: string;
  posterMediaId?: string;
  aspect: '16:9' | '9:16';
};

// ---------------------------------------------------------------------------
// Shared column helpers
// ---------------------------------------------------------------------------

const timestamps = {
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true })
    .defaultNow()
    .$onUpdate(() => new Date())
    .notNull(),
};

// ---------------------------------------------------------------------------
// Tables (Phase 2 — `messages` and `revisions` are deferred to later phases)
// ---------------------------------------------------------------------------

export const media = pgTable('media', {
  id: uuid('id').defaultRandom().primaryKey(),
  url: text('url').notNull().unique(),
  pathname: text('pathname').notNull().unique(),
  filename: text('filename').notNull(),
  mime: text('mime').notNull(),
  size: integer('size').notNull(),
  width: integer('width'),
  height: integer('height'),
  alt: text('alt').notNull().default(''),
  blurDataUrl: text('blur_data_url'),
  ...timestamps,
});

export const siteSettings = pgTable('site_settings', {
  id: uuid('id').defaultRandom().primaryKey(),
  /** Singleton guard for idempotent upsert (`'default'`). */
  key: text('key').notNull().unique().default('default'),
  siteName: text('site_name').notNull(),
  tagline: text('tagline').notNull().default(''),
  logoMediaId: uuid('logo_media_id').references(() => media.id, { onDelete: 'set null' }),
  faviconMediaId: uuid('favicon_media_id').references(() => media.id, { onDelete: 'set null' }),
  ogImageMediaId: uuid('og_image_media_id').references(() => media.id, { onDelete: 'set null' }),
  seoDefaults: jsonb('seo_defaults').$type<SeoDefaultsJson>().notNull().default({}),
  socials: jsonb('socials').$type<SocialLinkJson[]>().notNull().default([]),
  contactEmail: text('contact_email').notNull(),
  resumeMediaId: uuid('resume_media_id').references(() => media.id, { onDelete: 'set null' }),
  resumeUrlFallback: text('resume_url_fallback'),
  navHome: jsonb('nav_home').$type<NavItemJson[]>().notNull().default([]),
  navSubpages: jsonb('nav_subpages').$type<NavItemJson[]>().notNull().default([]),
  footer: jsonb('footer').$type<FooterJson>().notNull(),
  themeOverrides: jsonb('theme_overrides').$type<Record<string, string>>().notNull().default({}),
  analytics: jsonb('analytics').$type<Record<string, string>>().notNull().default({}),
  ...timestamps,
});

export const pages = pgTable('pages', {
  id: uuid('id').defaultRandom().primaryKey(),
  slug: text('slug').notNull().unique(),
  title: text('title').notNull(),
  status: contentStatusEnum('status').notNull().default('draft'),
  publishedAt: timestamp('published_at', { withTimezone: true }),
  seo: jsonb('seo').$type<SeoJson>().notNull().default({}),
  sortOrder: integer('sort_order').notNull().default(0),
  ...timestamps,
});

export const sections = pgTable(
  'sections',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    pageId: uuid('page_id')
      .notNull()
      .references(() => pages.id, { onDelete: 'cascade' }),
    type: text('type').notNull(),
    sortOrder: integer('sort_order').notNull().default(0),
    visible: boolean('visible').notNull().default(true),
    anchor: text('anchor'),
    content: jsonb('content').$type<Record<string, unknown>>().notNull().default({}),
    ...timestamps,
  },
  (table) => [
    index('sections_page_order_idx').on(table.pageId, table.sortOrder),
    uniqueIndex('sections_page_type_order_idx').on(table.pageId, table.type, table.sortOrder),
  ],
);

export const disciplines = pgTable('disciplines', {
  id: uuid('id').defaultRandom().primaryKey(),
  slug: text('slug').notNull().unique(),
  number: text('number').notNull(),
  title: text('title').notNull(),
  tagline: text('tagline').notNull(),
  /** Optional home-page row description when it differs from the discipline page tagline. */
  cardDescription: text('card_description'),
  cardMediaId: uuid('card_media_id').references(() => media.id, { onDelete: 'set null' }),
  intro: text('intro'),
  /** Nullable: Video Editing has projects and no empty state. */
  emptyState: jsonb('empty_state').$type<EmptyStateJson | null>(),
  seo: jsonb('seo').$type<SeoJson>().notNull().default({}),
  sortOrder: integer('sort_order').notNull().default(0),
  visible: boolean('visible').notNull().default(true),
  ...timestamps,
});

export const projects = pgTable(
  'projects',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    /** Internal stable key for idempotent seeding & admin references (no public /projects/[slug] route in v1). */
    slug: text('slug').notNull().unique(),
    title: text('title').notNull(),
    subtitle: text('subtitle'),
    description: text('description').notNull(),
    brandOrClient: text('brand_or_client'),
    roleNote: text('role_note'),
    statusNote: text('status_note'),
    specs: jsonb('specs').$type<SpecItemJson[]>().notNull().default([]),
    mediaTabs: jsonb('media_tabs').$type<MediaTabJson[]>().notNull().default([]),
    homeGroup: text('home_group'),
    homeOrder: integer('home_order'),
    featured: boolean('featured').notNull().default(false),
    status: contentStatusEnum('status').notNull().default('draft'),
    publishedAt: timestamp('published_at', { withTimezone: true }),
    ...timestamps,
  },
  (table) => [index('projects_status_home_idx').on(table.status, table.homeGroup, table.homeOrder)],
);

export const projectDisciplines = pgTable(
  'project_disciplines',
  {
    projectId: uuid('project_id')
      .notNull()
      .references(() => projects.id, { onDelete: 'cascade' }),
    disciplineId: uuid('discipline_id')
      .notNull()
      .references(() => disciplines.id, { onDelete: 'cascade' }),
    sortOrder: integer('sort_order').notNull().default(0),
  },
  (table) => [
    primaryKey({ columns: [table.projectId, table.disciplineId] }),
    index('project_disciplines_order_idx').on(table.disciplineId, table.sortOrder),
  ],
);

export const skillGroups = pgTable('skill_groups', {
  id: uuid('id').defaultRandom().primaryKey(),
  number: text('number').notNull().unique(),
  title: text('title').notNull(),
  subtitle: text('subtitle'),
  display: skillGroupDisplayEnum('display').notNull(),
  sortOrder: integer('sort_order').notNull().default(0),
  visible: boolean('visible').notNull().default(true),
  ...timestamps,
});

export const skills = pgTable(
  'skills',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    groupId: uuid('group_id')
      .notNull()
      .references(() => skillGroups.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    iconMediaId: uuid('icon_media_id').references(() => media.id, { onDelete: 'set null' }),
    /** 0–100 when set; enforced in Zod/app code so bars have a level and chips stay null. */
    level: integer('level'),
    sortOrder: integer('sort_order').notNull().default(0),
    visible: boolean('visible').notNull().default(true),
    ...timestamps,
  },
  (table) => [
    uniqueIndex('skills_group_name_idx').on(table.groupId, table.name),
    index('skills_group_order_idx').on(table.groupId, table.sortOrder),
    check(
      'skills_level_range_check',
      sql`${table.level} IS NULL OR (${table.level} >= 0 AND ${table.level} <= 100)`,
    ),
  ],
);

export const adminUsers = pgTable('admin_users', {
  id: uuid('id').defaultRandom().primaryKey(),
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  failedAttempts: integer('failed_attempts').notNull().default(0),
  lockedUntil: timestamp('locked_until', { withTimezone: true }),
  lastLoginAt: timestamp('last_login_at', { withTimezone: true }),
  ...timestamps,
});

export const rateLimits = pgTable('rate_limits', {
  key: text('key').primaryKey(),
  count: integer('count').notNull().default(1),
  resetAt: timestamp('reset_at', { withTimezone: true }).notNull(),
});

export const revisions = pgTable(
  'revisions',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    entityType: text('entity_type').notNull(),
    entityId: uuid('entity_id').notNull(),
    action: revisionActionEnum('action').notNull(),
    snapshot: jsonb('snapshot').$type<Record<string, unknown>>().notNull(),
    createdBy: text('created_by').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index('revisions_entity_created_idx').on(table.entityType, table.entityId, table.createdAt),
  ],
);
