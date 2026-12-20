import Link from "next/link";
import { notFound } from "next/navigation";
import { getStore } from "@/lib/store/memory-store";

export const dynamic = "force-dynamic";

export default async function ContentPageView({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const store = getStore();
  const page = store.contentPages.find((p) => p.slug === slug);

  if (!page) {
    notFound();
  }

  return (
    <article className="mx-auto max-w-3xl space-y-5 rounded-2xl border border-stone-200 bg-white p-6 sm:p-8">
      <Link href="/" className="text-xs font-medium text-orange-800 hover:underline">
        ← Retour à l&apos;accueil
      </Link>
      <h1 className="text-2xl font-bold text-stone-900">{page.title}</h1>
      <div className="whitespace-pre-line text-sm leading-relaxed text-stone-700">{page.body}</div>
      <p className="border-t border-stone-100 pt-3 text-xs text-stone-400">
        Dernière mise à jour : {new Date(page.updatedAt).toLocaleDateString("fr-FR")}
      </p>
    </article>
  );
}
