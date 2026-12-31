export const COLOR_HEX_MAP: Record<string, string> = {
  "tan brown": "#8B5A2B",
  "midnight black": "#1C1C1C",
  "ivory cream": "#F9F6EE",
  "blush pink": "#E8C5C8",
  "champagne gold": "#D4AF37",
  "emerald green": "#046307",
  "rich nude": "#D2B48C",
  "honey beige": "#E3C9A6",
  "olive green": "#556B2F",
  "royal burgundy": "#6B1D2F",
  "cognac leather": "#9E471D",
  "silver metallic": "#C0C0C0",
  "rose gold": "#B76E79",
  "oatmeal natural": "#E3DAC9",
  "gold metallic": "#D8A63E",
  "black patent": "#0D0D0D",
  terracotta: "#C86446",
  "deep forest": "#1C3B2B",
  "cream white": "#FFFDD0",
  "natural straw": "#E8D8B0",
  black: "#1A1A1A",
  white: "#FFFFFF",
  "off white": "#F8F6F0",
  "off-white": "#F8F6F0",
  ivory: "#FFFFF0",
  cream: "#FFFDD0",
  beige: "#E5D3B3",
  nude: "#D9B99B",
  tan: "#B68656",
  camel: "#C19A6B",
  brown: "#6F4E37",
  coffee: "#4B3621",
  chocolate: "#3D1E10",
  espresso: "#38220F",
  red: "#B91C1C",
  wine: "#722F37",
  burgundy: "#6B1D2F",
  maroon: "#800000",
  cherry: "#9B1B30",
  pink: "#F4A6B8",
  blush: "#E8C5C8",
  rose: "#D88C9A",
  peach: "#F6C1A3",
  coral: "#E07A5F",
  orange: "#D97706",
  yellow: "#EAB308",
  mustard: "#CA8A04",
  gold: "#D4AF37",
  green: "#15803D",
  olive: "#556B2F",
  sage: "#9CAF88",
  emerald: "#046307",
  mint: "#A7F3D0",
  blue: "#2563EB",
  navy: "#1E3A5F",
  sky: "#7DD3FC",
  denim: "#3B5998",
  purple: "#7E22CE",
  lilac: "#C8A2C8",
  lavender: "#B59CE0",
  grey: "#6B7280",
  gray: "#6B7280",
  charcoal: "#374151",
  silver: "#C0C0C0",
  khaki: "#BDB76B",
};

export function getColorHex(colorName: string): string {
  const normalized = (colorName || "").trim().toLowerCase();
  if (!normalized) return "#8C7A6B";
  if (COLOR_HEX_MAP[normalized]) return COLOR_HEX_MAP[normalized];

  // Match primary color keyword inside multi-word or slash-separated names (e.g. "Ivory/Beige", "Coffee Brown", "Red Patent")
  const tokens = normalized.split(/[\s/\-,]+/).filter(Boolean);
  for (const token of tokens) {
    if (COLOR_HEX_MAP[token]) return COLOR_HEX_MAP[token];
  }

  for (const [key, hex] of Object.entries(COLOR_HEX_MAP)) {
    if (normalized.includes(key)) return hex;
  }

  return "#8C7A6B";
}
