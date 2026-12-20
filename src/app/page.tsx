import Link from "next/link";
import { t } from "@/lib/i18n";
import { getStore } from "@/lib/store/memory-store";
import { ProductCard } from "@/components/store/ProductCard";
import { DealCountdown } from "@/components/store/DealCountdown";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const store = getStore();
  const published = store.products.filter((p) => p.published);
  const promos = published.filter((p) => p.compareAtPriceFcfa && p.compareAtPriceFcfa > p.priceFcfa);

  return (
    <div className="space-y-10">
      <section className="rounded-2xl bg-stone-900 p-6 text-white sm:p-10">
        <p className="text-xs font-semibold uppercase tracking-widest text-orange-300">
          {t("brand.name")} — {t("brand.tagline")}
        </p>
        <h1 className="mt-2 text-2xl font-bold sm:text-4xl">{t("home.heroTitle")}</h1>
        <p className="mt-3 max-w-2xl text-sm text-stone-300 sm:text-base">
          {t("home.heroSubtitle")}
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/catalogue?univers=homme"
            className="rounded-lg bg-orange-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-orange-600"
          >
            {t("home.shopMen")}
          </Link>
          <Link
            href="/catalogue?univers=femme"
            className="rounded-lg bg-white px-5 py-2.5 text-sm font-semibold text-stone-900 hover:bg-stone-100"
          >
            {t("home.shopWomen")}
          </Link>
          <Link
            href="/catalogue"
            className="rounded-lg border border-stone-600 px-5 py-2.5 text-sm font-semibold text-stone-100 hover:border-stone-400"
          >
            Voir tout le catalogue
          </Link>
        </div>
      </section>

      <section className="rounded-xl border border-orange-200 bg-orange-50 px-5 py-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-orange-800">
                {t("home.dealsTitle")}
              </p>
              <DealCountdown endsAt={store.settings.heroDealEndsAt} />
            </div>
            <p className="text-sm font-bold text-stone-900">{store.settings.heroDealTitle}</p>
          </div>
          <Link
            href="/catalogue?promo=1"
            className="rounded-lg bg-orange-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-orange-600"
          >
            Profiter des promos →
          </Link>
        </div>
      </section>

      {store.homeBanners.filter((b) => b.active).length > 0 ? (
        <section className="grid gap-4 md:grid-cols-2">
          {store.homeBanners
            .filter((b) => b.active)
            .map((banner) => (
              <div
                key={banner.id}
                className="flex items-center justify-between gap-4 rounded-xl border border-stone-200 bg-white p-5"
              >
                <div>
                  <h2 className="font-bold text-stone-900">{banner.title}</h2>
                  <p className="mt-1 text-xs text-stone-600">{banner.subtitle}</p>
                </div>
                <Link
                  href={banner.ctaHref}
                  className="shrink-0 rounded-lg bg-stone-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-stone-700"
                >
                  {banner.ctaLabel}
                </Link>
              </div>
            ))}
        </section>
      ) : null}

      <section className="space-y-4">
        <h2 className="text-xl font-bold text-stone-900">{t("home.categoriesTitle")}</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {store.categories.map((cat) => (
            <Link
              key={cat.id}
              href={`/catalogue?univers=${cat.universe}&categorie=${cat.slug}`}
              className="flex items-center justify-between rounded-xl border border-stone-200 bg-white px-4 py-3 hover:border-orange-700"
            >
              <div>
                <p className="text-[11px] font-semibold uppercase text-stone-500">{cat.universe}</p>
                <p className="font-semibold text-stone-900">{cat.name}</p>
              </div>
              <span className="text-sm text-orange-800">→</span>
            </Link>
          ))}
        </div>
      </section>

      {promos.length > 0 ? (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-stone-900">Promotions en cours</h2>
            <Link href="/catalogue?promo=1" className="text-sm font-medium text-orange-800 hover:underline">
              Tout voir →
            </Link>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {promos.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      ) : null}

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-stone-900">{t("home.featuredTitle")}</h2>
          <Link href="/catalogue" className="text-sm font-medium text-orange-800 hover:underline">
            Tout voir →
          </Link>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {published.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>
    </div>
  );
}
