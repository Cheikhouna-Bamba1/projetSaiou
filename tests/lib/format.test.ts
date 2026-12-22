import { describe, expect, it } from "vitest";
import { discountPercent, formatFcfa } from "@/lib/format";

describe("formatFcfa", () => {
  it("FMT-1 sépare les milliers par une espace insécable et ajoute FCFA", () => {
    expect(formatFcfa(12500)).toBe("12\u00a0500\u00a0FCFA");
    expect(formatFcfa(1250000)).toBe("1\u00a0250\u00a0000\u00a0FCFA");
    expect(formatFcfa(0)).toBe("0\u00a0FCFA");
  });

  it("FMT-2 refuse les montants non entiers (STD-1)", () => {
    expect(() => formatFcfa(12.5)).toThrow();
    expect(() => formatFcfa(Number.NaN)).toThrow();
  });
});

describe("discountPercent", () => {
  it("FMT-3 arrondit la remise au pourcentage entier", () => {
    expect(discountPercent(18500, 24000)).toBe(23);
    expect(discountPercent(10000, 30000)).toBe(67);
  });

  it("FMT-4 renvoie null sans prix barré supérieur au prix", () => {
    expect(discountPercent(18500, null)).toBeNull();
    expect(discountPercent(18500, 18500)).toBeNull();
    expect(discountPercent(23950, 24000)).toBeNull();
  });
});
