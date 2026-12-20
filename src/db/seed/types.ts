import type {
  EmptyStateJson,
  FooterJson,
  NavItemJson,
  SeoDefaultsJson,
  SeoJson,
  SocialLinkJson,
  SpecItemJson,
} from '@/db/schema';

export interface SeedAsset {
  /** Deterministic key used for Blob pathname `seed/<key>.<ext>`. */
  key: string;
  /** Original source URL extracted from the live Framer site (query params preserved). */
  sourceUrl: string;
  /** Optional repo-relative path for locally extracted SVG icons. */
  localPath?: string;
  filename: string;
  alt: string;
  kind: 'image' | 'icon' | 'pdf';
  width?: number;
  height?: number;
}

export interface SeedMediaTab {
  label: string;
  kind: 'image' | 'youtube' | 'video';
  assetKey?: string;
  youtubeUrl?: string;
  posterAssetKey?: string;
  aspect: '16:9' | '9:16';
}

export interface SeedProject {
  slug: string;
  title: string;
  subtitle?: string | null;
  description: string;
  brandOrClient?: string | null;
  roleNote?: string | null;
  statusNote?: string | null;
  specs: SpecItemJson[];
  mediaTabs: SeedMediaTab[];
  homeGroup?: '3d-experiential' | 'motion-video' | null;
  homeOrder?: number | null;
  featured: boolean;
  disciplineSlugs: Array<{ slug: string; sortOrder: number }>;
}

export interface SeedDiscipline {
  slug: string;
  number: string;
  title: string;
  tagline: string;
  cardDescription?: string | null;
  cardAssetKey?: string | null;
  intro?: string | null;
  emptyState: EmptyStateJson | null;
  seo: SeoJson;
  sortOrder: number;
  visible: boolean;
}

export interface SeedSkillGroup {
  number: string;
  title: string;
  subtitle?: string | null;
  display: 'bars' | 'chips';
  sortOrder: number;
  visible: boolean;
  skills: Array<{
    name: string;
    level: number | null;
    iconAssetKey?: string | null;
    sortOrder: number;
    visible: boolean;
  }>;
}

export interface SeedSection {
  type: 'hero' | 'about' | 'disciplines' | 'selected-projects' | 'skills' | 'contact' | 'footer';
  sortOrder: number;
  visible: boolean;
  anchor: string | null;
  content: Record<string, unknown>;
}

export interface SeedContent {
  extractedAt: string;
  sourceUrl: string;
  assets: SeedAsset[];
  siteSettings: {
    siteName: string;
    tagline: string;
    logoAssetKey?: string | null;
    faviconAssetKey?: string | null;
    ogImageAssetKey?: string | null;
    seoDefaults: SeoDefaultsJson;
    socials: SocialLinkJson[];
    contactEmail: string;
    resumeAssetKey?: string | null;
    resumeUrlFallback?: string | null;
    navHome: NavItemJson[];
    navSubpages: NavItemJson[];
    footer: FooterJson;
  };
  pages: Array<{
    slug: string;
    title: string;
    status: 'draft' | 'published';
    seo: {
      title?: string;
      description?: string;
      ogAssetKey?: string | null;
      noindex?: boolean;
    };
    sortOrder: number;
    sections: SeedSection[];
  }>;
  disciplines: SeedDiscipline[];
  projects: SeedProject[];
  skillGroups: SeedSkillGroup[];
}
