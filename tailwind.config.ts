module.exports = {
  content: [
    "./src/app/layout.tsx",
    "./src/app/error.tsx",
    "./src/app/loading.tsx",
    "./src/app/not-found.tsx",
    "./src/app/components/NotFoundContent.tsx",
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
