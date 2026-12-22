import { describe, expect, it, vi } from "vitest";

vi.stubEnv("DATABASE_URL", "postgres://u:p@127.0.0.1:5432/db");
const { parseEnv } = await import("@/env");

describe("parseEnv", () => {
  it("accepte une configuration valide et applique les défauts", () => {
    const env = parseEnv({
      DATABASE_URL: "postgresql://u:p@localhost:5432/dakar_dress",
    });
    expect(env.NEXT_PUBLIC_SITE_URL).toBe("http://localhost:3000");
  });

  it("traite une variable vide comme absente (valeur par défaut, ou erreur si requise)", () => {
    const env = parseEnv({
      DATABASE_URL: "postgres://u:p@localhost:5432/d",
      NEXT_PUBLIC_SITE_URL: "",
    });
    expect(env.NEXT_PUBLIC_SITE_URL).toBe("http://localhost:3000");
    expect(() => parseEnv({ DATABASE_URL: "" })).toThrow(/DATABASE_URL/);
  });

  it("refuse une DATABASE_URL absente ou qui n'est pas PostgreSQL", () => {
    expect(() => parseEnv({})).toThrow(/DATABASE_URL/);
    expect(() =>
      parseEnv({ DATABASE_URL: "mysql://u:p@localhost/db" }),
    ).toThrow(/DATABASE_URL/);
  });
});
