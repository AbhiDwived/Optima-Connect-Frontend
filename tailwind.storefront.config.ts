module.exports = {
  content: [
    "./src/app/(commonLayout)/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/layout.tsx",
    "./src/app/error.tsx",
    "./src/app/loading.tsx",
    "./src/app/not-found.tsx",
    "./src/app/search/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/unauthorized/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/track/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/track-order/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    container: {
      screens: {},
    },
    extend: {
      colors: {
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
  plugins: [],
};
