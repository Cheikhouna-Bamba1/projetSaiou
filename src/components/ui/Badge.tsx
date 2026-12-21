import type { ReactNode } from "react";

const TONES = {
  // Texte blanc sur orange foncé : contraste AA même en petit corps.
  brand: "bg-brand-strong text-white",
  neutral: "bg-surface text-ink",
  danger: "bg-danger text-white",
  success: "bg-success text-white",
} as const;

export function Badge({
  tone = "brand",
  children,
}: {
  tone?: keyof typeof TONES;
  children: ReactNode;
}) {
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 text-xs font-medium ${TONES[tone]}`}
    >
      {children}
    </span>
  );
}
