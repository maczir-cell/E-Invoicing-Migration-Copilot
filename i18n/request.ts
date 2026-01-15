import { getRequestConfig } from "next-intl/server";
import { cookies, headers } from "next/headers";

export const locales = ["fr", "en"] as const;
export type Locale = (typeof locales)[number];

export const defaultLocale: Locale = "fr";

export default getRequestConfig(async () => {
  // Try to get locale from cookie first
  const cookieStore = cookies();
  const localeCookie = cookieStore.get("locale")?.value as Locale | undefined;

  // Then try Accept-Language header
  const headersList = headers();
  const acceptLanguage = headersList.get("Accept-Language");
  const browserLocale = acceptLanguage
    ?.split(",")[0]
    ?.split("-")[0] as Locale | undefined;

  // Determine locale with fallbacks
  let locale: Locale = defaultLocale;

  if (localeCookie && locales.includes(localeCookie)) {
    locale = localeCookie;
  } else if (browserLocale && locales.includes(browserLocale)) {
    locale = browserLocale;
  }

  return {
    locale,
    messages: (await import(`./messages/${locale}.json`)).default,
  };
});
