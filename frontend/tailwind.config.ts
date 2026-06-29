import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        signal: {
          blue: "#2c6bed",
          "blue-dark": "#1851b7",
          "blue-light": "#61a1fb",
          green: "#3b7845",
          gray: {
            50: "#f6f6f6",
            100: "#ededed",
            200: "#e2e2e2",
            300: "#d4d4d4",
            400: "#a0a0a0",
            500: "#848484",
            700: "#4a4a4a",
            800: "#3b3b3b",
            900: "#1b1b1d",
          },
        },
      },
    },
  },
  plugins: [],
};
export default config;
