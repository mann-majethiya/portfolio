import { ImageResponse } from 'next/og';
import { getSiteSettings } from '@/db/queries/site';

export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

/**
 * Generated Open Graph image used automatically when `site_settings.og_image_media_id` is null.
 */
export default async function OpenGraphImage() {
  const settings = await getSiteSettings();
  const siteName = settings?.siteName ?? '';
  const tagline = settings?.tagline ?? '';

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
          fontSize: 28,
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
            fontSize: 124,
            fontWeight: 900,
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
              fontSize: 30,
              color: '#e9e4da',
              opacity: 0.85,
            }}
          >
            {tagline}
          </div>
        ) : null}
      </div>
    </div>,
    { ...size },
  );
}
