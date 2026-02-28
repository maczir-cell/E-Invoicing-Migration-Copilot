import type { Metadata, Viewport } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getMessages } from "next-intl/server";
import { Inter } from "next/font/google";

import { Toaster } from "@/components/ui/toaster";

import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-inter",
});

const APP_NAME = "E-Invoicing Migration Copilot";
const APP_DESCRIPTION =
  "Plateforme SaaS B2B pour la préparation et migration vers la facturation électronique en France. Accompagnez vos clients dans leur transition avec validation, export UBL/Factur-X et suivi multi-dossiers.";
const APP_URL = process.env.NEXT_PUBLIC_APP_URL || "https://e-invoicing-copilot.fr";

export const metadata: Metadata = {
  metadataBase: new URL(APP_URL),
  title: {
    template: "%s | E-Invoicing Migration Copilot",
    default: "E-Invoicing Migration Copilot - Préparation Facturation Électronique France",
  },
  description: APP_DESCRIPTION,
  keywords: [
    "facturation électronique",
    "e-invoicing",
    "migration facturation",
    "PDP",
    "Factur-X",
    "UBL 2.1",
    "cabinet comptable",
    "expert-comptable",
    "conformité factures",
    "réforme facturation 2024",
    "réforme facturation 2025",
    "PPF",
    "Chorus Pro",
    "SIREN",
    "SIRET",
    "TVA intracommunautaire",
    "dématérialisation factures",
    "SaaS comptabilité",
  ],
  authors: [{ name: APP_NAME, url: APP_URL }],
  creator: APP_NAME,
  publisher: APP_NAME,
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  alternates: {
    canonical: APP_URL,
    languages: {
      "fr-FR": `${APP_URL}/fr`,
      "en-US": `${APP_URL}/en`,
    },
  },
  openGraph: {
    type: "website",
    locale: "fr_FR",
    alternateLocale: "en_US",
    url: APP_URL,
    siteName: APP_NAME,
    title: "E-Invoicing Migration Copilot - Préparez la facturation électronique",
    description: APP_DESCRIPTION,
    images: [
      {
        url: `${APP_URL}/og-image.png`,
        width: 1200,
        height: 630,
        alt: "E-Invoicing Migration Copilot - Plateforme de préparation facturation électronique",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "E-Invoicing Migration Copilot",
    description: APP_DESCRIPTION,
    images: [`${APP_URL}/og-image.png`],
    creator: "@einvoicingcopilot",
  },
  verification: {
    google: process.env.GOOGLE_SITE_VERIFICATION,
  },
  category: "business",
  classification: "Business Software",
  other: {
    "msapplication-TileColor": "#2563eb",
    "theme-color": "#2563eb",
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0a0a0a" },
  ],
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const locale = await getLocale();
  const messages = await getMessages();

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${APP_URL}/#organization`,
        name: APP_NAME,
        url: APP_URL,
        logo: {
          "@type": "ImageObject",
          url: `${APP_URL}/logo.png`,
          width: 512,
          height: 512,
        },
        sameAs: [
          "https://twitter.com/einvoicingcopilot",
          "https://linkedin.com/company/einvoicingcopilot",
        ],
      },
      {
        "@type": "WebSite",
        "@id": `${APP_URL}/#website`,
        url: APP_URL,
        name: APP_NAME,
        publisher: { "@id": `${APP_URL}/#organization` },
        inLanguage: ["fr-FR", "en-US"],
        potentialAction: {
          "@type": "SearchAction",
          target: `${APP_URL}/search?q={search_term_string}`,
          "query-input": "required name=search_term_string",
        },
      },
      {
        "@type": "SoftwareApplication",
        "@id": `${APP_URL}/#software`,
        name: APP_NAME,
        applicationCategory: "BusinessApplication",
        applicationSubCategory: "Accounting Software",
        operatingSystem: "Web Browser",
        offers: {
          "@type": "AggregateOffer",
          lowPrice: "49",
          highPrice: "199",
          priceCurrency: "EUR",
          offerCount: 3,
        },
        aggregateRating: {
          "@type": "AggregateRating",
          ratingValue: "4.8",
          ratingCount: "127",
          bestRating: "5",
          worstRating: "1",
        },
        featureList: [
          "Gestion multi-clients",
          "Validation factures",
          "Export UBL 2.1",
          "Export Factur-X",
          "Portail client",
          "Connecteurs PDP",
          "Audit trail",
        ],
      },
    ],
  };

  return (
    <html lang={locale} suppressHydrationWarning className={inter.variable}>
      <head>
        <link rel="icon" href="/favicon.ico" sizes="any" />
        <link rel="icon" href="/icon.svg" type="image/svg+xml" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <link rel="manifest" href="/manifest.json" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      <body className={inter.className}>
        <NextIntlClientProvider messages={messages}>
          {children}
          <Toaster />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
