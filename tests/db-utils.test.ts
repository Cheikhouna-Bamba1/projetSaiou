import { describe, expect, it, vi } from "vitest";

vi.stubEnv("DATABASE_URL", "postgres://u:p@127.0.0.1:5432/db");
const { isLocalDatabase } = await import("@/db/reset");
const { sku } = await import("@/db/seed");

describe("utilitaires de base (#358)", () => {
  it("DB-11 db:reset n'accepte qu'une base locale", () => {
    expect(isLocalDatabase("postgres://a:b@localhost:5432/d")).toBe(true);
    expect(isLocalDatabase("postgres://a:b@127.0.0.1:5434/d")).toBe(true);
    expect(isLocalDatabase("postgres://a:b@[::1]:5432/d")).toBe(true);
    expect(
      isLocalDatabase("postgres://a:b@db.preprod.example.com:5432/d"),
    ).toBe(false);
    expect(isLocalDatabase("postgres://a:b@10.0.0.5:5432/d")).toBe(false);
  });

  it("DB-12 SKU stable, sans accents ni identifiant interne", () => {
    expect(sku("taille-basse-bazin", "Doré", "XL")).toBe(
      "TAILLE-BASSE-BAZIN-DORE-XL",
    );
    expect(sku("t-shirt", "Bleu marine", "M")).toBe("T-SHIRT-BLEU-MARINE-M");
  });
});
