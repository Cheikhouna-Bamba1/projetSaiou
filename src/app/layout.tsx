import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Dakar Dress — Boutique mode Homme & Femme",
  description: "Boutique en ligne de mode Homme et Femme au Sénégal.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr" className="h-full antialiased">
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
