"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "@/components/ui/Icon";

const ITEMS: { href: string; label: string; icon: IconName }[] = [
  { href: "/", label: "Accueil", icon: "home" },
  { href: "/homme", label: "Homme", icon: "grid" },
  { href: "/femme", label: "Femme", icon: "grid" },
  { href: "/favoris", label: "Favoris", icon: "heart" },
  { href: "/panier", label: "Panier", icon: "bag" },
];

// Barre d'onglets en bas d'écran sur mobile (comme le thème validé).
export function MobileNav() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Navigation mobile"
      className="border-line fixed inset-x-0 bottom-0 z-30 border-t bg-white md:hidden"
    >
      <ul className="grid grid-cols-5">
        {ITEMS.map((item) => {
          const active =
            item.href === "/"
              ? pathname === "/"
              : pathname.startsWith(item.href);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs ${active ? "text-brand-strong" : "text-muted"}`}
              >
                <Icon name={item.icon} />
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
