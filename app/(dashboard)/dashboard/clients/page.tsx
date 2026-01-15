"use client";

import { Plus, Search, MoreVertical, Building2, Mail, Phone } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";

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

import { createClientRecord } from "@/app/actions/client";

export default function ClientsPage() {
  const t = useTranslations("dashboard");
  const [isCreating, setIsCreating] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  // Mock data - would be fetched from server
  const clients = [
    {
      id: "1",
      name: "ACME Corporation",
      siren: "123456789",
      siret: "12345678901234",
      email: "contact@acme.fr",
      contactName: "Jean Dupont",
      dossierCount: 3,
    },
    {
      id: "2",
      name: "Tech Solutions SAS",
      siren: "987654321",
      siret: "98765432109876",
      email: "info@techsolutions.fr",
      contactName: "Marie Martin",
      dossierCount: 1,
    },
  ];

  const filteredClients = clients.filter(
    (client) =>
      client.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      client.siren?.includes(searchQuery) ||
      client.siret?.includes(searchQuery)
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">{t("clients.title")}</h1>
          <p className="text-muted-foreground">{t("clients.description")}</p>
        </div>

        <Dialog open={isCreating} onOpenChange={setIsCreating}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              {t("clients.addClient")}
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>{t("clients.newClient")}</DialogTitle>
            </DialogHeader>
            <form
              action={async (formData) => {
                formData.append("organisation_id", "current-org-id");
                await createClientRecord(formData);
                setIsCreating(false);
              }}
              className="space-y-4"
            >
              <div className="space-y-2">
                <Label htmlFor="name">{t("clients.form.name")}</Label>
                <Input id="name" name="name" required />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="siren">SIREN</Label>
                  <Input id="siren" name="siren" maxLength={9} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="siret">SIRET</Label>
                  <Input id="siret" name="siret" maxLength={14} />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="vat_number">{t("clients.form.vatNumber")}</Label>
                <Input id="vat_number" name="vat_number" placeholder="FR12345678901" />
              </div>

              <div className="space-y-2">
                <Label htmlFor="email">{t("clients.form.email")}</Label>
                <Input id="email" name="email" type="email" />
              </div>

              <div className="space-y-2">
                <Label htmlFor="address">{t("clients.form.address")}</Label>
                <Input id="address" name="address" />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="contact_name">{t("clients.form.contactName")}</Label>
                  <Input id="contact_name" name="contact_name" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="contact_email">{t("clients.form.contactEmail")}</Label>
                  <Input id="contact_email" name="contact_email" type="email" />
                </div>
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
            placeholder={t("clients.search")}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {filteredClients.map((client) => (
          <Card key={client.id}>
            <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-2">
              <CardTitle className="text-lg font-medium">{client.name}</CardTitle>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="h-8 w-8">
                    <MoreVertical className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem>{t("clients.actions.edit")}</DropdownMenuItem>
                  <DropdownMenuItem>{t("clients.actions.viewDossiers")}</DropdownMenuItem>
                  <DropdownMenuItem>{t("clients.actions.invitePortal")}</DropdownMenuItem>
                  <DropdownMenuItem className="text-destructive">
                    {t("clients.actions.delete")}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Building2 className="h-4 w-4" />
                <span>SIREN: {client.siren}</span>
              </div>
              {client.email && (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Mail className="h-4 w-4" />
                  <span>{client.email}</span>
                </div>
              )}
              {client.contactName && (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Phone className="h-4 w-4" />
                  <span>{client.contactName}</span>
                </div>
              )}
              <div className="pt-2 border-t">
                <span className="text-sm font-medium">
                  {client.dossierCount} {t("clients.dossiers")}
                </span>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {filteredClients.length === 0 && (
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <Building2 className="h-12 w-12 text-muted-foreground mb-4" />
          <h3 className="text-lg font-medium">{t("clients.empty.title")}</h3>
          <p className="text-muted-foreground">{t("clients.empty.description")}</p>
        </div>
      )}
    </div>
  );
}
