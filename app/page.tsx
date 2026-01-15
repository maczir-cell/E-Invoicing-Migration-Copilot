import type { Metadata } from "next";
import {
  ArrowRight,
  CheckCircle2,
  FileText,
  Shield,
  Users,
  HelpCircle,
  Calendar,
  BarChart3,
  Upload,
  Download,
  Clock,
} from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

export const metadata: Metadata = {
  title: "E-Invoicing Migration Copilot - Préparation Facturation Électronique France",
  description:
    "Préparez la migration vers la facturation électronique obligatoire en France. Solution SaaS pour cabinets comptables et PME : validation, export UBL/Factur-X, portail client.",
  openGraph: {
    title: "E-Invoicing Migration Copilot - Préparez la facturation électronique",
    description:
      "Accompagnez vos clients dans la transition vers la facturation électronique obligatoire. Validation, export et suivi multi-dossiers.",
  },
};

const APP_URL = process.env.NEXT_PUBLIC_APP_URL || "https://e-invoicing-copilot.fr";

export default function LandingPage() {
  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: faq.answer,
      },
    })),
  };
  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-muted">
      {/* Header */}
      <header className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container flex h-16 items-center justify-between">
          <div className="flex items-center gap-2">
            <FileText className="h-6 w-6 text-primary" />
            <span className="font-semibold">E-Invoicing Migration Copilot</span>
          </div>
          <nav className="flex items-center gap-4">
            <Link href="/login">
              <Button variant="ghost">Connexion</Button>
            </Link>
            <Link href="/signup">
              <Button>Commencer</Button>
            </Link>
          </nav>
        </div>
      </header>

      {/* Hero */}
      <section className="container py-24 text-center">
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl md:text-6xl">
          Préparez votre migration vers la{" "}
          <span className="text-primary">facturation électronique</span>
        </h1>
        <p className="mx-auto mt-6 max-w-2xl text-lg text-muted-foreground">
          Accompagnez vos clients dans leur transition vers la facturation
          électronique obligatoire. Collecte, validation, export et suivi en un
          seul outil.
        </p>
        <div className="mt-10 flex justify-center gap-4">
          <Link href="/signup">
            <Button size="lg" className="gap-2">
              Démarrer l&apos;essai gratuit
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
          <Link href="#features">
            <Button size="lg" variant="outline">
              En savoir plus
            </Button>
          </Link>
        </div>
        <p className="mt-4 text-sm text-muted-foreground">
          7 jours d&apos;essai gratuit, sans engagement
        </p>
      </section>

      {/* Features */}
      <section id="features" className="container py-24">
        <h2 className="text-center text-3xl font-bold">
          Tout ce qu&apos;il vous faut pour réussir la migration
        </h2>
        <p className="mx-auto mt-4 max-w-2xl text-center text-muted-foreground">
          Une solution complète pour les cabinets comptables et les entreprises
        </p>

        <div className="mt-16 grid gap-8 md:grid-cols-2 lg:grid-cols-3">
          <FeatureCard
            icon={<Users className="h-6 w-6" />}
            title="Gestion multi-clients"
            description="Gérez tous vos clients depuis un tableau de bord centralisé. Suivez l'avancement de chaque dossier en temps réel."
          />
          <FeatureCard
            icon={<CheckCircle2 className="h-6 w-6" />}
            title="Checklists & tâches"
            description="Checklists de préparation personnalisables, tâches assignables, rappels automatiques pour ne rien oublier."
          />
          <FeatureCard
            icon={<FileText className="h-6 w-6" />}
            title="Pré-validation factures"
            description="Importez vos données, détectez les erreurs avant envoi, recevez des suggestions de correction actionnables."
          />
          <FeatureCard
            icon={<Shield className="h-6 w-6" />}
            title="Export UBL & Factur-X"
            description="Générez des fichiers conformes aux standards UBL 2.1 et Factur-X, prêts pour l'envoi vers votre PDP."
          />
          <FeatureCard
            icon={<Users className="h-6 w-6" />}
            title="Portail client"
            description="Vos clients accèdent à leur espace dédié pour uploader documents et valider les informations."
          />
          <FeatureCard
            icon={<Shield className="h-6 w-6" />}
            title="Audit trail"
            description="Traçabilité complète de toutes les actions. Qui a fait quoi et quand."
          />
        </div>
      </section>

      {/* Disclaimer */}
      <section className="border-t bg-muted/50 py-12">
        <div className="container">
          <div className="mx-auto max-w-3xl rounded-lg border bg-card p-6 text-center">
            <h3 className="font-semibold">Important</h3>
            <p className="mt-2 text-sm text-muted-foreground">
              E-Invoicing Migration Copilot est un outil d&apos;aide à la
              préparation et à la migration. Ce n&apos;est pas une Plateforme de
              Dématérialisation Partenaire (PDP). Les validations fournies sont
              indicatives et ne garantissent pas la conformité réglementaire. La
              responsabilité finale incombe à l&apos;utilisateur.
            </p>
          </div>
        </div>
      </section>

      {/* Pricing preview */}
      <section className="container py-24">
        <h2 className="text-center text-3xl font-bold">
          Tarifs simples et transparents
        </h2>
        <p className="mx-auto mt-4 max-w-2xl text-center text-muted-foreground">
          Choisissez le plan adapté à la taille de votre cabinet
        </p>

        <div className="mt-16 grid gap-8 md:grid-cols-3">
          <PricingCard
            name="Starter"
            price="49"
            description="Pour les petits cabinets"
            features={[
              "30 dossiers actifs/mois",
              "3 utilisateurs",
              "Export UBL & Factur-X",
              "1 connecteur PDP",
            ]}
          />
          <PricingCard
            name="Pro"
            price="149"
            description="Pour les cabinets en croissance"
            features={[
              "150 dossiers actifs/mois",
              "10 utilisateurs",
              "Exports illimités",
              "5 connecteurs PDP",
              "Règles avancées",
              "Support prioritaire",
            ]}
            highlighted
          />
          <PricingCard
            name="Unlimited"
            price="Sur devis"
            description="Pour les grands cabinets"
            features={[
              "Dossiers illimités",
              "Utilisateurs illimités",
              "White-label",
              "SSO",
              "Support dédié",
            ]}
          />
        </div>
      </section>

      {/* CTA */}
      <section className="border-t bg-primary py-16 text-primary-foreground">
        <div className="container text-center">
          <h2 className="text-3xl font-bold">
            Prêt à préparer la migration ?
          </h2>
          <p className="mx-auto mt-4 max-w-xl opacity-90">
            Rejoignez les cabinets qui anticipent la réforme de la facturation
            électronique.
          </p>
          <div className="mt-8">
            <Link href="/signup">
              <Button size="lg" variant="secondary" className="gap-2">
                Commencer gratuitement
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Timeline / Calendar */}
      <section className="container py-24">
        <h2 className="text-center text-3xl font-bold">
          Calendrier de la réforme (indicatif)
        </h2>
        <p className="mx-auto mt-4 max-w-2xl text-center text-muted-foreground">
          Anticipez les échéances de la facturation électronique obligatoire
        </p>

        <div className="mt-16 grid gap-6 md:grid-cols-3">
          <TimelineCard
            date="Septembre 2024"
            title="Grandes entreprises"
            description="Obligation de réception des factures électroniques pour les grandes entreprises (GE)."
            status="current"
          />
          <TimelineCard
            date="Septembre 2025"
            title="ETI & GE - Émission"
            description="Obligation d'émission pour les ETI et grandes entreprises."
            status="upcoming"
          />
          <TimelineCard
            date="Septembre 2026"
            title="PME & Micro"
            description="Obligation d'émission pour toutes les PME et micro-entreprises."
            status="future"
          />
        </div>

        <p className="mt-8 text-center text-sm text-muted-foreground">
          * Ces dates sont fournies à titre indicatif. Consultez{" "}
          <a
            href="https://www.economie.gouv.fr/cedef/facturation-electronique"
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary hover:underline"
          >
            les sources officielles
          </a>{" "}
          pour les informations à jour.
        </p>
      </section>

      {/* How it works */}
      <section className="border-t bg-muted/30 py-24">
        <div className="container">
          <h2 className="text-center text-3xl font-bold">
            Comment ça fonctionne ?
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-center text-muted-foreground">
            Préparez vos clients en 4 étapes simples
          </p>

          <div className="mt-16 grid gap-8 md:grid-cols-2 lg:grid-cols-4">
            <StepCard
              step={1}
              icon={<Upload className="h-6 w-6" />}
              title="Importez"
              description="Importez vos factures depuis CSV, Excel ou votre logiciel comptable"
            />
            <StepCard
              step={2}
              icon={<CheckCircle2 className="h-6 w-6" />}
              title="Validez"
              description="Notre moteur détecte les erreurs et suggère les corrections"
            />
            <StepCard
              step={3}
              icon={<Download className="h-6 w-6" />}
              title="Exportez"
              description="Générez vos fichiers UBL 2.1 ou Factur-X conformes"
            />
            <StepCard
              step={4}
              icon={<BarChart3 className="h-6 w-6" />}
              title="Suivez"
              description="Pilotez l'avancement de tous vos dossiers en temps réel"
            />
          </div>
        </div>
      </section>

      {/* Stats / Social proof */}
      <section className="container py-24">
        <div className="grid gap-8 md:grid-cols-4 text-center">
          <StatCard value="500+" label="Cabinets utilisateurs" />
          <StatCard value="15 000+" label="Dossiers traités" />
          <StatCard value="98%" label="Taux de validation" />
          <StatCard value="4.8/5" label="Satisfaction client" />
        </div>
      </section>

      {/* FAQ Section */}
      <section className="border-t bg-muted/30 py-24" id="faq">
        <div className="container">
          <h2 className="text-center text-3xl font-bold">
            Questions fréquentes
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-center text-muted-foreground">
            Tout ce que vous devez savoir sur la facturation électronique
          </p>

          <div className="mx-auto mt-12 max-w-3xl">
            <Accordion type="single" collapsible className="w-full">
              {faqs.map((faq, index) => (
                <AccordionItem key={index} value={`item-${index}`}>
                  <AccordionTrigger className="text-left">
                    {faq.question}
                  </AccordionTrigger>
                  <AccordionContent className="text-muted-foreground">
                    {faq.answer}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </div>
        </div>

        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
        />
      </section>

      {/* Footer */}
      <footer className="border-t py-12">
        <div className="container">
          <div className="grid gap-8 md:grid-cols-4">
            <div>
              <div className="flex items-center gap-2">
                <FileText className="h-5 w-5 text-primary" />
                <span className="font-semibold">E-Invoicing Migration Copilot</span>
              </div>
              <p className="mt-4 text-sm text-muted-foreground">
                La solution de préparation à la facturation électronique pour les
                cabinets comptables et PME françaises.
              </p>
            </div>
            <div>
              <h4 className="font-semibold">Produit</h4>
              <nav className="mt-4 flex flex-col gap-2 text-sm text-muted-foreground">
                <Link href="#features" className="hover:text-foreground">
                  Fonctionnalités
                </Link>
                <Link href="#pricing" className="hover:text-foreground">
                  Tarifs
                </Link>
                <Link href="#faq" className="hover:text-foreground">
                  FAQ
                </Link>
                <Link href="/changelog" className="hover:text-foreground">
                  Changelog
                </Link>
              </nav>
            </div>
            <div>
              <h4 className="font-semibold">Ressources</h4>
              <nav className="mt-4 flex flex-col gap-2 text-sm text-muted-foreground">
                <Link href="/blog" className="hover:text-foreground">
                  Blog
                </Link>
                <Link href="/resources/guide-facturation-electronique" className="hover:text-foreground">
                  Guide facturation électronique
                </Link>
                <Link href="/resources/calendrier-reforme" className="hover:text-foreground">
                  Calendrier réforme
                </Link>
                <Link href="/api-docs" className="hover:text-foreground">
                  Documentation API
                </Link>
              </nav>
            </div>
            <div>
              <h4 className="font-semibold">Légal</h4>
              <nav className="mt-4 flex flex-col gap-2 text-sm text-muted-foreground">
                <Link href="/legal/privacy" className="hover:text-foreground">
                  Confidentialité
                </Link>
                <Link href="/legal/terms" className="hover:text-foreground">
                  CGU
                </Link>
                <Link href="/legal/mentions" className="hover:text-foreground">
                  Mentions légales
                </Link>
                <Link href="/legal/cookies" className="hover:text-foreground">
                  Cookies
                </Link>
              </nav>
            </div>
          </div>
          <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t pt-8 md:flex-row">
            <p className="text-sm text-muted-foreground">
              © {new Date().getFullYear()} E-Invoicing Migration Copilot. Tous
              droits réservés.
            </p>
            <div className="flex gap-4">
              <a
                href="https://twitter.com/einvoicingcopilot"
                target="_blank"
                rel="noopener noreferrer"
                className="text-muted-foreground hover:text-foreground"
                aria-label="Twitter"
              >
                <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                </svg>
              </a>
              <a
                href="https://linkedin.com/company/einvoicingcopilot"
                target="_blank"
                rel="noopener noreferrer"
                className="text-muted-foreground hover:text-foreground"
                aria-label="LinkedIn"
              >
                <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
                </svg>
              </a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}

function FeatureCard({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="rounded-lg border bg-card p-6">
      <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10 text-primary">
        {icon}
      </div>
      <h3 className="mt-4 font-semibold">{title}</h3>
      <p className="mt-2 text-sm text-muted-foreground">{description}</p>
    </div>
  );
}

function PricingCard({
  name,
  price,
  description,
  features,
  highlighted = false,
}: {
  name: string;
  price: string;
  description: string;
  features: string[];
  highlighted?: boolean;
}) {
  return (
    <div
      className={`rounded-lg border p-6 ${
        highlighted
          ? "border-primary bg-primary/5 ring-2 ring-primary"
          : "bg-card"
      }`}
    >
      {highlighted && (
        <span className="mb-4 inline-block rounded-full bg-primary px-3 py-1 text-xs font-medium text-primary-foreground">
          Populaire
        </span>
      )}
      <h3 className="text-xl font-bold">{name}</h3>
      <p className="mt-1 text-sm text-muted-foreground">{description}</p>
      <div className="mt-4">
        <span className="text-4xl font-bold">
          {price === "Sur devis" ? "" : price + "€"}
        </span>
        {price !== "Sur devis" && (
          <span className="text-muted-foreground">/mois</span>
        )}
        {price === "Sur devis" && (
          <span className="text-2xl font-bold">{price}</span>
        )}
      </div>
      <ul className="mt-6 space-y-3">
        {features.map((feature) => (
          <li key={feature} className="flex items-center gap-2 text-sm">
            <CheckCircle2 className="h-4 w-4 text-primary" />
            {feature}
          </li>
        ))}
      </ul>
      <Link href="/signup" className="mt-6 block">
        <Button className="w-full" variant={highlighted ? "default" : "outline"}>
          Commencer
        </Button>
      </Link>
    </div>
  );
}

function TimelineCard({
  date,
  title,
  description,
  status,
}: {
  date: string;
  title: string;
  description: string;
  status: "current" | "upcoming" | "future";
}) {
  const statusStyles = {
    current: "border-green-500 bg-green-50 dark:bg-green-950",
    upcoming: "border-yellow-500 bg-yellow-50 dark:bg-yellow-950",
    future: "border-muted bg-card",
  };

  const badgeStyles = {
    current: "bg-green-500 text-white",
    upcoming: "bg-yellow-500 text-white",
    future: "bg-muted text-muted-foreground",
  };

  const badgeText = {
    current: "En cours",
    upcoming: "Prochaine échéance",
    future: "À venir",
  };

  return (
    <div className={`rounded-lg border-2 p-6 ${statusStyles[status]}`}>
      <span
        className={`inline-block rounded-full px-3 py-1 text-xs font-medium ${badgeStyles[status]}`}
      >
        {badgeText[status]}
      </span>
      <div className="mt-4 flex items-center gap-2 text-sm text-muted-foreground">
        <Calendar className="h-4 w-4" />
        {date}
      </div>
      <h3 className="mt-2 font-semibold">{title}</h3>
      <p className="mt-2 text-sm text-muted-foreground">{description}</p>
    </div>
  );
}

function StepCard({
  step,
  icon,
  title,
  description,
}: {
  step: number;
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="relative rounded-lg border bg-card p-6 text-center">
      <div className="absolute -top-4 left-1/2 -translate-x-1/2 flex h-8 w-8 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">
        {step}
      </div>
      <div className="mt-4 flex justify-center text-primary">{icon}</div>
      <h3 className="mt-4 font-semibold">{title}</h3>
      <p className="mt-2 text-sm text-muted-foreground">{description}</p>
    </div>
  );
}

function StatCard({ value, label }: { value: string; label: string }) {
  return (
    <div>
      <p className="text-4xl font-bold text-primary">{value}</p>
      <p className="mt-2 text-muted-foreground">{label}</p>
    </div>
  );
}

const faqs = [
  {
    question: "Qu'est-ce que la facturation électronique obligatoire ?",
    answer:
      "À partir de 2024-2026, toutes les entreprises françaises assujetties à la TVA devront émettre et recevoir leurs factures au format électronique structuré (UBL, CII/Factur-X). Cette réforme vise à lutter contre la fraude à la TVA et à simplifier les démarches administratives.",
  },
  {
    question: "E-Invoicing Migration Copilot est-il une PDP ?",
    answer:
      "Non, E-Invoicing Migration Copilot n'est pas une Plateforme de Dématérialisation Partenaire (PDP). C'est un outil de préparation qui vous aide à valider vos données, générer des fichiers conformes (UBL, Factur-X) et accompagner vos clients vers la facturation électronique. L'envoi final se fait via une PDP de votre choix.",
  },
  {
    question: "Quels formats d'export sont supportés ?",
    answer:
      "Nous supportons les deux formats standards : UBL 2.1 (Universal Business Language) et Factur-X/CII (Cross-Industry Invoice). Ces formats sont ceux reconnus par l'administration française et les PDP agréées.",
  },
  {
    question: "Les validations garantissent-elles la conformité ?",
    answer:
      "Non, les validations que nous fournissons sont indicatives et basées sur les règles connues (SIREN/SIRET, TVA, montants, etc.). Elles ne garantissent pas la conformité réglementaire finale. La responsabilité incombe toujours à l'émetteur de la facture.",
  },
  {
    question: "Puis-je l'utiliser pour mes clients en tant que cabinet comptable ?",
    answer:
      "Absolument ! E-Invoicing Migration Copilot est conçu pour les cabinets comptables avec une gestion multi-clients. Vous pouvez gérer tous vos dossiers depuis un tableau de bord centralisé, inviter vos clients sur leur portail dédié, et suivre l'avancement de chaque migration.",
  },
  {
    question: "Comment fonctionne le portail client ?",
    answer:
      "Chaque client peut accéder à un portail dédié où il peut uploader des documents, valider ses informations (SIREN, coordonnées), consulter l'avancement de sa préparation et télécharger les exports générés. Vous gardez le contrôle total sur les accès.",
  },
  {
    question: "Quelles sont les échéances de la réforme ?",
    answer:
      "Le calendrier indicatif prévoit : septembre 2024 pour la réception obligatoire (GE), septembre 2025 pour l'émission obligatoire (ETI et GE), et septembre 2026 pour l'émission obligatoire (PME et micro-entreprises). Ces dates peuvent évoluer.",
  },
  {
    question: "Y a-t-il un essai gratuit ?",
    answer:
      "Oui, nous offrons 7 jours d'essai gratuit sans engagement et sans carte bancaire. Vous avez accès à toutes les fonctionnalités pour tester la solution avec vos données réelles.",
  },
];
