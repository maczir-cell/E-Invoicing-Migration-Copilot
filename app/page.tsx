import { ArrowRight, CheckCircle2, FileText, Shield, Users } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";

export default function LandingPage() {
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

      {/* Footer */}
      <footer className="border-t py-12">
        <div className="container">
          <div className="flex flex-col items-center justify-between gap-4 md:flex-row">
            <div className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-primary" />
              <span className="font-semibold">E-Invoicing Migration Copilot</span>
            </div>
            <nav className="flex gap-6 text-sm text-muted-foreground">
              <Link href="/legal/privacy" className="hover:text-foreground">
                Confidentialité
              </Link>
              <Link href="/legal/terms" className="hover:text-foreground">
                CGU
              </Link>
              <Link href="/legal/mentions" className="hover:text-foreground">
                Mentions légales
              </Link>
            </nav>
          </div>
          <p className="mt-8 text-center text-sm text-muted-foreground">
            © {new Date().getFullYear()} E-Invoicing Migration Copilot. Tous
            droits réservés.
          </p>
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
