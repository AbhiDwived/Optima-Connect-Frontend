/**
 * SEO Image Helper Utilities
 * Provides standardized, keyword-rich, Google Image Search optimized Alt tags across Optima Connect.
 */

export interface ProductLike {
  name?: string;
  brand?: string;
  category?: string;
  modelNumber?: string;
  title?: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  [key: string]: any;
}

export interface ProductAltOptions {
  index?: number;
  view?: string;
  context?: 'card' | 'gallery' | 'details' | 'thumbnail' | 'grid';
}

/**
 * Generates an SEO-optimized alt text for products
 */
export function getProductAltText(product?: ProductLike | null, options?: ProductAltOptions): string {
  if (!product) return 'Industrial Product - Optima Connect';

  const name = (product.name || product.title || 'Industrial Product').trim();
  const brand = (typeof product.brand === 'string' && product.brand.trim() ? product.brand.trim() : '').trim();
  const category = (typeof product.category === 'string' && product.category.trim() ? product.category.trim() : '').trim();

  const brandPrefix = brand && !name.toLowerCase().includes(brand.toLowerCase()) ? `${brand} ` : '';
  const categorySuffix = category && !name.toLowerCase().includes(category.toLowerCase()) ? ` - ${category}` : '';

  if (options?.context === 'gallery' || options?.context === 'thumbnail') {
    const viewText = options.view ? ` - ${options.view}` : (typeof options.index === 'number' ? ` - View ${options.index + 1}` : '');
    return `${brandPrefix}${name}${viewText} | Optima Connect`.trim();
  }

  if (options?.context === 'card' || options?.context === 'grid') {
    return `Buy ${brandPrefix}${name}${categorySuffix} Online at Best Price | Optima Connect`.trim();
  }

  return `${brandPrefix}${name}${categorySuffix} - Industrial Supplies & Equipment | Optima Connect`.trim();
}

/**
 * Generates an SEO-optimized alt text for categories
 */
export function getCategoryAltText(category?: { name?: string; title?: string } | string | null): string {
  if (!category) return 'Shop Industrial Supplies & Equipment - Optima Connect';
  const name = typeof category === 'string' ? category.trim() : (category.name || category.title || 'Industrial Category').trim();
  return `Shop ${name} - Best Deals on Industrial Products & Supplies | Optima Connect`;
}

/**
 * Generates an SEO-optimized alt text for brands
 */
export function getBrandAltText(
  brand?: { name?: string; display?: string } | string | null,
  type: 'logo' | 'banner' = 'logo'
): string {
  if (!brand) return 'Authorized Industrial Brand Partner - Optima Connect';
  const name = typeof brand === 'string' ? brand.trim() : (brand.name || brand.display || 'Industrial Brand').trim();

  if (type === 'banner') {
    return `${name} Official Products - Genuine Industrial Tools & Supplies | Optima Connect`;
  }
  return `${name} Brand Logo - Authorized Industrial Products Distributor | Optima Connect`;
}

export interface BlogLike {
  title?: string;
  authorName?: string;
  author?: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  [key: string]: any;
}

/**
 * Generates an SEO-optimized alt text for blogs
 */
export function getBlogAltText(
  blog?: BlogLike | null,
  type: 'cover' | 'author' = 'cover'
): string {
  if (!blog) return 'Industrial Buying Guide & Industry Insights - Optima Connect';

  if (type === 'author') {
    const author = blog.authorName || (typeof blog.author === 'string' ? blog.author : 'Optima Connect Specialist');
    return `${author} - Industrial Expert & Author Profile | Optima Connect`;
  }

  const title = (blog.title || 'Industrial Insights').trim();
  return `${title} - Industrial Buying Guide & Insights | Optima Connect`;
}

export interface ProductTitleOptions {
  index?: number;
  view?: string;
  context?: 'card' | 'gallery' | 'details' | 'thumbnail' | 'grid' | 'sitemap';
}

/**
 * Generates an SEO & UX-optimized Image Title (tooltip & sitemap title) for products.
 * Keeps titles concise, distinct from Alt text, and actionable.
 */
export function getProductImageTitle(product?: ProductLike | null, options?: ProductTitleOptions): string {
  if (!product) return 'Industrial Product - Optima Connect';

  const name = (product.name || product.title || 'Industrial Product').trim();
  const brand = (typeof product.brand === 'string' && product.brand.trim() ? product.brand.trim() : '').trim();
  const category = (typeof product.category === 'string' && product.category.trim() ? product.category.trim() : '').trim();

  const brandPrefix = brand && !name.toLowerCase().includes(brand.toLowerCase()) ? `${brand} ` : '';

  if (options?.context === 'card' || options?.context === 'grid') {
    return `View ${brandPrefix}${name} specifications and pricing`.trim();
  }

  if (options?.context === 'gallery' || options?.context === 'thumbnail') {
    const viewText = options.view ? ` - ${options.view}` : (typeof options.index === 'number' ? ` - View ${options.index + 1}` : '');
    return `${brandPrefix}${name}${viewText}`.trim();
  }

  if (options?.context === 'sitemap') {
    const suffix = typeof options.index === 'number' && options.index > 0
      ? ` - Image ${options.index + 1}`
      : (category && !name.toLowerCase().includes(category.toLowerCase()) ? ` - ${category}` : '');
    return `${brandPrefix}${name}${suffix}`.trim();
  }

  return `${brandPrefix}${name}`.trim();
}

/**
 * Generates an SEO & UX-optimized Image Title for categories
 */
export function getCategoryImageTitle(
  category?: { name?: string; title?: string } | string | null,
  options?: { context?: 'banner' | 'grid' | 'sitemap'; index?: number }
): string {
  if (!category) return 'Shop Industrial Supplies & Equipment';
  const name = typeof category === 'string' ? category.trim() : (category.name || category.title || 'Industrial Category').trim();

  if (options?.context === 'banner') {
    return `${name} Industrial Supplies & Equipment - Browse Collection`;
  }
  if (options?.context === 'sitemap') {
    return typeof options.index === 'number' && options.index > 0
      ? `${name} Category Image ${options.index + 1}`
      : `${name} Industrial Supplies & Equipment`;
  }
  return `Explore ${name} Products`;
}

/**
 * Generates an SEO & UX-optimized Image Title for brands
 */
export function getBrandImageTitle(
  brand?: { name?: string; display?: string } | string | null,
  type: 'logo' | 'banner' | 'sitemap' = 'logo'
): string {
  if (!brand) return 'Authorized Industrial Brand Partner';
  const name = typeof brand === 'string' ? brand.trim() : (brand.name || brand.display || 'Industrial Brand').trim();

  if (type === 'banner') {
    return `${name} Official Products & Product Catalog`;
  }
  if (type === 'sitemap') {
    return `${name} Authorized Industrial Distributor & Supplier`;
  }
  return `${name} Official Products & Tools`;
}

/**
 * Generates an SEO & UX-optimized Image Title for blog posts
 */
export function getBlogImageTitle(
  blog?: BlogLike | null,
  type: 'cover' | 'author' | 'sitemap' = 'cover'
): string {
  if (!blog) return 'Industrial Buying Guide & Industry Insights';

  if (type === 'author') {
    const author = blog.authorName || (typeof blog.author === 'string' ? blog.author : 'Optima Connect Specialist');
    return `Author: ${author} - Optima Connect Expert`;
  }

  const title = (blog.title || 'Industrial Insights').trim();
  if (type === 'sitemap') {
    return `${title} - Industrial Buying Guide & Insights`;
  }
  return `Read article: ${title}`;
}

/**
 * Generates an SEO-optimized alt text for promotional banners
 */
export function getBannerAltText(title?: string | null, fallback = 'Industrial Machinery & Tools Special Offers - Optima Connect'): string {
  if (!title || !title.trim()) return fallback;
  return `${title.trim()} - Exclusive Industrial Deals & Discounts | Optima Connect`;
}

/**
 * Generates an SEO & UX-optimized Image Title for promotional banners
 */
export function getBannerImageTitle(title?: string | null, fallback = 'Special Industrial Offers on Optima Connect'): string {
  if (!title || !title.trim()) return fallback;
  return `${title.trim()} - Optima Connect Deals`;
}
