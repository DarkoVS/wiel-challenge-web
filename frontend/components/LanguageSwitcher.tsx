"use client";

import { useLocale, useTranslations } from "next-intl";
import { Link, usePathname } from "../i18n/navigation";
import { routing } from "../i18n/routing";

export default function LanguageSwitcher() {
  const locale = useLocale();
  const pathname = usePathname();
  const t = useTranslations("Header");

  return (
    <nav aria-label={t("languageLabel")} className="flex items-center gap-2">
      {routing.locales.map((language) => (
        <Link
          key={language}
          href={pathname}
          locale={language}
          lang={language}
          aria-current={locale === language ? "page" : undefined}
          className={`rounded-md px-3 py-2 text-sm font-medium transition-colors motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300 ${
            locale === language
              ? "bg-zinc-100 text-zinc-900"
              : "text-zinc-100 hover:bg-zinc-700"
          }`}
        >
          {t(language)}
        </Link>
      ))}
    </nav>
  );
}
