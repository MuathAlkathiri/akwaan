import type { Config } from "tailwindcss"

const config = {
  darkMode: ["class"],
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/features/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
    // The semantic layer lives here, and it is the *only* place team utility
    // classes are written. Leaving it out meant every team colour resolved to
    // nothing: the classes were emitted into the markup and never into the CSS.
    "./src/lib/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    container: {
      center: true,
      padding: "2rem",
      screens: {
        "2xl": "1400px",
      },
    },
    extend: {
      fontFamily: {
        sans: ["var(--font-body)", "ui-sans-serif", "system-ui", "sans-serif"],
        body: ["var(--font-body)", "ui-sans-serif", "system-ui", "sans-serif"],
        display: ["var(--font-display)", "var(--font-body)", "ui-sans-serif", "system-ui", "sans-serif"],
      },
      colors: {
        brand: {
          navy: "hsl(var(--brand-navy))",
          purple: "hsl(var(--brand-purple))",
          cyan: "hsl(var(--brand-cyan))",
          gold: "hsl(var(--brand-gold))",
          // The new identity's neutrals. Named once here so no component
          // carries a hex of its own.
          paper: "#FEFDFB",
          lavender: "#F6F3FC",
          wash: "#EFECF8",
          mist: "#E3DFF0",
          dash: "#B9B2D9",
          plum: "#4B4380",
          slate: "#4A5468",
          bronze: "#7A5C14",
          // Right and wrong, worn like the gold: a vivid fill with a navy
          // border and navy text. The tints are row backgrounds only.
          mint: "#5FD6A0",
          "mint-tint": "#DDF7EA",
          coral: "#FF7B6B",
          "coral-tint": "#FFE4DF",
          // Admin only. The admin is a work tool, quieter than the sticker
          // style: a lavender-grey room, a pale gold for "in progress" and
          // review warnings, and the two tones of the navy sidebar.
          canvas: "#F8F7FC",
          "gold-tint": "#FFF4D6",
          "sidebar-line": "#3A3468",
          "sidebar-ink": "#D9D5EC",
        },
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
          subtle: "hsl(var(--destructive-subtle))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        // The two reserved reveal colours. Available as utilities only so the
        // reveal surface can use them; anything persistent belongs to a team
        // colour or to neutral chrome.
        sem: {
          success: "hsl(var(--sem-success))",
          error: "hsl(var(--sem-error))",
          "reveal-foreground": "hsl(var(--sem-reveal-foreground))",
        },
        // Akwaan semantic tokens. Screens name meaning, never a hue: `team-1`
        // is "the first team", whatever colour its host chose, which is what
        // keeps a team the same colour on every surface.
        success: {
          DEFAULT: "hsl(var(--success))",
          foreground: "hsl(var(--success-foreground))",
          subtle: "hsl(var(--success-subtle))",
        },
        warning: {
          DEFAULT: "hsl(var(--warning))",
          foreground: "hsl(var(--warning-foreground))",
          subtle: "hsl(var(--warning-subtle))",
        },
        selected: {
          DEFAULT: "hsl(var(--selected))",
          subtle: "hsl(var(--selected-subtle))",
        },
        completed: {
          DEFAULT: "hsl(var(--completed))",
          subtle: "hsl(var(--completed-subtle))",
        },
        disabled: {
          foreground: "hsl(var(--disabled-foreground))",
        },
        // Slot 1 and slot 2. `base` is the chosen hue, `tint` its 12% fill, `text`
        // and `fill` the variants already resolved for the active theme.
        team: {
          1: {
            DEFAULT: "hsl(var(--team-1-base))",
            base: "hsl(var(--team-1-base))",
            tint: "var(--team-1-tint)",
            text: "hsl(var(--team-1-text))",
            fill: "hsl(var(--team-1-fill))",
            "fill-foreground": "hsl(var(--team-1-fill-foreground))",
          },
          2: {
            DEFAULT: "hsl(var(--team-2-base))",
            base: "hsl(var(--team-2-base))",
            tint: "var(--team-2-tint)",
            text: "hsl(var(--team-2-text))",
            fill: "hsl(var(--team-2-fill))",
            "fill-foreground": "hsl(var(--team-2-fill-foreground))",
          },
        },
      },
      transitionTimingFunction: {
        akwaan: "var(--motion-ease)",
      },
      transitionDuration: {
        fast: "var(--motion-fast)",
        base: "var(--motion-base)",
        slow: "var(--motion-slow)",
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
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
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
      },
    },
  },
  plugins: [require("tailwindcss/plugin")],
} satisfies Config

export default config
