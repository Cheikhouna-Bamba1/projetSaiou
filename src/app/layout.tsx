import type { Metadata } from "next";
import Link from "next/link";
import { t } from "@/lib/i18n";
import { StoreProvider } from "@/components/store/StoreProvider";
import { SiteHeader } from "@/components/store/SiteHeader";
import { CookieBanner } from "@/components/store/CookieBanner";
import { MarketingPixels } from "@/components/store/MarketingPixels";
import "./globals.css";

export const metadata: Metadata = {
  title: "Dakar Dress — Boutique mode Homme & Femme",
  description: "Boutique en ligne mode Homme & Femme à Dakar : bazin, lin, wax et caftans.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body className="min-h-screen flex flex-col bg-stone-50 antialiased">
        <StoreProvider>
          <MarketingPixels />
          <SiteHeader />
          <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">{children}</main>
          <footer className="border-t border-stone-200 bg-white py-6 text-xs text-stone-500">
            <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 sm:flex-row">
              <span>
                {t("brand.name")} — {t("brand.tagline")}
              </span>
              <nav className="flex flex-wrap justify-center gap-4">
                <Link href="/pages/a-propos" className="hover:text-stone-900">
                  À propos
                </Link>
                <Link href="/pages/livraison-retours" className="hover:text-stone-900">
                  Livraison &amp; retours
                </Link>
                <Link href="/pages/faq" className="hover:text-stone-900">
                  FAQ
                </Link>
                <Link href="/pages/cgv" className="hover:text-stone-900">
                  CGV
                </Link>
                <Link href="/pages/confidentialite" className="hover:text-stone-900">
                  Confidentialité
                </Link>
                <Link href="/pages/politique-cookies" className="hover:text-stone-900">
                  Cookies
                </Link>
                <Link href="/contact" className="font-semibold text-orange-800 hover:underline">
                  Contact
                </Link>
              </nav>
            </div>
          </footer>
          <CookieBanner />
        </StoreProvider>
      </body>
    </html>
  );
}
