// Carved out 2026-09-13 from tailwind.storefront.config.ts. The single small "/dashboard" route
// under (userDashboardLayout) (sidebar.tsx + userProfile.tsx) was previously scanned as part of
// the SAME content glob that generates the main storefront stylesheet (globals.css), even though
// every one of the 20 customer-facing storefront routes (home/products/categories/brands/stores/
// blog) never uses those classes. That meant every storefront page paid to download CSS for a
// route it never renders. This file scopes a Tailwind build to just that one small route's own
// files; Header/BannerProvider (imported by its layout.tsx) stay covered by the still-loaded main
// storefront stylesheet since they're also used throughout (commonLayout) — no need to duplicate
// them here.
module.exports = {
  content: [
    "./src/app/(userDashboardLayout)/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    container: {
      screens: {},
    },
    extend: {
      colors: {
        navy: { 50: '#EEF5FA', 100: '#D6E6F2', 200: '#ADCDE5', 300: '#7AAED3', 400: '#4689BC', 500: '#1F6BA3', 600: '#0F5285', 700: '#0A3D62', 800: '#08314F', 900: '#072F4D', 950: '#041A2B' },
        brand: { 50: '#FFF4ED', 100: '#FFE6D5', 200: '#FECCAA', 300: '#FDAC74', 400: '#FB8A45', 500: '#F85606', 600: '#F85606', 700: '#C24500', 800: '#9A3412', 900: '#7C2D12', 950: '#431407' },
        'navy-blue': '#0A3D62',
        'steel-gray': '#4B4B4B',
        'accent-orange': '#F39C12',
        'accent-orange-dark': '#B43403',
        primary: '#0A3D62',
        secondary: '#4B4B4B',
        accent: '#F39C12',
      },
    },
  },
  darkMode: "class",
};
