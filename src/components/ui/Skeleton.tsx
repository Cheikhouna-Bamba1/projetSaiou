// Bloc de chargement : décoratif, la zone parente porte aria-busy.
export function Skeleton({ className = "h-4 w-full" }: { className?: string }) {
  return (
    <div
      className={`bg-surface animate-pulse motion-reduce:animate-none ${className}`}
      aria-hidden="true"
    />
  );
}
