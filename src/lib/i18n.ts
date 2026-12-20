import fr from "@/messages/fr.json";

export type Locale = "fr" | "wo";

const dictionaries = {
  fr,
  // Pret pour la traduction wolof (#383)
  wo: fr,
} as const;

type Dict = typeof fr;

/**
 * Retrieve a localized message by dot-separated key (defaults to French).
 */
export function t(key: string, locale: Locale = "fr"): string {
  const dict: Dict = dictionaries[locale] ?? dictionaries.fr;
  const parts = key.split(".");
  let current: unknown = dict;

  for (const part of parts) {
    if (current && typeof current === "object" && part in current) {
      current = (current as Record<string, unknown>)[part];
    } else {
      return key;
    }
  }

  return typeof current === "string" ? current : key;
}
