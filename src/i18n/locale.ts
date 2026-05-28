export type Locale = "ko" | "en";

export const localeLabels: Record<Locale, string> = {
  ko: "한국어",
  en: "English",
};

export function prefix(locale: Locale, path: string): string {
  const clean = path.startsWith("/") ? path : "/" + path;
  if (locale === "ko") return clean;
  return "/en" + (clean === "/" ? "" : clean);
}

export function altLocale(locale: Locale): Locale {
  return locale === "ko" ? "en" : "ko";
}
