import type { Config } from "tailwindcss";

export default {
  darkMode: ["class"],
  content: ["./pages/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./app/**/*.{ts,tsx}", "./src/**/*.{ts,tsx}"],
  prefix: "",
  theme: {
    container: {
      center: true,
      padding: "1rem",
      screens: {
        "2xl": "1400px",
      },
    },
    extend: {
      fontFamily: {
        sans: ['"Roboto"', 'system-ui', '-apple-system', 'sans-serif'],
      },
      colors: {
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
          dark: "hsl(var(--primary-dark))",
          light: "hsl(var(--primary-light))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        "accent-gold": {
          DEFAULT: "hsl(var(--accent-gold))",
          foreground: "hsl(var(--accent-gold-foreground))",
          light: "hsl(var(--accent-gold-light))",
        },
        success: "hsl(var(--success))",
        "star-rating": "hsl(var(--star-rating))",
        "nav-inactive": "hsl(var(--nav-inactive))",
        "nav-active": "hsl(var(--nav-active))",
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        wa: {
          "teal-dark": "hsl(var(--wa-teal-dark))",
          "teal-medium": "hsl(var(--wa-teal-medium))",
          "green-main": "hsl(var(--wa-green-main))",
          "green-light": "hsl(var(--wa-green-light))",
          "bg-chat": "hsl(var(--wa-bg-chat))",
          "flash-red": "hsl(var(--wa-flash-red))",
        },
        sidebar: {
          DEFAULT: "hsl(var(--sidebar-background))",
          foreground: "hsl(var(--sidebar-foreground))",
          primary: "hsl(var(--sidebar-primary))",
          "primary-foreground": "hsl(var(--sidebar-primary-foreground))",
          accent: "hsl(var(--sidebar-accent))",
          "accent-foreground": "hsl(var(--sidebar-accent-foreground))",
          border: "hsl(var(--sidebar-border))",
          ring: "hsl(var(--sidebar-ring))",
        },
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
        "2xl": "1rem",
        "3xl": "1.5rem",
      },
      boxShadow: {
        'card': 'var(--shadow-sm)',
        'elevated': 'var(--shadow-md)',
      },
      /**
       * Semantic z-index scale — single source of truth for stacking.
       * Use these tokens (e.g. `z-header`, `z-overlay`) instead of arbitrary `z-[100]`.
       *
       *   base       1   – default in-flow stacking
       *   dropdown   1000 – inline header dropdowns / account menu
       *   sticky     1100 – sticky elements within a page
       *   header     1200 – fixed app headers (mobile + desktop)
       *   overlay    1300 – modal / sheet backdrops (above headers)
       *   drawer     1400 – sheets / sidebars
       *   modal      1500 – dialogs / alert dialogs
       *   popover    1600 – popovers / select / dropdown menus on top of modals
       *   toast      1700 – toasts / sonner (top-most)
       */
      zIndex: {
        base: "1",
        dropdown: "1000",
        sticky: "1100",
        header: "1200",
        overlay: "1300",
        drawer: "1400",
        modal: "1500",
        popover: "1600",
        toast: "1700",
      },
      keyframes: {
        "accordion-down": {
          from: { height: "0" },
          to: { height: "var(--radix-accordion-content-height)" },
        },
        "accordion-up": {
          from: { height: "var(--radix-accordion-content-height)" },
          to: { height: "0" },
        },
        "bounce-icon": {
          "0%": { transform: "scale(1)" },
          "40%": { transform: "scale(0.85)" },
          "70%": { transform: "scale(1.12)" },
          "100%": { transform: "scale(1)" },
        },
        "cart-bump": {
          "0%": { transform: "scale(1)" },
          "30%": { transform: "scale(1.45)" },
          "60%": { transform: "scale(0.9)" },
          "100%": { transform: "scale(1)" },
        },
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
        "cart-bump": "cart-bump 0.45s cubic-bezier(0.34, 1.56, 0.64, 1)",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
} satisfies Config;
