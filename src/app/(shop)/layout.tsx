import { Rubik } from "next/font/google";
import type { ReactNode } from "react";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { MobileNav } from "@/components/layout/MobileNav";

// Police unique du thème, auto-hébergée par next/font.
const rubik = Rubik({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-rubik",
});

export default function ShopLayout({ children }: { children: ReactNode }) {
  return (
    <div
      className={`${rubik.variable} flex min-h-full flex-1 flex-col font-sans`}
    >
      <a
        href="#contenu"
        className="bg-ink sr-only p-3 text-white focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50"
      >
        Aller au contenu
      </a>
      <Header />
      <main id="contenu" className="flex-1">
        {children}
      </main>
      <Footer />
      <MobileNav />
    </div>
  );
}
