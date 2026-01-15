"use client";

import {
  Plus,
  MoreVertical,
  Mail,
  Shield,
  UserCircle,
  Clock,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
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
  DropdownMenuSeparator,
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

type Role = "owner" | "admin" | "staff" | "client_viewer";

export default function TeamPage() {
  const t = useTranslations("dashboard");
  const [isInviting, setIsInviting] = useState(false);

  // Mock data
  const members = [
    {
      id: "1",
      name: "Jean Dupont",
      email: "jean.dupont@cabinet.fr",
      role: "owner" as Role,
      status: "active",
      joinedAt: "2024-01-01T00:00:00Z",
    },
    {
      id: "2",
      name: "Marie Martin",
      email: "marie.martin@cabinet.fr",
      role: "admin" as Role,
      status: "active",
      joinedAt: "2024-01-15T00:00:00Z",
    },
    {
      id: "3",
      name: "Pierre Bernard",
      email: "pierre.bernard@cabinet.fr",
      role: "staff" as Role,
      status: "active",
      joinedAt: "2024-02-01T00:00:00Z",
    },
    {
      id: "4",
      name: "Sophie Dubois",
      email: "sophie.dubois@client.fr",
      role: "client_viewer" as Role,
      status: "invited",
      joinedAt: "2024-03-01T00:00:00Z",
    },
  ];

  const getRoleBadge = (role: Role) => {
    const variants: Record<Role, { variant: "default" | "secondary" | "outline"; label: string }> = {
      owner: { variant: "default", label: t("team.roles.owner") },
      admin: { variant: "secondary", label: t("team.roles.admin") },
      staff: { variant: "outline", label: t("team.roles.staff") },
      client_viewer: { variant: "outline", label: t("team.roles.clientViewer") },
    };
    const { variant, label } = variants[role];
    return <Badge variant={variant}>{label}</Badge>;
  };

  const getStatusBadge = (status: string) => {
    if (status === "invited") {
      return (
        <Badge variant="secondary" className="bg-yellow-100 text-yellow-800">
          <Clock className="mr-1 h-3 w-3" />
          {t("team.status.invited")}
        </Badge>
      );
    }
    return null;
  };

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">{t("team.title")}</h1>
          <p className="text-muted-foreground">{t("team.description")}</p>
        </div>

        <Dialog open={isInviting} onOpenChange={setIsInviting}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              {t("team.inviteMember")}
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>{t("team.inviteTitle")}</DialogTitle>
            </DialogHeader>
            <form className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email">{t("team.form.email")}</Label>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  placeholder="collaborateur@cabinet.fr"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="name">{t("team.form.name")}</Label>
                <Input
                  id="name"
                  name="name"
                  placeholder={t("team.form.namePlaceholder")}
                />
              </div>

              <div className="space-y-2">
                <Label>{t("team.form.role")}</Label>
                <Select name="role" defaultValue="staff">
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="admin">
                      <div className="flex items-center gap-2">
                        <Shield className="h-4 w-4" />
                        {t("team.roles.admin")}
                      </div>
                    </SelectItem>
                    <SelectItem value="staff">
                      <div className="flex items-center gap-2">
                        <UserCircle className="h-4 w-4" />
                        {t("team.roles.staff")}
                      </div>
                    </SelectItem>
                    <SelectItem value="client_viewer">
                      <div className="flex items-center gap-2">
                        <UserCircle className="h-4 w-4" />
                        {t("team.roles.clientViewer")}
                      </div>
                    </SelectItem>
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">
                  {t("team.form.roleDescription")}
                </p>
              </div>

              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsInviting(false)}
                >
                  {t("common.cancel")}
                </Button>
                <Button type="submit">
                  <Mail className="mr-2 h-4 w-4" />
                  {t("team.sendInvite")}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              {t("team.stats.total")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{members.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              {t("team.stats.active")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {members.filter((m) => m.status === "active").length}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              {t("team.stats.pending")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {members.filter((m) => m.status === "invited").length}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              {t("team.stats.limit")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {members.length} / 3
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{t("team.members")}</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t("team.table.member")}</TableHead>
                <TableHead>{t("team.table.role")}</TableHead>
                <TableHead>{t("team.table.status")}</TableHead>
                <TableHead>{t("team.table.joined")}</TableHead>
                <TableHead></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {members.map((member) => (
                <TableRow key={member.id}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <Avatar>
                        <AvatarFallback>{getInitials(member.name)}</AvatarFallback>
                      </Avatar>
                      <div>
                        <div className="font-medium">{member.name}</div>
                        <div className="text-sm text-muted-foreground">
                          {member.email}
                        </div>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>{getRoleBadge(member.role)}</TableCell>
                  <TableCell>{getStatusBadge(member.status)}</TableCell>
                  <TableCell className="text-muted-foreground">
                    {new Date(member.joinedAt).toLocaleDateString()}
                  </TableCell>
                  <TableCell>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          disabled={member.role === "owner"}
                        >
                          <MoreVertical className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem>
                          {t("team.actions.changeRole")}
                        </DropdownMenuItem>
                        {member.status === "invited" && (
                          <DropdownMenuItem>
                            {t("team.actions.resendInvite")}
                          </DropdownMenuItem>
                        )}
                        <DropdownMenuSeparator />
                        <DropdownMenuItem className="text-destructive">
                          {t("team.actions.remove")}
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t("team.rolesExplained")}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Shield className="h-5 w-5 text-primary" />
                <span className="font-medium">{t("team.roles.owner")}</span>
              </div>
              <p className="text-sm text-muted-foreground">
                {t("team.roleDescriptions.owner")}
              </p>
            </div>
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Shield className="h-5 w-5 text-blue-500" />
                <span className="font-medium">{t("team.roles.admin")}</span>
              </div>
              <p className="text-sm text-muted-foreground">
                {t("team.roleDescriptions.admin")}
              </p>
            </div>
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <UserCircle className="h-5 w-5 text-green-500" />
                <span className="font-medium">{t("team.roles.staff")}</span>
              </div>
              <p className="text-sm text-muted-foreground">
                {t("team.roleDescriptions.staff")}
              </p>
            </div>
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <UserCircle className="h-5 w-5 text-gray-500" />
                <span className="font-medium">{t("team.roles.clientViewer")}</span>
              </div>
              <p className="text-sm text-muted-foreground">
                {t("team.roleDescriptions.clientViewer")}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
