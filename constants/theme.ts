/**
 * Hydrome design tokens — single source of truth for colors, spacing,
 * radii, typography and glow shadows. Mirror any color changes into
 * tailwind.config.js so NativeWind `className` usage stays in sync.
 */

export const colors = {
  primary: "#0077B6", // Deep Ocean Blue
  secondary: "#00B4D8", // Sky Blue
  accent: "#90E0EF", // Aqua Glow
  background: "#03045E", // Deep Dark Navy
  surface: "#0A1170", // Lifted navy for frosted cards
  surfaceAlt: "#111A85", // Card press / elevated
  text: "#CAF0F8", // Pure White
  muted: "#7A8CC4", // Dimmed text
  pollution: "#1A1A2E", // Murky water
  pollutionParticle: "#000000", // Pollution particles
  danger: "#FF5C7A", // Warning / shame badge
  success: "#3DF5C3", // Goal hit glow
  white: "#FFFFFF",
} as const;

/** Glowing blue shadow (never grey). Spread into a View style. */
export const glow = (color: string = colors.secondary, radius = 16) => ({
  shadowColor: color,
  shadowOffset: { width: 0, height: 0 },
  shadowOpacity: 0.6,
  shadowRadius: radius,
  elevation: 12, // Android fallback
});

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
} as const;

export const radius = {
  sm: 10,
  md: 16,
  lg: 24,
  xl: 32,
  pill: 999,
} as const;

export const fonts = {
  regular: "Inter_400Regular",
  medium: "Inter_500Medium",
  semibold: "Inter_600SemiBold",
  bold: "Inter_700Bold",
} as const;

export const fontSizes = {
  caption: 12,
  body: 15,
  label: 17,
  title: 22,
  heading: 28,
  display: 44,
} as const;

export type ColorKey = keyof typeof colors;
