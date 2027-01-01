import type { CSSProperties } from "react";

export const STOREFRONT_PRESETS = {
  origenes: { label: "Orígenes", primaryColor: "#CCA758", backgroundColor: "#06090E", surfaceColor: "#10151D", textColor: "#F8FAFC" },
  blanco: { label: "Blanco", primaryColor: "#2563EB", backgroundColor: "#F8FAFC", surfaceColor: "#FFFFFF", textColor: "#111827" },
  estudio: { label: "Estudio", primaryColor: "#22D3EE", backgroundColor: "#0B1120", surfaceColor: "#121927", textColor: "#F8FAFC" },
  premium: { label: "Premium", primaryColor: "#D4AF37", backgroundColor: "#080808", surfaceColor: "#171717", textColor: "#F8FAFC" },
  arena: { label: "Arena", primaryColor: "#9A6B3F", backgroundColor: "#F3EBDD", surfaceColor: "#FFF9EF", textColor: "#292524" },
  urbano: { label: "Urbano", primaryColor: "#A3E635", backgroundColor: "#111827", surfaceColor: "#1F2937", textColor: "#F9FAFB" },
} as const;

export type StorefrontPreset = keyof typeof STOREFRONT_PRESETS;
export type StorefrontSettings = {
  preset: StorefrontPreset;
  primaryColor: string;
  backgroundColor: string;
  surfaceColor: string;
  textColor: string;
  backgroundImageUrl: string;
};

export const DEFAULT_STOREFRONT_SETTINGS: StorefrontSettings = {
  preset: "origenes",
  ...STOREFRONT_PRESETS.origenes,
  backgroundImageUrl: "",
};

const isHexColor = (value: unknown): value is string => typeof value === "string" && /^#[0-9a-fA-F]{6}$/.test(value);

export function normalizeStorefrontSettings(value: unknown): StorefrontSettings {
  const source = value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
  const preset = typeof source.preset === "string" && Object.prototype.hasOwnProperty.call(STOREFRONT_PRESETS, source.preset) ? source.preset as StorefrontPreset : DEFAULT_STOREFRONT_SETTINGS.preset;
  const defaults = STOREFRONT_PRESETS[preset];
  const image = typeof source.backgroundImageUrl === "string" ? source.backgroundImageUrl.trim() : "";
  let backgroundImageUrl = "";
  if (image.length <= 2048) {
    try {
      const parsed = new URL(image);
      if (parsed.protocol === "https:") backgroundImageUrl = parsed.toString();
    } catch {}
  }
  return {
    preset,
    primaryColor: isHexColor(source.primaryColor) ? source.primaryColor : defaults.primaryColor,
    backgroundColor: isHexColor(source.backgroundColor) ? source.backgroundColor : defaults.backgroundColor,
    surfaceColor: isHexColor(source.surfaceColor) ? source.surfaceColor : defaults.surfaceColor,
    textColor: isHexColor(source.textColor) ? source.textColor : defaults.textColor,
    backgroundImageUrl,
  };
}

export function getStorefrontStyle(value: unknown): CSSProperties {
  const settings = normalizeStorefrontSettings(value);
  return {
    "--store-primary": settings.primaryColor,
    "--store-background": settings.backgroundColor,
    "--store-surface": settings.surfaceColor,
    "--store-text": settings.textColor,
    backgroundColor: settings.backgroundColor,
    color: settings.textColor,
    ...(settings.backgroundImageUrl ? {
      backgroundImage: `linear-gradient(rgba(0,0,0,.32),rgba(0,0,0,.32)),url("${settings.backgroundImageUrl}")`,
      backgroundPosition: "center",
      backgroundSize: "cover",
      backgroundAttachment: "fixed",
    } : {}),
  } as CSSProperties;
}
