const withBundleAnalyzer = require('@next/bundle-analyzer')({
  enabled: process.env.ANALYZE === 'true',
});

const remoteImagePatterns = (() => {
  const urls = [
    process.env.NEXT_PUBLIC_IMAGE_CDN_URL,
    'https://d1byysqtn3kc9d.cloudfront.net',
    process.env.NEXT_PUBLIC_IMAGE_S3_URL,
    'https://industryguru.s3.ap-southeast-2.amazonaws.com',
  ];
  if (process.env.AWS_S3_BUCKET && process.env.AWS_REGION) {
    urls.push(`https://${process.env.AWS_S3_BUCKET}.s3.${process.env.AWS_REGION}.amazonaws.com`);
  }

  const patterns = urls.filter(Boolean).flatMap((value) => {
    try {
      const url = new URL(value);
      if (url.protocol !== 'https:') return [];
      return [{ protocol: 'https', hostname: url.hostname, port: url.port, pathname: '/**' }];
    } catch {
      return [];
    }
  });

  patterns.push(
    { protocol: 'https', hostname: '**.imimg.com', pathname: '/**' },
    { protocol: 'https', hostname: 'imimg.com', pathname: '/**' },
    { protocol: 'https', hostname: '**.ibb.co', pathname: '/**' },
    { protocol: 'https', hostname: '**.ibb.co.com', pathname: '/**' },
    { protocol: 'https', hostname: 'images.unsplash.com', pathname: '/**' },
    { protocol: 'https', hostname: 'daisyui.com', pathname: '/**' },
    { protocol: 'https', hostname: 'res.cloudinary.com', pathname: '/**' },
    { protocol: 'https', hostname: '**.googleusercontent.com', pathname: '/**' },
    { protocol: 'https', hostname: 'lh3.googleusercontent.com', pathname: '/**' },
    { protocol: 'https', hostname: '**.toolworld.in', pathname: '/**' },
    { protocol: 'https', hostname: 'toolworld.in', pathname: '/**' },
    { protocol: 'https', hostname: 'images.toolworld.in', pathname: '/**' },
    { protocol: 'https', hostname: 'www.toolworld.in', pathname: '/**' },
    { protocol: 'http', hostname: '**.toolworld.in', pathname: '/**' },
    { protocol: 'http', hostname: 'toolworld.in', pathname: '/**' },
    { protocol: 'http', hostname: 'images.toolworld.in', pathname: '/**' },
    { protocol: 'http', hostname: 'www.toolworld.in', pathname: '/**' },
    { protocol: 'https', hostname: '**.optimaconnect.in', pathname: '/**' },
    { protocol: 'https', hostname: 'optimaconnect.in', pathname: '/**' },
    { protocol: 'https', hostname: 'www.optimaconnect.in', pathname: '/**' },
    { protocol: 'http', hostname: '**.optimaconnect.in', pathname: '/**' },
    { protocol: 'http', hostname: 'optimaconnect.in', pathname: '/**' },
    { protocol: 'http', hostname: 'www.optimaconnect.in', pathname: '/**' },
    { protocol: 'http', hostname: 'localhost', pathname: '/**' },
    { protocol: 'http', hostname: 'localhost', port: '5000', pathname: '/**' },
    { protocol: 'http', hostname: '127.0.0.1', pathname: '/**' },
    { protocol: 'http', hostname: '127.0.0.1', port: '5000', pathname: '/**' },
  );

  try {
    const apiUrl = new URL(process.env.NEXT_PUBLIC_API_URL || process.env.API_URL || '');
    const isLocalHost = ['localhost', '127.0.0.1'].includes(apiUrl.hostname);
    const isLocalDevelopment = isLocalHost &&
      (process.env.NODE_ENV !== 'production' || process.env.ALLOW_LOCAL_HTTP_MEDIA === 'true');
    if (apiUrl.protocol === 'https:' || isLocalDevelopment) {
      patterns.push({
        protocol: apiUrl.protocol.replace(':', ''),
        hostname: apiUrl.hostname,
        port: apiUrl.port,
        pathname: '/api/seller/media/**',
      });
    }
  } catch {
  }

  return patterns;
})();

const nextConfig = {
  eslint: { ignoreDuringBuilds: true },
  typescript: { ignoreBuildErrors: false },
  poweredByHeader: false,
  compress: true,
  productionBrowserSourceMaps: false,
  images: {
    remotePatterns: remoteImagePatterns,
    // WebP only: AVIF encoding is several times slower on first view of each image.
    formats: ["image/webp"],
    minimumCacheTTL: 31536000,
    qualities: [25, 50, 60, 65, 70, 75, 80, 85, 90, 100],
    imageSizes: [32, 64, 96, 128, 256, 384],
    deviceSizes: [360, 412, 480, 640, 750, 828, 1080, 1200, 1600, 1920],
  },
  output: 'standalone',
  serverExternalPackages: ['fs'],
  experimental: {
    // NOTE: tried `optimizeCss: true` (Critters) here on 2026-09-13 to fix render-blocking CSS
    // found by a real devtools-throttled Lighthouse audit (FCP == LCP on most storefront routes,
    // gated on the external stylesheet). Verified it added an inline critical-CSS block, but it
    // did NOT defer/async the main <link rel="stylesheet"> — Next 15's App Router emits stylesheets
    // via React 19's native `data-precedence` mechanism, which the (older, unmaintained) Critters
    // library doesn't rewrite into its usual media-swap async pattern. Net effect measured: extra
    // bytes, zero LCP improvement across all 20 routes. Removed rather than ship a no-op. The CSS
    // file-size reduction that actually worked instead: tailwind.userdashboard.config.ts split the
    // one small (userDashboardLayout) route out of tailwind.storefront.config.ts's content glob,
    // so every storefront route stops paying for classes it never uses.
    optimizePackageImports: [
      '@heroui/react',
      '@fortawesome/free-brands-svg-icons',
      '@react-spring/web',
      'recharts',
      'react-icons',
      'lucide-react',
      'framer-motion',
      'motion-dom',
      '@heroicons/react',
      '@headlessui/react',
      'chart.js',
      'react-chartjs-2',
      '@dnd-kit/core',
      '@dnd-kit/sortable',
      'papaparse',
    ],
  },
  webpack: (config, { dev, isServer }) => {
    if (dev) {
      config.watchOptions = {
        ignored: /node_modules/,
        aggregateTimeout: 300,
      };
    }
    if (!isServer) {
      config.optimization = config.optimization || {};
      config.optimization.splitChunks = config.optimization.splitChunks || {};
      config.optimization.splitChunks.cacheGroups = {
        ...(config.optimization.splitChunks.cacheGroups || {}),
        chartjs: {
          test: /[\\/]node_modules[\\/](chart\.js|react-chartjs-2)[\\/]/,
          name: 'chartjs',
          chunks: 'async',
          priority: 30,
        },
        motion: {
          test: /[\\/]node_modules[\\/](framer-motion|motion-dom|motion-utils)[\\/]/,
          name: 'framer-motion',
          chunks: 'async',
          priority: 25,
          reuseExistingChunk: true,
        },
        icons: {
          test: /[\\/]node_modules[\\/](react-icons|lucide-react)[\\/]/,
          name: 'icons',
          chunks: 'async',
          priority: 20,
          reuseExistingChunk: true,
        },
      };
    }
    return config;
  },
  onDemandEntries: {
    maxInactiveAge: 60 * 1000,
    pagesBufferLength: 5,
  },
  htmlLimitedBots: /.*/,
  async headers() {
    const staticCacheControl = process.env.NODE_ENV === "production"
      ? "public, max-age=31536000, immutable"
      : "no-store";

    // Search indexing is OFF until ALLOW_INDEXING=true is set in .env (then rebuild).
    const noIndex = process.env.ALLOW_INDEXING !== "true"
      ? [{ source: "/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" }] }]
      : [];

    return [
      ...noIndex,
      {
        source: "/_next/static/(.*)",
        headers: [
          { key: "Cache-Control", value: staticCacheControl },
        ],
      },
      {
        source: "/_next/image(.*)",
        headers: [
          { key: "Cache-Control", value: staticCacheControl },
        ],
      },
      {
        source: "/:path*.(svg|png|jpg|jpeg|webp|avif|ico|woff|woff2|ttf|otf)",
        headers: [
          { key: "Cache-Control", value: "public, max-age=31536000, immutable" },
        ],
      },
      {
        source: "/",
        headers: [
          {
            key: "Cache-Control",
            value: process.env.NODE_ENV === "production"
              ? "public, max-age=0, s-maxage=86400, stale-while-revalidate=604800"
              : "no-store",
          },
        ],
      },
      {
        source: "/(products|category|brand|product|stores)/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: process.env.NODE_ENV === "production"
              ? "public, max-age=0, s-maxage=86400, stale-while-revalidate=604800"
              : "no-store",
          },
        ],
      },
      {
        source: "/(products|category|brand|stores)",
        headers: [
          {
            key: "Cache-Control",
            value: process.env.NODE_ENV === "production"
              ? "public, max-age=0, s-maxage=86400, stale-while-revalidate=604800"
              : "no-store",
          },
        ],
      },
      {
        source: "/blog/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: process.env.NODE_ENV === "production"
              ? "public, max-age=0, s-maxage=300, stale-while-revalidate=600"
              : "no-store",
          },
        ],
      },
      {
        source: "/blog",
        headers: [
          {
            key: "Cache-Control",
            value: process.env.NODE_ENV === "production"
              ? "public, max-age=0, s-maxage=300, stale-while-revalidate=600"
              : "no-store",
          },
        ],
      },
      {
        source: "/(about|faq|terms-of-use|privacy-policy|return-policy|shipping-policy|seller-benefits|seller-guide|bulk-order|contact)",
        headers: [
          {
            key: "Cache-Control",
            value: process.env.NODE_ENV === "production"
              ? "public, max-age=0, s-maxage=86400, stale-while-revalidate=604800"
              : "no-store",
          },
        ],
      },
      {
        source: "/(.*)",
        headers: [
          {
            key: "Strict-Transport-Security",
            value: "max-age=63072000; includeSubDomains; preload",
          },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Cross-Origin-Opener-Policy",
            value: "same-origin",
          },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=(self), payment=*",
          },
        ],
      },
    ];
  },
  async redirects() {
    return [
      {
        source: "/:path*",
        has: [{ type: "host", value: "optimaconnect.in" }],
        destination: "https://www.optimaconnect.in/:path*",
        permanent: true,
      },
      { source: "/product", destination: "/products", permanent: true },
      { source: "/product/category", destination: "/category", permanent: true },
      { source: "/product/category/:categorySlug", destination: "/category/:categorySlug", permanent: true },
      { source: "/offers", destination: "/products", permanent: true },
      // Old category slug that still gets search impressions but no longer exists (it served a soft 404).
      { source: "/category/connector", destination: "/category/connectors", permanent: true },
      // Consolidate plural air-blowers to singular air-blower (single-hop 301)
      { source: "/category/air-blowers", destination: "/category/air-blower", statusCode: 301 },
      { source: "/industrial-tools-supplier-delhi-ncr", destination: "/industrial-tools-supplier-delhi-ncr-ghaziabad", permanent: true },
      { source: "/product/insulated-inline/:path*", destination: "/product/insulated-inline-butt-terminals", permanent: true },
      { source: "/product/insulated-spade/:path*", destination: "/product/insulated-spade-fork-terminals", permanent: true },
      { source: "/product/d1-wire-connector-1-pin-copper-male/:path*", destination: "/product/d1-wire-connector-1-pin-copper-male-female-quick-splice-pluggable", permanent: true },
      { source: "/admin", destination: "/dashboard/admin", permanent: true },
      { source: "/admin/:path*", destination: "/dashboard/admin/:path*", permanent: true },
      { source: "/seller", destination: "/dashboard/seller", permanent: true },
      { source: "/seller/:path*", destination: "/dashboard/seller/:path*", permanent: true },
      { source: "/dashboard/seller/add-product", destination: "/dashboard/seller/addproduct", permanent: true },
      { source: "/dashboard/admin/settings", destination: "/dashboard/admin", permanent: false },
    ];
  },
};
module.exports = withBundleAnalyzer(nextConfig);
