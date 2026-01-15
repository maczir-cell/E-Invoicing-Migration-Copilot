"use client";

import {
  Download,
  FileText,
  FileCode,
  Send,
  CheckCircle,
  Clock,
  AlertCircle,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export default function ExportsPage() {
  const t = useTranslations("dashboard");
  const [selectedDossier, setSelectedDossier] = useState<string>("");
  const [selectedFormat, setSelectedFormat] = useState<string>("ubl");
  const [selectedInvoices, setSelectedInvoices] = useState<string[]>([]);
  const [exporting, setExporting] = useState(false);

  // Mock data
  const dossiers = [
    { id: "1", name: "FY2024 Migration - ACME Corporation" },
    { id: "2", name: "Q1 2024 Invoices - Tech Solutions SAS" },
  ];

  const invoices = [
    {
      id: "1",
      invoiceNumber: "INV-2024-001",
      supplierName: "ACME Corporation",
      customerName: "Client A",
      totalTTC: 1200.0,
      status: "valid",
      exported: false,
    },
    {
      id: "2",
      invoiceNumber: "INV-2024-002",
      supplierName: "ACME Corporation",
      customerName: "Client B",
      totalTTC: 3500.0,
      status: "valid",
      exported: true,
    },
    {
      id: "3",
      invoiceNumber: "INV-2024-003",
      supplierName: "ACME Corporation",
      customerName: "Client C",
      totalTTC: 890.0,
      status: "warning",
      exported: false,
    },
  ];

  const exports = [
    {
      id: "1",
      fileName: "INV-2024-002_ubl.xml",
      format: "ubl",
      invoiceCount: 1,
      status: "completed",
      transmissionStatus: "transmitted",
      createdAt: "2024-02-15T14:30:00Z",
    },
    {
      id: "2",
      fileName: "batch_export_jan.zip",
      format: "facturx",
      invoiceCount: 15,
      status: "completed",
      transmissionStatus: "pending",
      createdAt: "2024-01-31T16:45:00Z",
    },
  ];

  const handleExport = async () => {
    if (selectedInvoices.length === 0 || !selectedDossier) return;

    setExporting(true);
    try {
      const endpoint =
        selectedFormat === "ubl" ? "/api/export/ubl" : "/api/export/facturx";

      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          invoiceIds: selectedInvoices,
          dossierId: selectedDossier,
          organisationId: "current-org-id",
        }),
      });

      if (!response.ok) {
        throw new Error("Export failed");
      }

      setSelectedInvoices([]);
    } catch {
      alert(t("exports.error"));
    } finally {
      setExporting(false);
    }
  };

  const toggleInvoice = (id: string) => {
    setSelectedInvoices((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const toggleAll = () => {
    const validInvoices = invoices
      .filter((i) => i.status === "valid")
      .map((i) => i.id);
    if (selectedInvoices.length === validInvoices.length) {
      setSelectedInvoices([]);
    } else {
      setSelectedInvoices(validInvoices);
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "valid":
        return <CheckCircle className="h-4 w-4 text-green-600" />;
      case "warning":
        return <Clock className="h-4 w-4 text-yellow-600" />;
      case "error":
        return <AlertCircle className="h-4 w-4 text-destructive" />;
      default:
        return null;
    }
  };

  const getTransmissionBadge = (status: string) => {
    switch (status) {
      case "transmitted":
        return <Badge variant="default">{t("exports.transmission.sent")}</Badge>;
      case "pending":
        return <Badge variant="secondary">{t("exports.transmission.pending")}</Badge>;
      case "failed":
        return <Badge variant="destructive">{t("exports.transmission.failed")}</Badge>;
      default:
        return null;
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">{t("exports.title")}</h1>
        <p className="text-muted-foreground">{t("exports.description")}</p>
      </div>

      <Tabs defaultValue="create">
        <TabsList>
          <TabsTrigger value="create">{t("exports.tabs.create")}</TabsTrigger>
          <TabsTrigger value="history">{t("exports.tabs.history")}</TabsTrigger>
        </TabsList>

        <TabsContent value="create" className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-4">
            <Card className="lg:col-span-3">
              <CardHeader>
                <CardTitle>{t("exports.selectInvoices")}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex gap-4">
                  <Select
                    value={selectedDossier}
                    onValueChange={setSelectedDossier}
                  >
                    <SelectTrigger className="w-[300px]">
                      <SelectValue placeholder={t("exports.chooseDossier")} />
                    </SelectTrigger>
                    <SelectContent>
                      {dossiers.map((dossier) => (
                        <SelectItem key={dossier.id} value={dossier.id}>
                          {dossier.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  <Select
                    value={selectedFormat}
                    onValueChange={setSelectedFormat}
                  >
                    <SelectTrigger className="w-[180px]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ubl">
                        <div className="flex items-center gap-2">
                          <FileCode className="h-4 w-4" />
                          UBL 2.1
                        </div>
                      </SelectItem>
                      <SelectItem value="facturx">
                        <div className="flex items-center gap-2">
                          <FileText className="h-4 w-4" />
                          Factur-X
                        </div>
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-[50px]">
                        <Checkbox
                          checked={
                            selectedInvoices.length ===
                            invoices.filter((i) => i.status === "valid").length
                          }
                          onCheckedChange={toggleAll}
                        />
                      </TableHead>
                      <TableHead>{t("exports.table.invoice")}</TableHead>
                      <TableHead>{t("exports.table.supplier")}</TableHead>
                      <TableHead>{t("exports.table.customer")}</TableHead>
                      <TableHead className="text-right">
                        {t("exports.table.amount")}
                      </TableHead>
                      <TableHead>{t("exports.table.status")}</TableHead>
                      <TableHead>{t("exports.table.exported")}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {invoices.map((invoice) => (
                      <TableRow key={invoice.id}>
                        <TableCell>
                          <Checkbox
                            checked={selectedInvoices.includes(invoice.id)}
                            onCheckedChange={() => toggleInvoice(invoice.id)}
                            disabled={invoice.status === "error"}
                          />
                        </TableCell>
                        <TableCell className="font-medium">
                          {invoice.invoiceNumber}
                        </TableCell>
                        <TableCell>{invoice.supplierName}</TableCell>
                        <TableCell>{invoice.customerName}</TableCell>
                        <TableCell className="text-right">
                          {invoice.totalTTC.toLocaleString("fr-FR", {
                            style: "currency",
                            currency: "EUR",
                          })}
                        </TableCell>
                        <TableCell>{getStatusIcon(invoice.status)}</TableCell>
                        <TableCell>
                          {invoice.exported && (
                            <Badge variant="outline">{t("exports.alreadyExported")}</Badge>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>{t("exports.exportOptions")}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <p className="text-sm font-medium">{t("exports.format")}</p>
                  <p className="text-sm text-muted-foreground">
                    {selectedFormat === "ubl"
                      ? t("exports.formatUblDescription")
                      : t("exports.formatFacturxDescription")}
                  </p>
                </div>

                <div className="space-y-2">
                  <p className="text-sm font-medium">{t("exports.selected")}</p>
                  <p className="text-2xl font-bold">
                    {selectedInvoices.length} {t("exports.invoices")}
                  </p>
                </div>

                <Button
                  className="w-full"
                  onClick={handleExport}
                  disabled={selectedInvoices.length === 0 || exporting}
                >
                  <Download className="mr-2 h-4 w-4" />
                  {exporting ? t("exports.exporting") : t("exports.exportNow")}
                </Button>

                <div className="pt-4 border-t">
                  <p className="text-xs text-muted-foreground">
                    {t("exports.disclaimer")}
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="history">
          <Card>
            <CardHeader>
              <CardTitle>{t("exports.historyTitle")}</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t("exports.historyTable.file")}</TableHead>
                    <TableHead>{t("exports.historyTable.format")}</TableHead>
                    <TableHead>{t("exports.historyTable.invoices")}</TableHead>
                    <TableHead>{t("exports.historyTable.transmission")}</TableHead>
                    <TableHead>{t("exports.historyTable.date")}</TableHead>
                    <TableHead></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {exports.map((exp) => (
                    <TableRow key={exp.id}>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          {exp.format === "ubl" ? (
                            <FileCode className="h-4 w-4 text-muted-foreground" />
                          ) : (
                            <FileText className="h-4 w-4 text-muted-foreground" />
                          )}
                          <span className="font-medium">{exp.fileName}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">
                          {exp.format.toUpperCase()}
                        </Badge>
                      </TableCell>
                      <TableCell>{exp.invoiceCount}</TableCell>
                      <TableCell>
                        {getTransmissionBadge(exp.transmissionStatus)}
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {new Date(exp.createdAt).toLocaleDateString()}
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-2">
                          <Button variant="ghost" size="icon" className="h-8 w-8">
                            <Download className="h-4 w-4" />
                          </Button>
                          {exp.transmissionStatus === "pending" && (
                            <Button variant="ghost" size="icon" className="h-8 w-8">
                              <Send className="h-4 w-4" />
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
