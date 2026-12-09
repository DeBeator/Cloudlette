export const COLOR_HEX_MAP: Record<string, string> = {
  "Tan Brown": "#8B5A2B",
  "Midnight Black": "#1C1C1C",
  "Ivory Cream": "#F9F6EE",
  "Blush Pink": "#E8C5C8",
  "Champagne Gold": "#D4AF37",
  "Emerald Green": "#046307",
  "Rich Nude": "#D2B48C",
  "Honey Beige": "#E3C9A6",
  "Olive Green": "#556B2F",
  "Royal Burgundy": "#6B1D2F",
  "Cognac Leather": "#9E471D",
  "Silver Metallic": "#C0C0C0",
  "Rose Gold": "#B76E79",
  "Oatmeal Natural": "#E3DAC9",
  "Gold Metallic": "#D8A63E",
  "Black Patent": "#0D0D0D",
  Terracotta: "#C86446",
  "Deep Forest": "#1C3B2B",
  "Cream White": "#FFFDD0",
  "Natural Straw": "#E8D8B0",
};

export function getColorHex(colorName: string): string {
  return COLOR_HEX_MAP[colorName] || "#D8A63E";
}
