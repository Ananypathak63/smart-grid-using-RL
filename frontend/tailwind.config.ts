import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        background: "var(--background)",
        foreground: "var(--foreground)",
        // Custom neon palettes for premium energy styling
        energy: {
          solar: "#f59e0b",     // Radiant amber-yellow
          battery: "#10b981",   // Fresh emerald green
          grid: "#3b82f6",      // Sleek tech blue
          load: "#ef4444",      // High contrast red-orange
          accent: "#8b5cf6"     // Indigo/purple for AI/RL Controller
        }
      },
      backgroundImage: {
        "gradient-radial": "radial-gradient(var(--tw-gradient-stops))",
        "gradient-conic": "conic-gradient(from 180deg at 50% 50%, var(--tw-gradient-stops))",
        "glass-panel": "linear-gradient(135deg, rgba(255, 255, 255, 0.03) 0%, rgba(255, 255, 255, 0.01) 100%)",
        "glass-border": "linear-gradient(135deg, rgba(255, 255, 255, 0.08) 0%, rgba(255, 255, 255, 0.02) 100%)",
      },
      animation: {
        "pulse-slow": "pulse 6s cubic-bezier(0.4, 0, 0.6, 1) infinite",
        "float": "float 4s ease-in-out infinite",
        "glow-solar": "glowSolar 2s infinite ease-in-out",
        "glow-battery": "glowBattery 2s infinite ease-in-out",
        "glow-grid": "glowGrid 2s infinite ease-in-out",
        "dash": "dash 30s linear infinite"
      },
      keyframes: {
        float: {
          "0%, 100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-6px)" }
        },
        glowSolar: {
          "0%, 100%": { boxShadow: "0 0 12px rgba(245, 158, 11, 0.2)" },
          "50%": { boxShadow: "0 0 24px rgba(245, 158, 11, 0.5)" }
        },
        glowBattery: {
          "0%, 100%": { boxShadow: "0 0 12px rgba(16, 185, 129, 0.2)" },
          "50%": { boxShadow: "0 0 24px rgba(16, 185, 129, 0.5)" }
        },
        glowGrid: {
          "0%, 100%": { boxShadow: "0 0 12px rgba(59, 130, 246, 0.2)" },
          "50%": { boxShadow: "0 0 24px rgba(59, 130, 246, 0.5)" }
        },
        dash: {
          to: {
            strokeDashoffset: "-1000"
          }
        }
      }
    },
  },
  plugins: [],
};

export default config;
