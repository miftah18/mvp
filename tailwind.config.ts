import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      fontFamily: { mono: ["'DM Mono'", "monospace"] },
      colors: {
        bg: "#0f0f11",
        surface: "#17171a",
        border: "#2a2a2e",
        muted: "#1e1e22",
        text: "#e8e4dc",
        dim: "#9494a0",
        accent: "#f59e0b",
        success: "#22c55e",
        danger: "#f87171",
        info: "#3b82f6",
      },
    },
  },
  plugins: [],
};

export default config;
