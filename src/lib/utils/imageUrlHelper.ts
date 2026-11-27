const envCdnUrl = process.env.NEXT_PUBLIC_IMAGE_CDN_URL?.trim().replace(/\/+$/, '');
export const CLOUDFRONT_CDN_URL = (
  envCdnUrl && !envCdnUrl.includes('amazonaws.com') && !envCdnUrl.includes('.s3.')
    ? envCdnUrl
    : 'https://d1byysqtn3kc9d.cloudfront.net'
);

/**
 * Transforms any S3 URL (virtual-hosted or path-style) or CloudFront URL into
 * the canonical CloudFront CDN distribution URL for ultra-fast, cached asset delivery.
 */
export function getOptimizedImageUrl(
  originalUrl?: string | null,
  _variant: '400' | '600' | '1000' | '1600' = '400'
): string {
  if (!originalUrl || typeof originalUrl !== 'string') {
    return '';
  }

  const trimmed = originalUrl.trim();
  if (!trimmed) {
    return '';
  }

  if (trimmed.startsWith('data:') || trimmed.startsWith('/') || !trimmed.startsWith('http')) {
    return trimmed;
  }

  const cdnOrigin = CLOUDFRONT_CDN_URL;
  const isS3Url = trimmed.includes('amazonaws.com') || trimmed.includes('.s3.') || trimmed.includes('industryguru.s3');
  const isCdnUrl = trimmed.includes('cloudfront.net') || trimmed.startsWith(cdnOrigin);

  if (!isS3Url && !isCdnUrl) {
    return trimmed;
  }

  try {
    const url = new URL(trimmed);
    let pathname = url.pathname.replace(/^\/+/, '');
    
    // Strip redundant bucket path if path-style S3 was used (e.g. /optimaconnect/products/img.webp)
    if (pathname.startsWith('optimaconnect/')) {
      pathname = pathname.replace(/^optimaconnect\//, '');
    }

    return `${cdnOrigin}/${pathname}`;
  } catch {
    return trimmed;
  }
}

/**
 * Validates whether an image URL comes from a trusted store/media host and
 * converts any S3/CDN assets directly to the fast CloudFront CDN endpoint.
 */
export function getSafeImageUrl(
  imageUrl: string | null | undefined,
  fallback = '/placeholder-category.svg',
): string {
  if (!imageUrl || typeof imageUrl !== 'string') return fallback;
  const trimmed = imageUrl.trim();
  if (!trimmed) return fallback;
  if (trimmed.startsWith('data:image/')) return trimmed;
  if (trimmed.startsWith('/')) return trimmed;

  if (
    trimmed.includes('dummyimage.com') ||
    trimmed.includes('via.placeholder.com') ||
    trimmed.includes('placehold.co')
  ) {
    if (/optima/i.test(trimmed)) {
      return '/optima-connect-logo.svg';
    }
    return fallback;
  }

  try {
    const url = new URL(trimmed);
    const cdnHost = new URL(CLOUDFRONT_CDN_URL).hostname;
    const apiHost = process.env.NEXT_PUBLIC_API_URL
      ? new URL(process.env.NEXT_PUBLIC_API_URL).hostname
      : '';

    const isS3OrCdn =
      url.hostname === cdnHost ||
      url.hostname.includes('cloudfront.net') ||
      url.hostname.includes('amazonaws.com') ||
      url.hostname === 'industryguru.s3.ap-southeast-2.amazonaws.com';

    if (isS3OrCdn) {
      return getOptimizedImageUrl(trimmed);
    }

    // Direct seller media streaming routes (local dev or production)
    if (url.pathname.includes('/seller/media/')) {
      return trimmed;
    }

    // Whitelisted remote hosts configured in next.config.js remotePatterns
    const trustedHosts = [
      'imimg.com',
      'images.unsplash.com',
      'daisyui.com',
      'res.cloudinary.com',
      'googleusercontent.com',
      'ibb.co',
      'toolworld.in',
      'optimaconnect.in',
      'localhost',
      '127.0.0.1',
    ];
    const isTrustedHost = trustedHosts.some(
      (h) => url.hostname === h || url.hostname.endsWith(`.${h}`)
    );
    if (isTrustedHost) {
      return trimmed;
    }

    const trustedApiMedia = Boolean(apiHost && url.hostname === apiHost && url.pathname.startsWith('/api/seller/media/'));
    return trustedApiMedia ? trimmed : fallback;
  } catch {
    return fallback;
  }
}

export function getBannerImageUrl(
  originalUrl?: string | null,
  width: number = 1600,
  quality = 70
): string {
  if (!originalUrl || typeof originalUrl !== 'string' || !originalUrl.startsWith('http')) {
    return originalUrl || '/logo1.png';
  }
  const cdnUrl = getOptimizedImageUrl(originalUrl, '1600');
  return `/_next/image?url=${encodeURIComponent(cdnUrl)}&w=${width}&q=${quality}`;
}

export const ensureCloudFrontUrl = getOptimizedImageUrl;
