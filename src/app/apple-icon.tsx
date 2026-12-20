import { ImageResponse } from 'next/og';

export const size = { width: 180, height: 180 };
export const contentType = 'image/png';

/**
 * Generated fallback Apple touch icon in brand colours when `site_settings.favicon_media_id` is not set.
 */
export default function AppleIcon() {
  return new ImageResponse(
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#0c0c0c',
        color: '#e9e4da',
        fontSize: 96,
        fontWeight: 900,
        letterSpacing: '-0.04em',
      }}
    >
      M<span style={{ color: '#f04a1e' }}>.</span>
    </div>,
    { ...size },
  );
}
