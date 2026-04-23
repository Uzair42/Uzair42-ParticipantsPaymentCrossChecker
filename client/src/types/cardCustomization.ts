export type TemplateType = "emerald" | "royal-blue" | "crimson" | "monochrome" | "purple";

export interface ColorGradient {
  color1: string;
  color2: string;
  color3: string;
  direction?: number;
}

export interface ColorOverlay extends ColorGradient {
  opacity?: number;
}

export interface QRCodeColors {
  foreground: string;
  background: string;
  container: string;
  border: string;
}

export interface CardColors {
  backgroundGradient?: ColorGradient;
  overlayGradient?: ColorOverlay;
  borderMain?: string;
  borderDecorative?: string;
  borderDivider?: string;
  textPrimary?: string;
  textSecondary?: string;
  textAccent?: string;
  textMuted?: string;
  qrCode?: QRCodeColors;
}

export interface CardLayout {
  showCornerDecorations?: boolean;
  showAccentLines?: boolean;
  cornerSize?: "sm" | "md" | "lg";
  borderWidth?: 1 | 2 | 3;
  borderRadius?: "sm" | "md" | "lg" | "xl";
}

export interface CardImages {
  logoUrl?: string;
  backgroundImageUrl?: string;
}

export interface CardCustomization {
  template: TemplateType;
  colors?: CardColors;
  layout?: CardLayout;
  images?: CardImages;
  participantThemeOptions?: string[];
  allowParticipantChoice?: boolean;
}

export interface CardTemplate {
  name: TemplateType;
  template: CardCustomization;
}
