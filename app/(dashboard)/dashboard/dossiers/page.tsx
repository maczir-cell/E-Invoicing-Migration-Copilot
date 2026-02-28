"use client";

import {
  Plus,
  Search,
  MoreVertical,
  FolderOpen,
  FileText,
  CheckCircle,
  AlertCircle,
  Clock,
} from "lucide-react";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";

export default function DossiersPage() {
  const t = useTranslations("dashboard");
  const [isCreating, setIsCreating] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  // Mock data
  const dossiers = [
    {
      id: "1",
      name: "FY2024 Migration",
      clientName: "ACME Corporation",
      fiscalYear: 2024,
      status: "active",
      invoiceCount: 156,
      validCount: 142,
      errorCount: 8,
      warningCount: 6,
      progress: 91,
    },
    {
      id: "2",
      name: "Q1 2024 Invoices",
      clientName: "Tech Solutions SAS",
      fiscalYear: 2024,
      status: "active",
      invoiceCount: 45,
      validCount: 45,
      errorCount: 0,
      warningCount: 0,
      progress: 100,
    },
    {
      id: "3",
      name: "FY2023 Archive",
      clientName: "ACME Corporation",
      fiscalYear: 2023,
      status: "archived",
      invoiceCount: 312,
      validCount: 312,
      errorCount: 0,
      warningCount: 0,
      progress: 100,
    },
  ];

  const filteredDossiers = dossiers.filter((dossier) => {
    const matchesSearch =
      dossier.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      dossier.clientName.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus =
      statusFilter === "all" || dossier.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "active":
        return <Badge variant="default">{t("dossiers.status.active")}</Badge>;
      case "archived":
        return <Badge variant="secondary">{t("dossiers.status.archived")}</Badge>;
      case "completed":
        return <Badge variant="outline">{t("dossiers.status.completed")}</Badge>;
      default:
        return null;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">{t("dossiers.title")}</h1>
          <p className="text-muted-foreground">{t("dossiers.description")}</p>
        </div>

        <Dialog open={isCreating} onOpenChange={setIsCreating}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              {t("dossiers.addDossier")}
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>{t("dossiers.newDossier")}</DialogTitle>
            </DialogHeader>
            <form className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="client">{t("dossiers.form.client")}</Label>
                <Select name="client_id">
                  <SelectTrigger>
                    <SelectValue placeholder={t("dossiers.form.selectClient")} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1">ACME Corporation</SelectItem>
                    <SelectItem value="2">Tech Solutions SAS</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="name">{t("dossiers.form.name")}</Label>
                <Input id="name" name="name" required />
              </div>

              <div className="space-y-2">
                <Label htmlFor="fiscal_year">{t("dossiers.form.fiscalYear")}</Label>
                <Select name="fiscal_year" defaultValue="2024">
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="2024">2024</SelectItem>
                    <SelectItem value="2025">2025</SelectItem>
                    <SelectItem value="2026">2026</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsCreating(false)}
                >
                  {t("common.cancel")}
                </Button>
                <Button type="submit">{t("common.create")}</Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="flex items-center gap-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder={t("dossiers.search")}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder={t("dossiers.filterStatus")} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("dossiers.status.all")}</SelectItem>
            <SelectItem value="active">{t("dossiers.status.active")}</SelectItem>
            <SelectItem value="archived">{t("dossiers.status.archived")}</SelectItem>
            <SelectItem value="completed">{t("dossiers.status.completed")}</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {filteredDossiers.map((dossier) => (
          <Link key={dossier.id} href={`/dashboard/dossiers/${dossier.id}`}>
            <Card className="hover:border-primary/50 transition-colors cursor-pointer">
              <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-2">
                <div className="space-y-1">
                  <CardTitle className="text-lg font-medium">
                    {dossier.name}
                  </CardTitle>
                  <p className="text-sm text-muted-foreground">
                    {dossier.clientName}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {getStatusBadge(dossier.status)}
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        onClick={(e) => e.preventDefault()}
                      >
                        <MoreVertical className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem>{t("dossiers.actions.edit")}</DropdownMenuItem>
                      <DropdownMenuItem>{t("dossiers.actions.import")}</DropdownMenuItem>
                      <DropdownMenuItem>{t("dossiers.actions.export")}</DropdownMenuItem>
                      <DropdownMenuItem>{t("dossiers.actions.archive")}</DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center gap-4 text-sm">
                  <div className="flex items-center gap-1">
                    <FileText className="h-4 w-4 text-muted-foreground" />
                    <span>{dossier.invoiceCount}</span>
                  </div>
                  <div className="flex items-center gap-1 text-green-600">
                    <CheckCircle className="h-4 w-4" />
                    <span>{dossier.validCount}</span>
                  </div>
                  {dossier.errorCount > 0 && (
                    <div className="flex items-center gap-1 text-destructive">
                      <AlertCircle className="h-4 w-4" />
                      <span>{dossier.errorCount}</span>
                    </div>
                  )}
                  {dossier.warningCount > 0 && (
                    <div className="flex items-center gap-1 text-yellow-600">
                      <Clock className="h-4 w-4" />
                      <span>{dossier.warningCount}</span>
                    </div>
                  )}
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">
                      {t("dossiers.progress")}
                    </span>
                    <span className="font-medium">{dossier.progress}%</span>
                  </div>
                  <Progress value={dossier.progress} className="h-2" />
                </div>

                <div className="text-xs text-muted-foreground">
                  {t("dossiers.fiscalYear")}: {dossier.fiscalYear}
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      {filteredDossiers.length === 0 && (
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <FolderOpen className="h-12 w-12 text-muted-foreground mb-4" />
          <h3 className="text-lg font-medium">{t("dossiers.empty.title")}</h3>
          <p className="text-muted-foreground">{t("dossiers.empty.description")}</p>
        </div>
      )}
    </div>
  );
}
