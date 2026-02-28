import { AlertTriangle, CheckCircle2, FileText, FolderOpen, Users } from "lucide-react";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/server";
import Link from "next/link";

export default async function DashboardOverviewPage() {
  const supabase = createClient();

  // Get current user and their organization
  const { data: { user } } = await supabase.auth.getUser();

  const { data: membership } = await supabase
    .from("memberships")
    .select("organisation_id, organisation:organisations(*)")
    .eq("user_id", user?.id || "")
    .single();

  const orgId = membership?.organisation_id;

  // Fetch stats in parallel
  const [
    { count: clientCount },
    { count: dossierCount },
    { data: dossiersRed },
    { data: orgDossiers },
  ] = await Promise.all([
    supabase.from("clients").select("*", { count: "exact", head: true }).eq("organisation_id", orgId || ""),
    supabase.from("dossiers").select("*", { count: "exact", head: true }).eq("organisation_id", orgId || ""),
    supabase.from("dossiers").select("id, name, readiness_status").eq("organisation_id", orgId || "").eq("readiness_status", "red").limit(5),
    supabase.from("dossiers").select("id").eq("organisation_id", orgId || ""),
  ]);

  // Fetch pending tasks count
  const dossierIds = orgDossiers?.map(d => d.id) || [];
  const { count: pendingTasks } = dossierIds.length > 0
    ? await supabase.from("tasks").select("*", { count: "exact", head: true })
        .eq("status", "open")
        .in("dossier_id", dossierIds)
    : { count: 0 };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold">Tableau de bord</h1>
        <p className="text-muted-foreground">
          Vue d&apos;ensemble de votre activité
        </p>
      </div>

      {/* Stats cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatsCard
          title="Clients"
          value={clientCount || 0}
          icon={<Users className="h-4 w-4 text-muted-foreground" />}
          href="/dashboard/clients"
        />
        <StatsCard
          title="Dossiers"
          value={dossierCount || 0}
          icon={<FolderOpen className="h-4 w-4 text-muted-foreground" />}
          href="/dashboard/dossiers"
        />
        <StatsCard
          title="Tâches en attente"
          value={pendingTasks || 0}
          icon={<FileText className="h-4 w-4 text-muted-foreground" />}
        />
        <StatsCard
          title="Dossiers critiques"
          value={dossiersRed?.length || 0}
          icon={<AlertTriangle className="h-4 w-4 text-destructive" />}
          variant={dossiersRed && dossiersRed.length > 0 ? "destructive" : "default"}
        />
      </div>

      {/* Actions rapides et dossiers critiques */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Quick actions */}
        <Card>
          <CardHeader>
            <CardTitle>Actions rapides</CardTitle>
            <CardDescription>
              Les actions les plus fréquentes
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-2">
            <Link href="/dashboard/clients/new">
              <Button variant="outline" className="w-full justify-start">
                <Users className="mr-2 h-4 w-4" />
                Nouveau client
              </Button>
            </Link>
            <Link href="/dashboard/dossiers/new">
              <Button variant="outline" className="w-full justify-start">
                <FolderOpen className="mr-2 h-4 w-4" />
                Nouveau dossier
              </Button>
            </Link>
            <Link href="/dashboard/imports/new">
              <Button variant="outline" className="w-full justify-start">
                <FileText className="mr-2 h-4 w-4" />
                Importer des factures
              </Button>
            </Link>
          </CardContent>
        </Card>

        {/* Critical dossiers */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-destructive" />
              Dossiers nécessitant une action
            </CardTitle>
            <CardDescription>
              Dossiers avec statut rouge
            </CardDescription>
          </CardHeader>
          <CardContent>
            {dossiersRed && dossiersRed.length > 0 ? (
              <ul className="space-y-2">
                {dossiersRed.map((dossier) => (
                  <li key={dossier.id}>
                    <Link
                      href={`/dashboard/dossiers/${dossier.id}`}
                      className="flex items-center justify-between rounded-lg border p-3 hover:bg-muted"
                    >
                      <span>{dossier.name}</span>
                      <span className="status-red rounded px-2 py-1 text-xs">
                        Action requise
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="flex flex-col items-center justify-center py-8 text-center">
                <CheckCircle2 className="h-12 w-12 text-green-500" />
                <p className="mt-2 text-muted-foreground">
                  Aucun dossier critique
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Disclaimer */}
      <Card className="border-amber-200 bg-amber-50 dark:border-amber-900 dark:bg-amber-950">
        <CardHeader>
          <CardTitle className="text-sm font-medium">Important</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Cet outil est une aide à la préparation de la migration vers la
            facturation électronique. Il ne constitue pas une Plateforme de
            Dématérialisation Partenaire (PDP) et ne garantit pas la conformité
            réglementaire. La responsabilité finale incombe à l&apos;utilisateur.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

function StatsCard({
  title,
  value,
  icon,
  href,
  variant = "default",
}: {
  title: string;
  value: number;
  icon: React.ReactNode;
  href?: string;
  variant?: "default" | "destructive";
}) {
  const content = (
    <Card className={variant === "destructive" ? "border-destructive" : ""}>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
        {icon}
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">{value}</div>
      </CardContent>
    </Card>
  );

  if (href) {
    return <Link href={href}>{content}</Link>;
  }

  return content;
}
