import type { Metadata } from "next";
import { Rubik } from "next/font/google";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { Badge } from "@/components/ui/Badge";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { Input } from "@/components/ui/Input";
import { Price } from "@/components/ui/Price";
import { Select } from "@/components/ui/Select";
import { SheetDemo } from "@/components/ui/SheetDemo";
import { Skeleton } from "@/components/ui/Skeleton";
import { env } from "@/env";

const rubik = Rubik({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-rubik",
});

export const metadata: Metadata = {
  title: "Design system — Dakar Dress",
  robots: { index: false },
};

const COLORS = [
  ["ink", "bg-ink", "#232323"],
  ["muted", "bg-muted", "#6b6b6b"],
  ["line", "bg-line", "#e1e4e9"],
  ["surface", "bg-surface", "#eff2f7"],
  ["brand", "bg-brand", "#e87316"],
  ["brand-strong", "bg-brand-strong", "#ad520c"],
  ["danger", "bg-danger", "#b91c1c"],
  ["success", "bg-success", "#15803d"],
] as const;

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="border-line border-t py-8">
      <h2 className="mb-4 text-xl font-medium">{title}</h2>
      {children}
    </section>
  );
}

// Page de démonstration des composants : absente en production (404).
export default function DesignPage() {
  if (env.NODE_ENV === "production") notFound();

  return (
    <div
      className={`${rubik.variable} flex min-h-full flex-1 flex-col font-sans`}
    >
      <Header cartCount={120} favoritesCount={3} />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">
        <h1 className="text-3xl font-medium">Design system</h1>
        <p className="text-muted mt-2">
          Jetons et composants de base, repris du thème validé (#380).
        </p>

        <Section title="Couleurs">
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {COLORS.map(([name, bg, hex]) => (
              <li key={name} className="text-sm">
                <span className={`border-line block h-12 border ${bg}`} />
                <span className="mt-1 block font-medium">{name}</span>
                <span className="text-muted">{hex}</span>
              </li>
            ))}
          </ul>
        </Section>

        <Section title="Boutons">
          <div className="flex flex-wrap gap-3">
            <Button>Ajouter au panier</Button>
            <Button variant="outline">Favoris</Button>
            <Button variant="ghost">Annuler</Button>
            <Button disabled>Épuisé</Button>
            <ButtonLink href="/homme" variant="outline">
              Voir l&apos;univers Homme
            </ButtonLink>
          </div>
        </Section>

        <Section title="Prix et badges">
          <div className="flex flex-col gap-3">
            <Price price={18500} compareAt={24000} />
            <Price price={1250000} />
            <div className="flex flex-wrap gap-2">
              <Badge>Nouveau</Badge>
              <Badge tone="neutral">Stock bas</Badge>
              <Badge tone="danger">Épuisé</Badge>
              <Badge tone="success">Livrée</Badge>
            </div>
          </div>
        </Section>

        <Section title="Formulaires">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Prénom et nom" placeholder="Awa Diop" />
            <Input
              label="Téléphone"
              type="tel"
              defaultValue="77 12"
              error="Numéro incomplet : 9 chiffres attendus."
            />
            <Select
              label="Zone de livraison"
              options={[
                "Dakar Plateau",
                "Médina",
                "Parcelles Assainies",
                "Pikine",
              ]}
            />
          </div>
        </Section>

        <Section title="Filtres et panneau bas">
          <div className="flex flex-wrap items-center gap-2">
            <Chip selected>M</Chip>
            <Chip>L</Chip>
            <Chip>XL</Chip>
            <SheetDemo />
          </div>
        </Section>

        <Section title="Carte produit : nom long et chargement">
          <div className="grid max-w-md grid-cols-2 gap-4">
            <article>
              <div className="bg-surface aspect-3/4" />
              <h3 className="mt-2 line-clamp-2 text-sm">
                Robe longue en wax brodée main avec ceinture assortie et manches
                bouffantes, collection Tabaski
              </h3>
              <Price price={32000} compareAt={40000} />
            </article>
            <div
              role="status"
              aria-busy="true"
              aria-label="Chargement du produit"
            >
              <Skeleton className="aspect-3/4 w-full" />
              <Skeleton className="mt-2 h-4 w-3/4" />
              <Skeleton className="mt-2 h-4 w-1/2" />
            </div>
          </div>
        </Section>
      </main>
      <Footer />
    </div>
  );
}
