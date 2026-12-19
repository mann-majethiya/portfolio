const YOUTUBE_ID_PATTERN = /^[A-Za-z0-9_-]{11}$/;

/**
 * Extract an 11-character YouTube video ID from any supported URL form:
 * - https://www.youtube.com/watch?v=<id>
 * - https://youtu.be/<id>
 * - https://www.youtube.com/embed/<id>
 * - https://youtube.com/shorts/<id>
 * - https://www.youtube-nocookie.com/embed/<id>
 */
export function extractYouTubeId(rawUrl: string): string | null {
  try {
    const url = new URL(rawUrl);
    const host = url.hostname.replace(/^www\./, '').toLowerCase();

    if (host === 'youtu.be') {
      const candidate = url.pathname.split('/').filter(Boolean)[0];
      return candidate && YOUTUBE_ID_PATTERN.test(candidate) ? candidate : null;
    }

    if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com') {
      if (url.pathname === '/watch') {
        const candidate = url.searchParams.get('v');
        return candidate && YOUTUBE_ID_PATTERN.test(candidate) ? candidate : null;
      }

      const parts = url.pathname.split('/').filter(Boolean);
      if (parts[0] === 'embed' || parts[0] === 'shorts' || parts[0] === 'live') {
        const candidate = parts[1];
        return candidate && YOUTUBE_ID_PATTERN.test(candidate) ? candidate : null;
      }
    }

    return null;
  } catch {
    return null;
  }
}

export function getYouTubeEmbedUrl(
  urlOrId: string,
  options?: { autoplay?: boolean },
): string | null {
  const id = YOUTUBE_ID_PATTERN.test(urlOrId) ? urlOrId : extractYouTubeId(urlOrId);
  if (!id) return null;

  const params = new URLSearchParams({
    rel: '0',
    modestbranding: '1',
    playsinline: '1',
    iv_load_policy: '3',
  });
  if (options?.autoplay) {
    params.set('autoplay', '1');
  }
  return `https://www.youtube-nocookie.com/embed/${id}?${params.toString()}`;
}

export function getYouTubeThumbnailUrls(urlOrId: string): {
  primary: string;
  fallback: string;
} | null {
  const id = YOUTUBE_ID_PATTERN.test(urlOrId) ? urlOrId : extractYouTubeId(urlOrId);
  if (!id) return null;

  return {
    primary: `https://i.ytimg.com/vi/${id}/maxresdefault.jpg`,
    fallback: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
  };
}
