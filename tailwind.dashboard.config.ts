import { heroui } from "@heroui/react";

module.exports = {
  content: [
    "./src/app/dashboard/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/(commonLayout)/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/layout.tsx",
    "./src/app/error.tsx",
    "./src/app/loading.tsx",
    "./src/app/not-found.tsx",
    "./src/app/shared-reports/**/*.{js,ts,jsx,tsx,mdx}",
    "./node_modules/@heroui/theme/dist/**/*.{js,ts,jsx,tsx}",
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
        'accent-orange-dark': '#C2410C',
        primary: '#0A3D62',
        secondary: '#4B4B4B',
        accent: '#F39C12',
      },
    },
  },
  darkMode: "class",
  plugins: [heroui()],
};
