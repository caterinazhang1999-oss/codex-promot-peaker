import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}"
  ],
  theme: {
    extend: {
      colors: {
        ink: "#131313",
        ivory: "#f5f0e8",
        clay: "#d77a61",
        moss: "#57624d",
        slate: "#69727d",
        line: "#d8d0c3"
      },
      boxShadow: {
        soft: "0 18px 60px rgba(20, 18, 14, 0.08)"
      },
      borderRadius: {
        xl2: "1.5rem"
      }
    }
  },
  plugins: []
};

export default config;

