import type { ComponentProps } from "react";

// Filtre (taille, couleur…) : l'état sélectionné est annoncé par aria-pressed.
export function Chip({
  selected = false,
  className = "",
  ...props
}: ComponentProps<"button"> & { selected?: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      className={`inline-flex min-h-11 min-w-11 items-center justify-center border px-3 text-sm uppercase transition-colors ${selected ? "border-ink bg-ink text-white" : "border-line text-ink hover:border-ink"} ${className}`}
      {...props}
    />
  );
}
