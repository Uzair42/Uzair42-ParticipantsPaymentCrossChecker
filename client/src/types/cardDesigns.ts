export type CardLayout = "modern-gradient" | "elegant-split" | "minimal-center" | "luxury-frame" | "contemporary" | "dual-panel" | "tri-section";
export type BorderStyle = "none" | "thin-line" | "thick-frame" | "double-line" | "ornamental";
export type ExportFormat = "pdf" | "png" | "jpeg";

export interface GradientStop {
  color: string;
  position: number; // 0-100
}

export interface CardColorScheme {
  name: string;
  label: string;
  primaryGradient: GradientStop[];
  secondaryGradient?: GradientStop[];
  accentColor: string;
  textPrimary: string;
  textSecondary: string;
}

export interface CardBorderStyle {
  name: string;
  label: string;
  width: number;
  pattern: "solid" | "dashed" | "dotted" | "double";
  color: string;
  radius: number;
}

export interface CardLayoutDesign {
  name: string;
  label: string;
  description: string;
  icon: string;
}

export interface CardDesignPreferences {
  layout: CardLayout;
  colorScheme: string;
  borderStyle: BorderStyle;
  exportFormat: ExportFormat;
  instructionText?: string;
  contactInfo?: string;
  borderColorOverride?: string;
}

export const COLOR_SCHEMES: Record<string, CardColorScheme> = {
  midnight_cyan: {
    name: "midnight_cyan",
    label: "Midnight Cyan",
    primaryGradient: [
      { color: "#0a0e27", position: 0 },
      { color: "#131847", position: 45 },
      { color: "#1e1b4b", position: 100 }
    ],
    secondaryGradient: [
      { color: "#0891b2", position: 0 },
      { color: "#22d3ee", position: 50 },
      { color: "#06b6d4", position: 100 }
    ],
    accentColor: "#22d3ee",
    textPrimary: "#ffffff",
    textSecondary: "#a5f3fc"
  },
  emerald: {
    name: "emerald",
    label: "Emerald Luxe",
    primaryGradient: [
      { color: "#0f3b2e", position: 0 },
      { color: "#1e5b44", position: 50 },
      { color: "#12a84a", position: 100 }
    ],
    secondaryGradient: [
      { color: "#fbbf24", position: 0 },
      { color: "#d97706", position: 100 }
    ],
    accentColor: "#fbbf24",
    textPrimary: "#ffffff",
    textSecondary: "#e5e7eb"
  },
  sapphire: {
    name: "sapphire",
    label: "Sapphire Deep",
    primaryGradient: [
      { color: "#0c2d60", position: 0 },
      { color: "#1e40af", position: 50 },
      { color: "#3b82f6", position: 100 }
    ],
    secondaryGradient: [
      { color: "#60a5fa", position: 0 },
      { color: "#93c5fd", position: 100 }
    ],
    accentColor: "#60a5fa",
    textPrimary: "#ffffff",
    textSecondary: "#dbeafe"
  },
  crimson: {
    name: "crimson",
    label: "Crimson Royal",
    primaryGradient: [
      { color: "#5f1017", position: 0 },
      { color: "#991b1b", position: 50 },
      { color: "#dc2626", position: 100 }
    ],
    secondaryGradient: [
      { color: "#f97316", position: 0 },
      { color: "#fb923c", position: 100 }
    ],
    accentColor: "#f87171",
    textPrimary: "#ffffff",
    textSecondary: "#fee2e2"
  },
  purple: {
    name: "purple",
    label: "Purple Majesty",
    primaryGradient: [
      { color: "#2e1065", position: 0 },
      { color: "#6d28d9", position: 50 },
      { color: "#a855f7", position: 100 }
    ],
    secondaryGradient: [
      { color: "#d8b4fe", position: 0 },
      { color: "#f9a8d4", position: 100 }
    ],
    accentColor: "#d8b4fe",
    textPrimary: "#ffffff",
    textSecondary: "#f3e8ff"
  },
  charcoal: {
    name: "charcoal",
    label: "Charcoal Noir",
    primaryGradient: [
      { color: "#0a0a0a", position: 0 },
      { color: "#1f1f1f", position: 50 },
      { color: "#2d2d2d", position: 100 }
    ],
    secondaryGradient: [
      { color: "#71717a", position: 0 },
      { color: "#a1a1a1", position: 100 }
    ],
    accentColor: "#d4d4d8",
    textPrimary: "#ffffff",
    textSecondary: "#f4f4f5"
  },
  sunset: {
    name: "sunset",
    label: "Sunset Glow",
    primaryGradient: [
      { color: "#7c2d12", position: 0 },
      { color: "#ea580c", position: 50 },
      { color: "#fb923c", position: 100 }
    ],
    secondaryGradient: [
      { color: "#fdba74", position: 0 },
      { color: "#fcd34d", position: 100 }
    ],
    accentColor: "#fbbf24",
    textPrimary: "#ffffff",
    textSecondary: "#fef3c7"
  },
  neon_cyberpunk: {
    name: "neon_cyberpunk",
    label: "Neon Cyberpunk",
    primaryGradient: [
      { color: "#0f0c29", position: 0 },
      { color: "#302b63", position: 50 },
      { color: "#24243e", position: 100 }
    ],
    secondaryGradient: [
      { color: "#ff0099", position: 0 },
      { color: "#493240", position: 100 }
    ],
    accentColor: "#00f2fe",
    textPrimary: "#ffffff",
    textSecondary: "#ff0099"
  },
  gold_luxe: {
    name: "gold_luxe",
    label: "Gold Luxe",
    primaryGradient: [
      { color: "#232526", position: 0 },
      { color: "#414345", position: 100 }
    ],
    secondaryGradient: [
      { color: "#bf953f", position: 0 },
      { color: "#fcf6ba", position: 50 },
      { color: "#b38728", position: 100 }
    ],
    accentColor: "#fcf6ba",
    textPrimary: "#ffffff",
    textSecondary: "#bf953f"
  },
  ocean_breeze: {
    name: "ocean_breeze",
    label: "Ocean Breeze",
    primaryGradient: [
      { color: "#00416a", position: 0 },
      { color: "#e4e5e6", position: 100 }
    ],
    secondaryGradient: [
      { color: "#00c9ff", position: 0 },
      { color: "#92fe9d", position: 100 }
    ],
    accentColor: "#00c9ff",
    textPrimary: "#ffffff",
    textSecondary: "#00416a"
  },
  rose_gold: {
    name: "rose_gold",
    label: "Rose Gold",
    primaryGradient: [
      { color: "#b06ab3", position: 0 },
      { color: "#4568dc", position: 100 }
    ],
    secondaryGradient: [
      { color: "#ff7e5f", position: 0 },
      { color: "#feb47b", position: 100 }
    ],
    accentColor: "#ff7e5f",
    textPrimary: "#ffffff",
    textSecondary: "#feb47b"
  },
  hot_pink: {
    name: "hot_pink",
    label: "Hot Pink",
    primaryGradient: [
      { color: "#1a0a14", position: 0 },
      { color: "#4a0e2e", position: 40 },
      { color: "#8b1a5a", position: 100 }
    ],
    secondaryGradient: [
      { color: "#ff69b4", position: 0 },
      { color: "#ff1493", position: 100 }
    ],
    accentColor: "#ff69b4",
    textPrimary: "#ffffff",
    textSecondary: "#ffc0e0"
  },
  blush_pink: {
    name: "blush_pink",
    label: "Blush Pink",
    primaryGradient: [
      { color: "#2d1524", position: 0 },
      { color: "#5c2d4a", position: 45 },
      { color: "#9e5b7a", position: 100 }
    ],
    secondaryGradient: [
      { color: "#f9a8d4", position: 0 },
      { color: "#fbcfe8", position: 100 }
    ],
    accentColor: "#f9a8d4",
    textPrimary: "#ffffff",
    textSecondary: "#fce7f3"
  },
  magenta_glow: {
    name: "magenta_glow",
    label: "Magenta Glow",
    primaryGradient: [
      { color: "#0f0018", position: 0 },
      { color: "#3b0764", position: 40 },
      { color: "#86198f", position: 100 }
    ],
    secondaryGradient: [
      { color: "#e879f9", position: 0 },
      { color: "#d946ef", position: 50 },
      { color: "#a855f7", position: 100 }
    ],
    accentColor: "#e879f9",
    textPrimary: "#ffffff",
    textSecondary: "#f5d0fe"
  },
  pink_pearl: {
    name: "pink_pearl",
    label: "Pink Pearl",
    primaryGradient: [
      { color: "#1f0a1e", position: 0 },
      { color: "#6b2158", position: 50 },
      { color: "#be185d", position: 100 }
    ],
    secondaryGradient: [
      { color: "#fda4af", position: 0 },
      { color: "#fb7185", position: 50 },
      { color: "#fecdd3", position: 100 }
    ],
    accentColor: "#fb7185",
    textPrimary: "#ffffff",
    textSecondary: "#ffe4e6"
  }
};

// ── Color scheme categories for Girls / Boys / Unisex sections ──
export type SchemeCategory = "girls" | "boys" | "unisex";

export interface SchemeCategoryGroup {
  label: string;
  emoji: string;
  description: string;
  schemes: string[];
}

export const SCHEME_CATEGORIES: Record<SchemeCategory, SchemeCategoryGroup> = {
  girls: {
    label: "Girls Collection",
    emoji: "💖",
    description: "Pink, rose, and floral tones",
    schemes: ["hot_pink", "blush_pink", "magenta_glow", "pink_pearl", "rose_gold"]
  },
  boys: {
    label: "Boys Collection",
    emoji: "🔷",
    description: "Deep blues, emerald, and dark tones",
    schemes: ["midnight_cyan", "sapphire", "emerald", "charcoal", "neon_cyberpunk"]
  },
  unisex: {
    label: "Classic & Premium",
    emoji: "✨",
    description: "Gold, sunset, and universal elegance",
    schemes: ["purple", "crimson", "gold_luxe", "sunset", "ocean_breeze"]
  }
};

export const BORDER_STYLES: Record<string, CardBorderStyle> = {
  none: {
    name: "none",
    label: "No Border",
    width: 0,
    pattern: "solid",
    color: "transparent",
    radius: 20
  },
  thin: {
    name: "thin",
    label: "Thin Line",
    width: 1,
    pattern: "solid",
    color: "rgba(255, 255, 255, 0.2)",
    radius: 20
  },
  thick: {
    name: "thick",
    label: "Thick Frame",
    width: 4,
    pattern: "solid",
    color: "rgba(255, 255, 255, 0.3)",
    radius: 20
  },
  double: {
    name: "double",
    label: "Double Line",
    width: 3,
    pattern: "double",
    color: "rgba(255, 255, 255, 0.2)",
    radius: 20
  },
  ornamental: {
    name: "ornamental",
    label: "Ornamental",
    width: 2,
    pattern: "solid",
    color: "rgba(255, 255, 255, 0.4)",
    radius: 24
  }
};

export const LAYOUT_OPTIONS: Record<CardLayout, CardLayoutDesign> = {
  contemporary: {
    name: "contemporary",
    label: "Contemporary",
    description: "Bold modern style with QR on left and details on right",
    icon: "🔷"
  },
  "modern-gradient": {
    name: "modern-gradient",
    label: "Modern Gradient",
    description: "Contemporary design with flowing gradients",
    icon: "✨"
  },
  "elegant-split": {
    name: "elegant-split",
    label: "Elegant Split",
    description: "Classic left-right layout with visual balance",
    icon: "⚖️"
  },
  "minimal-center": {
    name: "minimal-center",
    label: "Minimal Center",
    description: "Clean centered design with minimal elements",
    icon: "🎯"
  },
  "luxury-frame": {
    name: "luxury-frame",
    label: "Luxury Frame",
    description: "Ornate frame design with premium feel",
    icon: "👑"
  },
  "dual-panel": {
    name: "dual-panel",
    label: "Dual Panel",
    description: "Two balanced sections with elegant divider",
    icon: "📐"
  },
  "tri-section": {
    name: "tri-section",
    label: "Tri-Section",
    description: "Three vertical columns for a magazine feel",
    icon: "📊"
  }
};
