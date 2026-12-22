import Link from "next/link";

const COLUMNS = [
  {
    title: "Boutique",
    links: [
      { href: "/homme", label: "Homme" },
      { href: "/femme", label: "Femme" },
      { href: "/recherche", label: "Rechercher" },
    ],
  },
  {
    title: "Aide",
    links: [
      { href: "/suivi", label: "Suivre une commande" },
      { href: "/retour", label: "Retour ou échange" },
      { href: "/livraison", label: "Livraison et retours" },
      { href: "/contact", label: "Contact" },
    ],
  },
] as const;

export function Footer() {
  return (
    <footer className="border-line bg-surface mt-auto border-t">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:grid-cols-3">
        <div>
          <p className="text-lg font-bold tracking-wide uppercase">
            Dakar Dress
          </p>
          <p className="text-muted mt-2 text-sm">
            Mode Homme et Femme, livrée à Dakar.
          </p>
        </div>
        {COLUMNS.map((col) => (
          <nav key={col.title} aria-label={col.title}>
            <h2 className="text-base font-medium">{col.title}</h2>
            <ul className="mt-2">
              {col.links.map((l) => (
                <li key={l.href}>
                  <Link
                    href={l.href}
                    className="text-muted hover:text-brand-strong inline-flex min-h-11 items-center text-sm"
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="border-line border-t">
        <div className="text-muted mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-4 pb-20 text-sm md:pb-4">
          <p>Paiement : Wave, Orange Money ou à la livraison.</p>
          <p>© Dakar Dress</p>
        </div>
      </div>
    </footer>
  );
}
