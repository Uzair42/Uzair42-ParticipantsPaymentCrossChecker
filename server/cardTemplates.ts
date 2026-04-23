import type { CardCustomization } from "./mongodb";

export const CARD_TEMPLATES: Record<string, CardCustomization> = {
  emerald: {
    template: "emerald",
    colors: {
      backgroundGradient: {
        color1: "#1a1a1a",
        color2: "#0f0f0f",
        color3: "#1a1a1a",
        direction: 135,
      },
      overlayGradient: {
        color1: "#12372a",
        color2: "#1e5b44",
        color3: "#d97706",
        opacity: 0.2,
        direction: 135,
      },
      borderMain: "#fbbf24",
      borderDecorative: "#fbbf24",
      borderDivider: "rgba(217, 119, 6, 0.2)",
      textPrimary: "#ffffff",
      textSecondary: "#d1d5db",
      textAccent: "#fbbf24",
      textMuted: "#9ca3af",
      qrCode: {
        foreground: "#179406",
        background: "#ffffff",
        container: "#ffffff",
        border: "rgba(217, 119, 6, 0.5)",
      },
    },
    layout: {
      showCornerDecorations: true,
      showAccentLines: true,
      cornerSize: "md",
      borderWidth: 2,
      borderRadius: "lg",
    },
  },

  "royal-blue": {
    template: "royal-blue",
    colors: {
      backgroundGradient: {
        color1: "#0f172a",
        color2: "#1e293b",
        color3: "#0f172a",
        direction: 135,
      },
      overlayGradient: {
        color1: "#1e40af",
        color2: "#2563eb",
        color3: "#7c3aed",
        opacity: 0.25,
        direction: 135,
      },
      borderMain: "#60a5fa",
      borderDecorative: "#60a5fa",
      borderDivider: "rgba(96, 165, 250, 0.2)",
      textPrimary: "#ffffff",
      textSecondary: "#e2e8f0",
      textAccent: "#60a5fa",
      textMuted: "#cbd5e1",
      qrCode: {
        foreground: "#1e40af",
        background: "#ffffff",
        container: "#ffffff",
        border: "rgba(96, 165, 250, 0.5)",
      },
    },
    layout: {
      showCornerDecorations: true,
      showAccentLines: true,
      cornerSize: "md",
      borderWidth: 2,
      borderRadius: "lg",
    },
  },

  crimson: {
    template: "crimson",
    colors: {
      backgroundGradient: {
        color1: "#1f1017",
        color2: "#2f1014",
        color3: "#1f1017",
        direction: 135,
      },
      overlayGradient: {
        color1: "#7c2d12",
        color2: "#dc2626",
        color3: "#f97316",
        opacity: 0.2,
        direction: 135,
      },
      borderMain: "#f87171",
      borderDecorative: "#f87171",
      borderDivider: "rgba(248, 113, 113, 0.2)",
      textPrimary: "#ffffff",
      textSecondary: "#fee2e2",
      textAccent: "#f87171",
      textMuted: "#fecaca",
      qrCode: {
        foreground: "#991b1b",
        background: "#ffffff",
        container: "#ffffff",
        border: "rgba(248, 113, 113, 0.5)",
      },
    },
    layout: {
      showCornerDecorations: true,
      showAccentLines: true,
      cornerSize: "md",
      borderWidth: 2,
      borderRadius: "lg",
    },
  },

  monochrome: {
    template: "monochrome",
    colors: {
      backgroundGradient: {
        color1: "#0a0a0a",
        color2: "#1f1f1f",
        color3: "#0a0a0a",
        direction: 135,
      },
      overlayGradient: {
        color1: "#404040",
        color2: "#525252",
        color3: "#737373",
        opacity: 0.15,
        direction: 135,
      },
      borderMain: "#d4d4d8",
      borderDecorative: "#d4d4d8",
      borderDivider: "rgba(212, 212, 212, 0.2)",
      textPrimary: "#ffffff",
      textSecondary: "#f4f4f5",
      textAccent: "#d4d4d8",
      textMuted: "#a1a1a1",
      qrCode: {
        foreground: "#1f1f1f",
        background: "#ffffff",
        container: "#ffffff",
        border: "rgba(212, 212, 212, 0.5)",
      },
    },
    layout: {
      showCornerDecorations: false,
      showAccentLines: false,
      cornerSize: "sm",
      borderWidth: 1,
      borderRadius: "md",
    },
  },

  purple: {
    template: "purple",
    colors: {
      backgroundGradient: {
        color1: "#1e1b4b",
        color2: "#312e81",
        color3: "#1e1b4b",
        direction: 135,
      },
      overlayGradient: {
        color1: "#6d28d9",
        color2: "#a855f7",
        color3: "#ec4899",
        opacity: 0.2,
        direction: 135,
      },
      borderMain: "#d8b4fe",
      borderDecorative: "#d8b4fe",
      borderDivider: "rgba(216, 180, 254, 0.2)",
      textPrimary: "#ffffff",
      textSecondary: "#f3e8ff",
      textAccent: "#d8b4fe",
      textMuted: "#e9d5ff",
      qrCode: {
        foreground: "#6d28d9",
        background: "#ffffff",
        container: "#ffffff",
        border: "rgba(216, 180, 254, 0.5)",
      },
    },
    layout: {
      showCornerDecorations: true,
      showAccentLines: true,
      cornerSize: "lg",
      borderWidth: 2,
      borderRadius: "xl",
    },
  },
};

export function getTemplate(templateName?: string): CardCustomization {
  if (!templateName || !CARD_TEMPLATES[templateName]) {
    return CARD_TEMPLATES.emerald;
  }
  return CARD_TEMPLATES[templateName];
}

export function getTemplateList(): Array<{ name: string; template: CardCustomization }> {
  return Object.entries(CARD_TEMPLATES).map(([name, template]) => ({
    name,
    template,
  }));
}

export function mergeCustomization(
  template: CardCustomization,
  overrides?: Partial<CardCustomization>
): CardCustomization {
  if (!overrides) return template;

  return {
    ...template,
    colors: { ...template.colors, ...(overrides.colors || {}) },
    layout: { ...template.layout, ...(overrides.layout || {}) },
    images: { ...template.images, ...(overrides.images || {}) },
    participantThemeOptions: overrides.participantThemeOptions || template.participantThemeOptions,
    allowParticipantChoice: overrides.allowParticipantChoice ?? template.allowParticipantChoice,
  };
}
