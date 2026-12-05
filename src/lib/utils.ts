import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function getColorHexForUi(color: string) {
  const value = color.toLowerCase();
  if (value.includes("rojo")) return "#dc2626";
  if (value.includes("azul")) return "#2563eb";
  if (value.includes("verde")) return "#16a34a";
  if (value.includes("amarillo")) return "#eab308";
  if (value.includes("blanco")) return "#f3f4f6";
  if (value.includes("gris")) return "#6b7280";
  if (value.includes("cafe") || value.includes("café") || value.includes("marrón") || value.includes("marron")) return "#7c4a2d";
  if (value.includes("rosa") || value.includes("rosado")) return "#ec4899";
  if (value.includes("naranja")) return "#f97316";
  return "#20242c";
}
