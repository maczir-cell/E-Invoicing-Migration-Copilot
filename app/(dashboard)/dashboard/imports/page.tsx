"use client";

import {
  Upload,
  FileSpreadsheet,
  CheckCircle,
  AlertCircle,
  Clock,
  Download,
  Trash2,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { useCallback, useState } from "react";
import { useDropzone } from "react-dropzone";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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

export default function ImportsPage() {
  const t = useTranslations("dashboard");
  const [selectedDossier, setSelectedDossier] = useState<string>("");
  const [uploading, setUploading] = useState(false);

  // Mock data
  const dossiers = [
    { id: "1", name: "FY2024 Migration - ACME Corporation" },
    { id: "2", name: "Q1 2024 Invoices - Tech Solutions SAS" },
  ];

  const imports = [
    {
      id: "1",
      fileName: "invoices_january_2024.csv",
      dossierName: "FY2024 Migration",
      rowCount: 56,
      validCount: 52,
      errorCount: 3,
      warningCount: 1,
      status: "completed",
      createdAt: "2024-01-15T10:30:00Z",
    },
    {
      id: "2",
      fileName: "invoices_february_2024.csv",
      dossierName: "FY2024 Migration",
      rowCount: 48,
      validCount: 48,
      errorCount: 0,
      warningCount: 0,
      status: "completed",
      createdAt: "2024-02-15T14:20:00Z",
    },
    {
      id: "3",
      fileName: "q1_invoices.csv",
      dossierName: "Q1 2024 Invoices",
      rowCount: 45,
      validCount: 45,
      errorCount: 0,
      warningCount: 0,
      status: "completed",
      createdAt: "2024-03-20T09:15:00Z",
    },
  ];

  const onDrop = useCallback(
    async (acceptedFiles: File[]) => {
      if (!selectedDossier) {
        alert(t("imports.selectDossierFirst"));
        return;
      }

      setUploading(true);
      try {
        for (const file of acceptedFiles) {
          const formData = new FormData();
          formData.append("file", file);
          formData.append("dossier_id", selectedDossier);
          formData.append("organisation_id", "current-org-id");

          const response = await fetch("/api/import/csv", {
            method: "POST",
            body: formData,
          });

          if (!response.ok) {
            throw new Error("Import failed");
          }
        }
      } catch {
        alert(t("imports.error"));
      } finally {
        setUploading(false);
      }
    },
    [selectedDossier, t]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      "text/csv": [".csv"],
      "application/vnd.ms-excel": [".xls"],
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": [
        ".xlsx",
      ],
    },
    maxFiles: 5,
    disabled: !selectedDossier || uploading,
  });

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "completed":
        return (
          <Badge variant="default" className="bg-green-600">
            {t("imports.status.completed")}
          </Badge>
        );
      case "processing":
        return <Badge variant="secondary">{t("imports.status.processing")}</Badge>;
      case "failed":
        return <Badge variant="destructive">{t("imports.status.failed")}</Badge>;
      default:
        return null;
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">{t("imports.title")}</h1>
        <p className="text-muted-foreground">{t("imports.description")}</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>{t("imports.uploadNew")}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">
                {t("imports.selectDossier")}
              </label>
              <Select value={selectedDossier} onValueChange={setSelectedDossier}>
                <SelectTrigger>
                  <SelectValue placeholder={t("imports.chooseDossier")} />
                </SelectTrigger>
                <SelectContent>
                  {dossiers.map((dossier) => (
                    <SelectItem key={dossier.id} value={dossier.id}>
                      {dossier.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div
              {...getRootProps()}
              className={`
                border-2 border-dashed rounded-lg p-8 text-center transition-colors cursor-pointer
                ${isDragActive ? "border-primary bg-primary/5" : "border-muted-foreground/25"}
                ${!selectedDossier ? "opacity-50 cursor-not-allowed" : "hover:border-primary"}
              `}
            >
              <input {...getInputProps()} />
              <Upload className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
              {uploading ? (
                <p className="text-muted-foreground">{t("imports.uploading")}</p>
              ) : isDragActive ? (
                <p className="text-primary">{t("imports.dropHere")}</p>
              ) : (
                <>
                  <p className="font-medium">{t("imports.dragDrop")}</p>
                  <p className="text-sm text-muted-foreground mt-1">
                    {t("imports.supportedFormats")}
                  </p>
                </>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t("imports.csvFormat")}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-muted-foreground">
              {t("imports.csvFormatDescription")}
            </p>
            <div className="space-y-2">
              <p className="text-sm font-medium">{t("imports.requiredColumns")}:</p>
              <ul className="text-sm text-muted-foreground space-y-1">
                <li>• invoice_number</li>
                <li>• invoice_date</li>
                <li>• supplier_name</li>
                <li>• supplier_siren</li>
                <li>• customer_name</li>
                <li>• total_ht</li>
                <li>• total_tva</li>
                <li>• total_ttc</li>
              </ul>
            </div>
            <Button variant="outline" className="w-full">
              <Download className="mr-2 h-4 w-4" />
              {t("imports.downloadTemplate")}
            </Button>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{t("imports.history")}</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t("imports.table.fileName")}</TableHead>
                <TableHead>{t("imports.table.dossier")}</TableHead>
                <TableHead>{t("imports.table.rows")}</TableHead>
                <TableHead>{t("imports.table.validation")}</TableHead>
                <TableHead>{t("imports.table.status")}</TableHead>
                <TableHead>{t("imports.table.date")}</TableHead>
                <TableHead></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {imports.map((imp) => (
                <TableRow key={imp.id}>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <FileSpreadsheet className="h-4 w-4 text-muted-foreground" />
                      <span className="font-medium">{imp.fileName}</span>
                    </div>
                  </TableCell>
                  <TableCell>{imp.dossierName}</TableCell>
                  <TableCell>{imp.rowCount}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-3 text-sm">
                      <span className="flex items-center gap-1 text-green-600">
                        <CheckCircle className="h-3 w-3" />
                        {imp.validCount}
                      </span>
                      {imp.errorCount > 0 && (
                        <span className="flex items-center gap-1 text-destructive">
                          <AlertCircle className="h-3 w-3" />
                          {imp.errorCount}
                        </span>
                      )}
                      {imp.warningCount > 0 && (
                        <span className="flex items-center gap-1 text-yellow-600">
                          <Clock className="h-3 w-3" />
                          {imp.warningCount}
                        </span>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>{getStatusBadge(imp.status)}</TableCell>
                  <TableCell className="text-muted-foreground">
                    {new Date(imp.createdAt).toLocaleDateString()}
                  </TableCell>
                  <TableCell>
                    <Button variant="ghost" size="icon" className="h-8 w-8">
                      <Trash2 className="h-4 w-4" />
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
