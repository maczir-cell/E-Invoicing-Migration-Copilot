import type { Metadata } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getMessages } from "next-intl/server";
import { Inter } from "next/font/google";

import { Toaster } from "@/components/ui/toaster";

import "./globals.css";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: {
    template: "%s | E-Invoicing Migration Copilot",
    default: "E-Invoicing Migration Copilot",
  },
  description:
    "Plateforme de préparation à la migration vers la facturation électronique",
  keywords: [
    "facturation électronique",
    "e-invoicing",
    "migration",
    "PDP",
    "factur-x",
    "ubl",
  ],
  authors: [{ name: "E-Invoicing Migration Copilot" }],
  robots: "index, follow",
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const locale = await getLocale();
  const messages = await getMessages();

  return (
    <html lang={locale} suppressHydrationWarning>
      <body className={inter.className}>
        <NextIntlClientProvider messages={messages}>
          {children}
          <Toaster />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
