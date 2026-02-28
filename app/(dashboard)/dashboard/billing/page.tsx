"use client";

import {
  CreditCard,
  Check,
  AlertTriangle,
  FileText,
  ExternalLink,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export default function BillingPage() {
  const t = useTranslations("dashboard");
  const [upgrading, setUpgrading] = useState(false);

  // Mock data
  const currentPlan = {
    name: "Starter",
    price: 29,
    interval: "month",
    status: "active",
    trialEndsAt: null,
    nextBillingDate: "2024-04-15",
  };

  const usage = {
    dossiers: { current: 12, limit: 30, percentage: 40 },
    users: { current: 2, limit: 3, percentage: 67 },
  };

  const plans = [
    {
      id: "starter",
      name: "Starter",
      price: 29,
      yearlyPrice: 290,
      features: [
        t("billing.plans.starter.feature1"),
        t("billing.plans.starter.feature2"),
        t("billing.plans.starter.feature3"),
        t("billing.plans.starter.feature4"),
      ],
      limits: { dossiers: 30, users: 3 },
      current: true,
    },
    {
      id: "pro",
      name: "Pro",
      price: 79,
      yearlyPrice: 790,
      features: [
        t("billing.plans.pro.feature1"),
        t("billing.plans.pro.feature2"),
        t("billing.plans.pro.feature3"),
        t("billing.plans.pro.feature4"),
        t("billing.plans.pro.feature5"),
      ],
      limits: { dossiers: 150, users: 10 },
      recommended: true,
    },
    {
      id: "unlimited",
      name: "Unlimited",
      price: 199,
      yearlyPrice: 1990,
      features: [
        t("billing.plans.unlimited.feature1"),
        t("billing.plans.unlimited.feature2"),
        t("billing.plans.unlimited.feature3"),
        t("billing.plans.unlimited.feature4"),
        t("billing.plans.unlimited.feature5"),
        t("billing.plans.unlimited.feature6"),
      ],
      limits: { dossiers: Infinity, users: Infinity },
    },
  ];

  const invoices = [
    {
      id: "inv_001",
      date: "2024-03-15",
      amount: 29.0,
      status: "paid",
    },
    {
      id: "inv_002",
      date: "2024-02-15",
      amount: 29.0,
      status: "paid",
    },
    {
      id: "inv_003",
      date: "2024-01-15",
      amount: 29.0,
      status: "paid",
    },
  ];

  const handleUpgrade = async (planId: string) => {
    setUpgrading(true);
    try {
      const response = await fetch("/api/stripe/create-checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planId }),
      });

      const { url } = await response.json();
      if (url) {
        window.location.href = url;
      }
    } catch {
      alert(t("billing.error"));
    } finally {
      setUpgrading(false);
    }
  };

  const handleManageBilling = async () => {
    try {
      const response = await fetch("/api/stripe/create-portal", {
        method: "POST",
      });

      const { url } = await response.json();
      if (url) {
        window.location.href = url;
      }
    } catch {
      alert(t("billing.error"));
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">{t("billing.title")}</h1>
        <p className="text-muted-foreground">{t("billing.description")}</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>{t("billing.currentPlan")}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-2xl font-bold">{currentPlan.name}</p>
                <p className="text-muted-foreground">
                  {currentPlan.price}€ / {t("common.month")}
                </p>
              </div>
              <Badge
                variant={currentPlan.status === "active" ? "default" : "secondary"}
              >
                {currentPlan.status === "active"
                  ? t("billing.status.active")
                  : t("billing.status.trial")}
              </Badge>
            </div>
            <div className="text-sm text-muted-foreground">
              {t("billing.nextBilling")}: {currentPlan.nextBillingDate}
            </div>
          </CardContent>
          <CardFooter>
            <Button variant="outline" className="w-full" onClick={handleManageBilling}>
              <CreditCard className="mr-2 h-4 w-4" />
              {t("billing.manageBilling")}
            </Button>
          </CardFooter>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>{t("billing.usage")}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>{t("billing.dossiers")}</span>
                <span className="font-medium">
                  {usage.dossiers.current} / {usage.dossiers.limit}
                </span>
              </div>
              <Progress value={usage.dossiers.percentage} className="h-2" />
              {usage.dossiers.percentage >= 80 && (
                <p className="text-xs text-yellow-600 flex items-center gap-1">
                  <AlertTriangle className="h-3 w-3" />
                  {t("billing.usageWarning")}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>{t("billing.users")}</span>
                <span className="font-medium">
                  {usage.users.current} / {usage.users.limit}
                </span>
              </div>
              <Progress value={usage.users.percentage} className="h-2" />
              {usage.users.percentage >= 80 && (
                <p className="text-xs text-yellow-600 flex items-center gap-1">
                  <AlertTriangle className="h-3 w-3" />
                  {t("billing.usageWarning")}
                </p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      <div>
        <h2 className="text-xl font-semibold mb-4">{t("billing.availablePlans")}</h2>
        <div className="grid gap-6 md:grid-cols-3">
          {plans.map((plan) => (
            <Card
              key={plan.id}
              className={plan.recommended ? "border-primary shadow-md" : ""}
            >
              {plan.recommended && (
                <div className="bg-primary text-primary-foreground text-center py-1 text-sm font-medium">
                  {t("billing.recommended")}
                </div>
              )}
              <CardHeader>
                <CardTitle>{plan.name}</CardTitle>
                <CardDescription>
                  <span className="text-3xl font-bold">{plan.price}€</span>
                  <span className="text-muted-foreground">
                    {" "}
                    / {t("common.month")}
                  </span>
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2">
                  {plan.features.map((feature, index) => (
                    <li key={index} className="flex items-start gap-2 text-sm">
                      <Check className="h-4 w-4 text-green-600 mt-0.5 shrink-0" />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
              <CardFooter>
                {plan.current ? (
                  <Button variant="outline" className="w-full" disabled>
                    {t("billing.currentPlanButton")}
                  </Button>
                ) : (
                  <Button
                    className="w-full"
                    variant={plan.recommended ? "default" : "outline"}
                    onClick={() => handleUpgrade(plan.id)}
                    disabled={upgrading}
                  >
                    {upgrading ? t("common.loading") : t("billing.upgrade")}
                  </Button>
                )}
              </CardFooter>
            </Card>
          ))}
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{t("billing.invoiceHistory")}</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t("billing.invoiceTable.date")}</TableHead>
                <TableHead>{t("billing.invoiceTable.invoice")}</TableHead>
                <TableHead>{t("billing.invoiceTable.amount")}</TableHead>
                <TableHead>{t("billing.invoiceTable.status")}</TableHead>
                <TableHead></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {invoices.map((invoice) => (
                <TableRow key={invoice.id}>
                  <TableCell>
                    {new Date(invoice.date).toLocaleDateString()}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <FileText className="h-4 w-4 text-muted-foreground" />
                      {invoice.id}
                    </div>
                  </TableCell>
                  <TableCell>
                    {invoice.amount.toLocaleString("fr-FR", {
                      style: "currency",
                      currency: "EUR",
                    })}
                  </TableCell>
                  <TableCell>
                    <Badge variant="default">{t("billing.invoiceStatus.paid")}</Badge>
                  </TableCell>
                  <TableCell>
                    <Button variant="ghost" size="sm">
                      <ExternalLink className="h-4 w-4 mr-1" />
                      {t("billing.download")}
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
