import { ImageResponse } from 'next/og';

export const size = { width: 32, height: 32 };
export const contentType = 'image/png';

/**
 * Generated fallback favicon in brand colours when `site_settings.favicon_media_id` is not set.
 */
export default function Icon() {
  return new ImageResponse(
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#0c0c0c',
        borderRadius: '6px',
        color: '#e9e4da',
        fontSize: 18,
        fontWeight: 900,
        letterSpacing: '-0.04em',
      }}
    >
      M<span style={{ color: '#f04a1e' }}>.</span>
    </div>,
    { ...size },
  );
}
