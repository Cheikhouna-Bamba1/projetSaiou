import Link from "next/link";
import { Icon } from "@/components/ui/Icon";

export const UNIVERSES = [
  { href: "/homme", label: "Homme" },
  { href: "/femme", label: "Femme" },
] as const;

/** Compteur d'icône : au-delà de 99, « 99+ ». */
export const countLabel = (n: number) => (n > 99 ? "99+" : String(n));

function CountIcon({
  href,
  icon,
  label,
  count,
}: {
  href: string;
  icon: "heart" | "bag";
  label: string;
  count: number;
}) {
  return (
    <Link
      href={href}
      className="hover:text-brand-strong relative inline-flex size-11 items-center justify-center"
    >
      <Icon name={icon} />
      {/* Nom en texte masqué (pas d'aria-label) : le badge visible reste cohérent avec le nom. */}
      <span className="sr-only">{`${label} (${count} article${count > 1 ? "s" : ""})`}</span>
      {count > 0 && (
        <span
          aria-hidden="true"
          className="bg-brand-strong absolute top-1 right-0 min-w-5 px-1 text-center text-[11px] leading-5 text-white"
        >
          {countLabel(count)}
        </span>
      )}
    </Link>
  );
}

export function Header({
  cartCount = 0,
  favoritesCount = 0,
}: {
  cartCount?: number;
  favoritesCount?: number;
}) {
  return (
    <header className="border-line sticky top-0 z-30 border-b bg-white">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4">
        <Link
          href="/"
          className="flex min-h-11 items-center gap-2 text-lg font-bold tracking-wide uppercase"
        >
          <span
            aria-hidden="true"
            className="bg-brand-strong grid size-8 place-items-center rounded-full text-xs text-white"
          >
            DD
          </span>
          Dakar Dress
        </Link>
        <nav aria-label="Univers" className="hidden md:block">
          <ul className="flex gap-6 text-sm font-medium tracking-wider uppercase">
            {UNIVERSES.map((u) => (
              <li key={u.href}>
                <Link
                  href={u.href}
                  className="hover:text-brand-strong inline-flex min-h-11 items-center"
                >
                  {u.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="ml-auto flex items-center">
          <Link
            href="/recherche"
            aria-label="Rechercher"
            className="bg-brand-strong hover:bg-ink inline-flex size-11 items-center justify-center text-white"
          >
            <Icon name="search" />
          </Link>
          <CountIcon
            href="/favoris"
            icon="heart"
            label="Favoris"
            count={favoritesCount}
          />
          <CountIcon
            href="/panier"
            icon="bag"
            label="Panier"
            count={cartCount}
          />
        </div>
      </div>
      {/* Mobile : les univers restent visibles sous le logo. */}
      <nav
        aria-label="Univers (mobile)"
        className="border-line border-t md:hidden"
      >
        <ul className="grid grid-cols-2 text-center text-sm font-medium tracking-wider uppercase">
          {UNIVERSES.map((u) => (
            <li key={u.href}>
              <Link
                href={u.href}
                className="hover:text-brand-strong flex min-h-11 items-center justify-center"
              >
                {u.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}
