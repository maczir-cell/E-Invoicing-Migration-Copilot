# E-Invoicing Migration Copilot

**Plateforme SaaS B2B pour la préparation et migration vers la facturation électronique en France**

> ⚠️ **Important**: Ce produit est un outil d'aide à la préparation. Il ne constitue pas une Plateforme de Dématérialisation Partenaire (PDP) et ne garantit pas la conformité réglementaire. La responsabilité finale incombe à l'utilisateur.

## Fonctionnalités

- 📊 **Cockpit multi-dossiers** : Gérez tous vos clients depuis un tableau de bord centralisé
- ✅ **Checklists & Tâches** : Suivez la préparation de chaque dossier avec des checklists personnalisables
- 🔍 **Pré-validation factures** : Détectez les erreurs avant envoi avec des règles extensibles
- 📄 **Export UBL & Factur-X** : Générez des fichiers conformes aux standards
- 🔗 **Connecteurs PDP** : Architecture prête pour l'intégration avec des PDP tierces
- 👥 **Portail client** : Vos clients peuvent uploader documents et valider informations
- 📝 **Audit trail** : Traçabilité complète de toutes les actions

## Stack Technique

- **Frontend**: Next.js 14 (App Router) + TypeScript + Tailwind CSS + shadcn/ui
- **Backend**: Supabase (Auth + PostgreSQL + Storage)
- **Paiements**: Stripe Billing
- **Emails**: Resend (fallback nodemailer)
- **Validation**: Zod
- **i18n**: next-intl (FR/EN)
- **Tests**: Vitest + Playwright

## Prérequis

- Node.js 18+
- Un compte Supabase (local ou cloud)
- Un compte Stripe (mode test)
- Un compte Resend (optionnel)

## Installation

### 1. Cloner le repository

```bash
git clone https://github.com/your-org/e-invoicing-migration-copilot.git
cd e-invoicing-migration-copilot
```

### 2. Installer les dépendances

```bash
npm install
```

### 3. Configuration des variables d'environnement

```bash
cp .env.example .env.local
```

Éditez `.env.local` avec vos valeurs :

```env
# Supabase (obligatoire)
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key

# Stripe (optionnel - mode stub si non configuré)
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...

# Resend (optionnel - mode stub si non configuré)
RESEND_API_KEY=re_...
RESEND_FROM_EMAIL=noreply@yourdomain.com

# Sécurité
CRON_SECRET=your-random-secret-32-chars
```

### 4. Setup Supabase

#### Option A : Supabase Cloud

1. Créez un projet sur [supabase.com](https://supabase.com)
2. Allez dans SQL Editor
3. Exécutez les migrations :
   ```sql
   -- Copier le contenu de migrations/001_initial_schema.sql
   ```
4. Créez les buckets Storage :
   - `documents` (privé)
   - `exports` (privé)
5. Exécutez les policies Storage :
   ```sql
   -- Copier le contenu de migrations/002_storage_buckets.sql
   ```

#### Option B : Supabase Local (développement)

```bash
# Installer Supabase CLI
npm install -g supabase

# Démarrer Supabase local
supabase start

# Appliquer les migrations
supabase db push
```

### 5. Setup Stripe (optionnel)

1. Créez un compte sur [stripe.com](https://stripe.com)
2. Allez dans Test Mode
3. Créez 3 produits avec prix mensuel/annuel :
   - Starter (€49/mois)
   - Pro (€149/mois)
   - Unlimited (sur devis)
4. Copiez les Price IDs dans `.env.local`
5. Configurez le webhook local :
   ```bash
   stripe listen --forward-to localhost:3000/api/stripe/webhook
   ```

### 6. Lancer l'application

```bash
# Mode développement
npm run dev

# Lancer les jobs (dans un autre terminal)
npm run jobs:dev
```

L'application est accessible sur [http://localhost:3000](http://localhost:3000)

## Structure du projet

```
├── app/                    # Next.js App Router
│   ├── (auth)/            # Pages authentification
│   ├── (dashboard)/       # Dashboard principal
│   ├── api/               # API Routes
│   └── portal/            # Portail client
├── components/            # Composants React
│   ├── dashboard/         # Composants dashboard
│   └── ui/                # shadcn/ui components
├── lib/                   # Bibliothèques partagées
│   ├── supabase/          # Client Supabase
│   ├── stripe/            # Client Stripe
│   ├── email/             # Client Email
│   └── config.ts          # Configuration
├── server/                # Logique serveur
│   ├── validation/        # Moteur de validation
│   ├── import/            # Parsers CSV/JSON
│   ├── export/            # Générateurs UBL/Factur-X
│   └── connectors/        # Connecteurs PDP
├── jobs/                  # Jobs cron
├── migrations/            # Migrations SQL
├── tests/                 # Tests
│   ├── unit/              # Tests unitaires
│   ├── integration/       # Tests intégration
│   └── e2e/               # Tests E2E Playwright
├── i18n/                  # Traductions FR/EN
└── docs/                  # Documentation
```

## Tests

```bash
# Tests unitaires
npm run test

# Tests avec watch
npm run test:watch

# Tests avec coverage
npm run test:coverage

# Tests E2E
npm run test:e2e
```

## Déploiement

### Vercel

1. Connectez votre repository à Vercel
2. Configurez les variables d'environnement
3. Ajoutez les Cron Jobs dans `vercel.json` :
   ```json
   {
     "crons": [
       {
         "path": "/api/cron/reminders",
         "schedule": "0 9 * * *"
       },
       {
         "path": "/api/cron/usage",
         "schedule": "0 0 1 * *"
       }
     ]
   }
   ```

### Configuration Stripe Production

1. Activez le mode Production sur Stripe
2. Créez les produits/prix en production
3. Mettez à jour les variables d'environnement
4. Configurez le webhook vers votre URL de production

## Plans et Limites

| Feature | Starter | Pro | Unlimited |
|---------|---------|-----|-----------|
| Dossiers actifs | 30/mois | 150/mois | Illimité |
| Utilisateurs | 3 | 10 | Illimité |
| Exports | 100/mois | Illimité | Illimité |
| Connecteurs PDP | 1 | 5 | Illimité |
| Support | Email | Prioritaire | Dédié |

## Calendrier Réglementaire (Indicatif)

> Ces dates sont fournies à titre indicatif. Consultez les sources officielles.

- **Sept. 2024** : Grandes entreprises - Réception obligatoire
- **Sept. 2025** : ETI et GE - Émission obligatoire
- **Sept. 2026** : PME et micro-entreprises - Émission obligatoire

## Troubleshooting

### L'application ne démarre pas

1. Vérifiez que Node.js 18+ est installé
2. Vérifiez les variables d'environnement Supabase
3. L'app démarre en mode stub si Stripe/Resend non configurés

### Erreurs de connexion Supabase

1. Vérifiez l'URL et les clés Supabase
2. Vérifiez que les migrations ont été appliquées
3. Vérifiez les politiques RLS

### Webhooks Stripe ne fonctionnent pas

1. Vérifiez le secret du webhook
2. En local, utilisez `stripe listen --forward-to ...`
3. Vérifiez les logs dans Stripe Dashboard

### Emails non envoyés

1. Vérifiez la clé API Resend
2. Vérifiez le domaine expéditeur
3. En dev, utilisez MailHog : `docker run -p 1025:1025 -p 8025:8025 mailhog/mailhog`

## Licence

Propriétaire - Tous droits réservés