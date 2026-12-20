"use client";

import Link from "next/link";
import { t } from "@/lib/i18n";
import { useStorefront } from "@/components/store/StoreProvider";

export function CookieBanner() {
  const { cookieConsent, setCookieConsent, hydrated } = useStorefront();

  if (!hydrated || cookieConsent !== "unknown") return null;

  return (
    <div className="fixed bottom-4 left-4 right-4 z-40 mx-auto max-w-3xl rounded-xl border border-stone-200 bg-white p-4 shadow-lg">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-stone-700">
          {t("cookies.bannerText")}{" "}
          <Link href="/pages/politique-cookies" className="font-semibold text-orange-800 underline">
            {t("cookies.policyLink")}
          </Link>
        </p>
        <div className="flex shrink-0 gap-2">
          <button
            type="button"
            onClick={() => setCookieConsent("declined")}
            className="rounded-lg border border-stone-300 px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-100"
          >
            {t("cookies.decline")}
          </button>
          <button
            type="button"
            onClick={() => setCookieConsent("accepted")}
            className="rounded-lg bg-stone-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-stone-700"
          >
            {t("cookies.accept")}
          </button>
        </div>
      </div>
    </div>
  );
}
