import { ImageResponse } from 'next/og';
import { getSiteSettings } from '@/db/queries/site';

export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

async function loadGoogleFont(family: string, weight = 400): Promise<ArrayBuffer | null> {
  try {
    const cssRes = await fetch(
      `https://fonts.googleapis.com/css2?family=${encodeURIComponent(family)}:wght@${weight}&display=swap`,
      { headers: { 'User-Agent': 'Mozilla/5.0' } },
    );
    if (!cssRes.ok) return null;
    const css = await cssRes.text();
    const match = css.match(/src:\s*url\(([^)]+)\)\s*format\('(?:opentype|truetype|woff)'\)/i);
    const url = match?.[1]?.replace(/['"]/g, '');
    if (!url) return null;
    const fontRes = await fetch(url);
    if (!fontRes.ok) return null;
    return await fontRes.arrayBuffer();
  } catch {
    return null;
  }
}

/**
 * Generated Open Graph image used automatically when `site_settings.og_image_media_id` is null.
 */
export default async function OpenGraphImage() {
  const [settings, antonData, monoData] = await Promise.all([
    getSiteSettings(),
    loadGoogleFont('Anton', 400),
    loadGoogleFont('IBM Plex Mono', 400),
  ]);
  const siteName = settings?.siteName ?? '';
  const tagline = settings?.tagline ?? '';

  const fonts: NonNullable<ConstructorParameters<typeof ImageResponse>[1]>['fonts'] = [];
  if (antonData) {
    fonts.push({ name: 'Anton', data: antonData, style: 'normal', weight: 400 });
  }
  if (monoData) {
    fonts.push({ name: 'IBM Plex Mono', data: monoData, style: 'normal', weight: 400 });
  }

  return new ImageResponse(
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        position: 'relative',
        backgroundColor: '#0c0c0c',
        color: '#e9e4da',
        padding: '72px',
        flexDirection: 'column',
        justifyContent: 'space-between',
        overflow: 'hidden',
        fontFamily: monoData ? '"IBM Plex Mono", sans-serif' : 'sans-serif',
      }}
    >
      {/* Decorative orange slab matching Hero motif */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          bottom: 0,
          right: '140px',
          width: '180px',
          backgroundColor: '#f04a1e',
        }}
      />

      <div
        style={{
          display: 'flex',
          fontSize: 24,
          letterSpacing: '0.18em',
          textTransform: 'uppercase',
          color: '#8f8a80',
        }}
      >
        PORTFOLIO
      </div>

      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '24px',
          position: 'relative',
          maxWidth: '820px',
        }}
      >
        <div
          style={{
            fontFamily: antonData ? '"Anton", sans-serif' : 'sans-serif',
            fontSize: 124,
            fontWeight: antonData ? 400 : 900,
            lineHeight: 0.9,
            textTransform: 'uppercase',
            letterSpacing: '-0.02em',
          }}
        >
          {siteName}
        </div>
        {tagline ? (
          <div
            style={{
              fontSize: 26,
              color: '#e9e4da',
              opacity: 0.85,
            }}
          >
            {tagline}
          </div>
        ) : null}
      </div>
    </div>,
    { ...size, fonts },
  );
}
