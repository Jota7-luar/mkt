import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#f2f7f5",
          100: "#dbe9e2",
          200: "#bdd4c8",
          300: "#95b8a8",
          400: "#6a9b86",
          500: "#4e806b",
          600: "#3b6656",
          700: "#315246",
          800: "#2b433a",
          900: "#263a33",
        },
        ink: {
          50: "#f7f8fb",
          100: "#edeff5",
          200: "#d7dce7",
          300: "#b4bdcf",
          400: "#8a98b2",
          500: "#687791",
          600: "#536178",
          700: "#444f61",
          800: "#3b4351",
          900: "#252b36",
        },
        sand: "#f4efe6",
      },
      boxShadow: {
        soft: "0 20px 60px rgba(20, 29, 45, 0.08)",
      },
      backgroundImage: {
        "grid-fade":
          "linear-gradient(rgba(37, 43, 54, 0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(37, 43, 54, 0.04) 1px, transparent 1px)",
      },
    },
  },
  plugins: [],
};

export default config;
