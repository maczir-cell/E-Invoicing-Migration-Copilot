"use client";

import { Save, Building2, Globe, Bell, Shield, Link2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export default function SettingsPage() {
  const t = useTranslations("dashboard");
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    // Simulate save
    await new Promise((resolve) => setTimeout(resolve, 1000));
    setSaving(false);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">{t("settings.title")}</h1>
        <p className="text-muted-foreground">{t("settings.description")}</p>
      </div>

      <Tabs defaultValue="organisation">
        <TabsList>
          <TabsTrigger value="organisation">
            <Building2 className="mr-2 h-4 w-4" />
            {t("settings.tabs.organisation")}
          </TabsTrigger>
          <TabsTrigger value="preferences">
            <Globe className="mr-2 h-4 w-4" />
            {t("settings.tabs.preferences")}
          </TabsTrigger>
          <TabsTrigger value="notifications">
            <Bell className="mr-2 h-4 w-4" />
            {t("settings.tabs.notifications")}
          </TabsTrigger>
          <TabsTrigger value="connectors">
            <Link2 className="mr-2 h-4 w-4" />
            {t("settings.tabs.connectors")}
          </TabsTrigger>
          <TabsTrigger value="security">
            <Shield className="mr-2 h-4 w-4" />
            {t("settings.tabs.security")}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="organisation" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>{t("settings.organisation.title")}</CardTitle>
              <CardDescription>
                {t("settings.organisation.description")}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="org-name">{t("settings.organisation.name")}</Label>
                <Input id="org-name" defaultValue="Cabinet Comptable Example" />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="siren">SIREN</Label>
                  <Input id="siren" defaultValue="123456789" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="siret">SIRET</Label>
                  <Input id="siret" defaultValue="12345678901234" />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="vat">
                  {t("settings.organisation.vatNumber")}
                </Label>
                <Input id="vat" defaultValue="FR12345678901" />
              </div>

              <div className="space-y-2">
                <Label htmlFor="address">{t("settings.organisation.address")}</Label>
                <Input
                  id="address"
                  defaultValue="123 Rue de la Comptabilité, 75001 Paris"
                />
              </div>

              <Button onClick={handleSave} disabled={saving}>
                <Save className="mr-2 h-4 w-4" />
                {saving ? t("common.saving") : t("common.save")}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="preferences" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>{t("settings.preferences.title")}</CardTitle>
              <CardDescription>
                {t("settings.preferences.description")}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>{t("settings.preferences.language")}</Label>
                <Select defaultValue="fr">
                  <SelectTrigger className="w-[200px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="fr">Français</SelectItem>
                    <SelectItem value="en">English</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>{t("settings.preferences.timezone")}</Label>
                <Select defaultValue="Europe/Paris">
                  <SelectTrigger className="w-[200px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Europe/Paris">Europe/Paris</SelectItem>
                    <SelectItem value="Europe/London">Europe/London</SelectItem>
                    <SelectItem value="America/New_York">America/New_York</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>{t("settings.preferences.dateFormat")}</Label>
                <Select defaultValue="dd/mm/yyyy">
                  <SelectTrigger className="w-[200px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="dd/mm/yyyy">DD/MM/YYYY</SelectItem>
                    <SelectItem value="mm/dd/yyyy">MM/DD/YYYY</SelectItem>
                    <SelectItem value="yyyy-mm-dd">YYYY-MM-DD</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>{t("settings.preferences.defaultExportFormat")}</Label>
                <Select defaultValue="ubl">
                  <SelectTrigger className="w-[200px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ubl">UBL 2.1</SelectItem>
                    <SelectItem value="facturx">Factur-X</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <Button onClick={handleSave} disabled={saving}>
                <Save className="mr-2 h-4 w-4" />
                {saving ? t("common.saving") : t("common.save")}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="notifications" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>{t("settings.notifications.title")}</CardTitle>
              <CardDescription>
                {t("settings.notifications.description")}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>{t("settings.notifications.importComplete")}</Label>
                  <p className="text-sm text-muted-foreground">
                    {t("settings.notifications.importCompleteDescription")}
                  </p>
                </div>
                <Switch defaultChecked />
              </div>

              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>{t("settings.notifications.validationErrors")}</Label>
                  <p className="text-sm text-muted-foreground">
                    {t("settings.notifications.validationErrorsDescription")}
                  </p>
                </div>
                <Switch defaultChecked />
              </div>

              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>{t("settings.notifications.transmissionStatus")}</Label>
                  <p className="text-sm text-muted-foreground">
                    {t("settings.notifications.transmissionStatusDescription")}
                  </p>
                </div>
                <Switch defaultChecked />
              </div>

              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>{t("settings.notifications.deadlineReminders")}</Label>
                  <p className="text-sm text-muted-foreground">
                    {t("settings.notifications.deadlineRemindersDescription")}
                  </p>
                </div>
                <Switch defaultChecked />
              </div>

              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>{t("settings.notifications.billingAlerts")}</Label>
                  <p className="text-sm text-muted-foreground">
                    {t("settings.notifications.billingAlertsDescription")}
                  </p>
                </div>
                <Switch defaultChecked />
              </div>

              <Button onClick={handleSave} disabled={saving}>
                <Save className="mr-2 h-4 w-4" />
                {saving ? t("common.saving") : t("common.save")}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="connectors" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>{t("settings.connectors.title")}</CardTitle>
              <CardDescription>
                {t("settings.connectors.description")}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="rounded-lg border p-4 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-medium">FileDrop (SFTP)</h4>
                    <p className="text-sm text-muted-foreground">
                      {t("settings.connectors.fileDropDescription")}
                    </p>
                  </div>
                  <Switch />
                </div>
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label>{t("settings.connectors.host")}</Label>
                    <Input placeholder="sftp.example.com" />
                  </div>
                  <div className="space-y-2">
                    <Label>{t("settings.connectors.port")}</Label>
                    <Input placeholder="22" />
                  </div>
                  <div className="space-y-2">
                    <Label>{t("settings.connectors.username")}</Label>
                    <Input placeholder="username" />
                  </div>
                  <div className="space-y-2">
                    <Label>{t("settings.connectors.password")}</Label>
                    <Input type="password" placeholder="••••••••" />
                  </div>
                </div>
              </div>

              <div className="rounded-lg border p-4 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-medium">API Connector</h4>
                    <p className="text-sm text-muted-foreground">
                      {t("settings.connectors.apiDescription")}
                    </p>
                  </div>
                  <Switch />
                </div>
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label>{t("settings.connectors.apiUrl")}</Label>
                    <Input placeholder="https://api.pdp.example.com" />
                  </div>
                  <div className="space-y-2">
                    <Label>{t("settings.connectors.apiKey")}</Label>
                    <Input type="password" placeholder="••••••••" />
                  </div>
                </div>
              </div>

              <Button onClick={handleSave} disabled={saving}>
                <Save className="mr-2 h-4 w-4" />
                {saving ? t("common.saving") : t("common.save")}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="security" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>{t("settings.security.title")}</CardTitle>
              <CardDescription>
                {t("settings.security.description")}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>{t("settings.security.twoFactor")}</Label>
                  <p className="text-sm text-muted-foreground">
                    {t("settings.security.twoFactorDescription")}
                  </p>
                </div>
                <Button variant="outline">
                  {t("settings.security.enable")}
                </Button>
              </div>

              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>{t("settings.security.sessionTimeout")}</Label>
                  <p className="text-sm text-muted-foreground">
                    {t("settings.security.sessionTimeoutDescription")}
                  </p>
                </div>
                <Select defaultValue="24">
                  <SelectTrigger className="w-[120px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1">1 {t("common.hour")}</SelectItem>
                    <SelectItem value="8">8 {t("common.hours")}</SelectItem>
                    <SelectItem value="24">24 {t("common.hours")}</SelectItem>
                    <SelectItem value="168">7 {t("common.days")}</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>{t("settings.security.auditLog")}</Label>
                  <p className="text-sm text-muted-foreground">
                    {t("settings.security.auditLogDescription")}
                  </p>
                </div>
                <Button variant="outline">
                  {t("settings.security.viewLogs")}
                </Button>
              </div>

              <Button onClick={handleSave} disabled={saving}>
                <Save className="mr-2 h-4 w-4" />
                {saving ? t("common.saving") : t("common.save")}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
