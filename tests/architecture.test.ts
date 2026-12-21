import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { getTableConfig, PgTable } from "drizzle-orm/pg-core";
import { is } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import * as schema from "@/db/schema";

const SRC = join(__dirname, "..", "src");

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return sourceFiles(path);
    return /\.(ts|tsx)$/.test(name) ? [path] : [];
  });
}

// ARCH-1..3 : règles de CLAUDE.md, section « Interdits ».
const forbidden: { id: string; pattern: RegExp; allow?: string }[] = [
  { id: "ARCH-1 console.log", pattern: /\bconsole\.log\s*\(/ },
  { id: "ARCH-2 debugger", pattern: /\bdebugger\b/ },
  {
    id: "ARCH-3 process.env hors src/env.ts",
    pattern: /\bprocess\.env\b/,
    allow: "env.ts",
  },
];

describe("architecture", () => {
  const files = sourceFiles(SRC);

  it("trouve des fichiers source", () => {
    expect(files.length).toBeGreaterThan(0);
  });

  for (const rule of forbidden) {
    it(`interdit ${rule.id}`, () => {
      const offenders = files
        .filter((f) => relative(SRC, f).split(sep).join("/") !== rule.allow)
        .filter((f) => rule.pattern.test(readFileSync(f, "utf8")))
        .map((f) => relative(SRC, f));
      expect(offenders).toEqual([]);
    });
  }
});

// ARCH-4 (STD-8) : données personnelles chiffrées via src/server/security/pii.ts ;
// aucune colonne nom, téléphone ou adresse en clair dans le schéma (*_enc / *_hash seulement).
describe("données personnelles", () => {
  it("ARCH-4 interdit une colonne phone, address ou customer_name en clair", () => {
    const snake = (s: string) =>
      s.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`);
    const offenders = (Object.values(schema) as unknown[])
      .filter((t): t is PgTable => is(t, PgTable))
      .flatMap((t) => {
        const { name, columns } = getTableConfig(t);
        return columns.map((c) => `${name}.${snake(c.name)}`);
      })
      .filter((col) => /(^|_|\.)(phone|address|customer_name)$/.test(col));
    expect(offenders).toEqual([]);
  });
});
