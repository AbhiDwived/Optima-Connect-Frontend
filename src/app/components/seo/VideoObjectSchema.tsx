import JsonLd from "./JsonLd";

export interface VideoObjectInput {
  name: string;
  description?: string;
  thumbnailUrl: string | string[];
  uploadDate: string;
  contentUrl?: string;
  embedUrl?: string;
}

export function parseYouTubeVideoId(url?: string): string | null {
  if (!url) return null;
  const match = url.match(
    /(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([\w-]{11})/i
  );
  return match ? match[1] : null;
}

export function buildYouTubeEmbedUrl(videoId: string): string {
  return `https://www.youtube.com/embed/${videoId}`;
}

export function buildYouTubeThumbnailUrl(videoId: string): string {
  return `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;
}

export function safeIsoDate(input?: string | number | Date, fallbackIso = "2026-01-01T00:00:00Z"): string {
  if (!input) return fallbackIso;
  const d = new Date(input);
  return isNaN(d.getTime()) ? fallbackIso : d.toISOString();
}

export default function VideoObjectSchema({ video }: { video: VideoObjectInput }) {
  if (!video || !video.name || !video.uploadDate) return null;

  const rawThumbs = Array.isArray(video.thumbnailUrl)
    ? video.thumbnailUrl
    : [video.thumbnailUrl];
  const validThumbs = rawThumbs.filter(
    (t): t is string => typeof t === "string" && t.trim().length > 0
  );

  if (validThumbs.length === 0) return null;

  const data = {
    "@context": "https://schema.org",
    "@type": "VideoObject",
    name: video.name,
    description: video.description || video.name,
    thumbnailUrl: validThumbs,
    uploadDate: safeIsoDate(video.uploadDate),
    ...(video.embedUrl ? { embedUrl: video.embedUrl } : {}),
    ...(video.contentUrl ? { contentUrl: video.contentUrl } : {}),
  };

  return <JsonLd data={data} />;
}

