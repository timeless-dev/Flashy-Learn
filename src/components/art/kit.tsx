// Paints and canvas shared by all illustrations.
export type ArtProps = { className?: string };

export const INK = "#1c1210";
export const CREAM = "#fff6dc";
export const TOMATO = "#f8410f";
export const CANDY = "#fb9bd0";
export const LEAF = "#2fb65a";
export const TANGERINE = "#ff9500";
export const LEMON = "#f7dc2a";

export function Svg({ viewBox, className, children }: ArtProps & { viewBox: string; children: React.ReactNode }) {
  return (
    <svg viewBox={viewBox} className={className} fill="none" aria-hidden focusable="false">
      {children}
    </svg>
  );
}
