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
      // Viewport heights that survive the host zoom (`components/layout/host-scale.ts`).
      // A zoomed page multiplies `100vh` by its zoom, so a host screen drawn at
      // 1.5× made every `min-h-screen` one and a half screens tall. Divided back
      // out here; `--host-zoom` is unset off host screens, where nothing changes.
      height: {
        screen: "calc(100vh / var(--host-zoom, 1))",
        dvh: "calc(100dvh / var(--host-zoom, 1))",
      },
      minHeight: {
        screen: "calc(100vh / var(--host-zoom, 1))",
        dvh: "calc(100dvh / var(--host-zoom, 1))",
      },
      maxHeight: {
        screen: "calc(100vh / var(--host-zoom, 1))",
        dvh: "calc(100dvh / var(--host-zoom, 1))",
      },
      fontFamily: {
        sans: ["var(--font-body)", "ui-sans-serif", "system-ui", "sans-serif"],
        body: ["var(--font-body)", "ui-sans-serif", "system-ui", "sans-serif"],
        display: ["var(--font-display)", "var(--font-body)", "ui-sans-serif", "system-ui", "sans-serif"],
        // The challenge lobby's Lalezar at its own size (no `size-adjust`): the
        // lobby was drawn against Lalezar itself. Same file as `display`.
        lalezar: ["var(--font-lalezar)", "var(--font-display)", "ui-sans-serif", "system-ui", "sans-serif"],
      },
      // The type scale. Like the colours below, sizes are named once here so no
      // component carries a pixel size of its own (`text-[Npx]`). Six steps with
      // wide jumps at the top, so text recedes and the hierarchy reads.
      // The three upper steps are fluid: they reach their desktop size at about
      // 1024px and shrink on phones, so a heading never needs `sm:` overrides.
      // Arabic reads larger than Latin at the same px; judge by the Arabic eye.
      fontSize: {
        display: ["clamp(2rem, 1.4rem + 2.6vw, 3rem)", { lineHeight: "1.15" }], // 32 → 48
        h2: ["clamp(1.5rem, 1.2rem + 1.3vw, 1.875rem)", { lineHeight: "1.3" }], // 24 → 30
        h3: ["clamp(1.1875rem, 1.05rem + 0.6vw, 1.375rem)", { lineHeight: "1.3" }], // 19 → 22
        lead: ["clamp(1.0625rem, 1rem + 0.4vw, 1.1875rem)", { lineHeight: "1.65" }], // 17 → 19
        body: ["1rem", { lineHeight: "1.65" }], // 16
        small: ["0.875rem", { lineHeight: "1.5" }], // 14
        // Admin and dense badges only. Never on public pages or on a challenge
        // screen on a phone, where nothing goes below `small`.
        caption: ["0.75rem", { lineHeight: "1.5" }], // 12
        // Stage figures, not reading text: the countdown, scores and bids on
        // the shared screen (`akwaan-numeral`). Outside the reading scale.
        numeral: ["clamp(2.75rem, 1.98rem + 3.15vw, 4rem)", { lineHeight: "1" }], // 44 → 64
        "numeral-xl": ["clamp(4.5rem, 2.96rem + 6.31vw, 7rem)", { lineHeight: "1" }], // 72 → 112
      },
      // Four line heights, matched to the scale. Use these instead of
      // `leading-[N]`; the steps above already carry their own.
      lineHeight: {
        display: "1.15",
        heading: "1.3",
        ui: "1.5",
        prose: "1.65",
      },
      colors: {
        // The challenge lobby's palette (`--lobby-*` in globals.css).
        lobby: {
          bg: "hsl(var(--lobby-bg))",
          ray: "hsl(var(--lobby-ray))",
          gold: "hsl(var(--lobby-gold))",
          "card-1": "hsl(var(--lobby-card-1))",
          "card-2": "hsl(var(--lobby-card-2))",
          "card-3": "hsl(var(--lobby-card-3))",
          line: "hsl(var(--lobby-line))",
          panel: "hsl(var(--lobby-panel))",
          "shadow-1": "hsl(var(--lobby-shadow-1))",
          "shadow-2": "hsl(var(--lobby-shadow-2))",
        },
        "team-a": "hsl(var(--team-a))",
        "team-b": "hsl(var(--team-b))",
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
        // The challenge lobby's join ticket, glowing while a player is missing.
        "lobby-glow": {
          "0%, 100%": {
            boxShadow:
              "7px 8px 0 hsl(var(--lobby-shadow-1)), 14px 16px 0 hsl(var(--lobby-shadow-2)), 0 0 34px 10px hsl(var(--lobby-gold) / 0.35)",
          },
          "50%": {
            boxShadow:
              "7px 8px 0 hsl(var(--lobby-shadow-1)), 14px 16px 0 hsl(var(--lobby-shadow-2)), 0 0 70px 26px hsl(var(--lobby-gold) / 0.6)",
          },
        },
        // A ring breathing out of what the lobby is waiting on, in that team's colour (`--lobby-pulse`).
        "lobby-pulse": {
          "50%": { boxShadow: "0 0 0 7px hsl(var(--lobby-pulse, var(--team-a)) / 0.22)" },
        },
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
        "lobby-glow": "lobby-glow 2s ease-in-out infinite",
        "lobby-pulse": "lobby-pulse 1.6s ease-in-out infinite",
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
      },
    },
  },
  plugins: [require("tailwindcss/plugin")],
} satisfies Config

export default config
