import { getTranslations } from "next-intl/server";

export default async function Home() {
  const t = await getTranslations("Home");

  return (
    <main className="min-h-screen bg-zinc-800 px-6 py-16 text-white">
      <section className="mx-auto max-w-3xl">
        <h1 className="text-3xl font-semibold">{t("title")}</h1>
        <p className="mt-4 text-zinc-200">{t("welcome")}</p>
      </section>
    </main>
  );
}
