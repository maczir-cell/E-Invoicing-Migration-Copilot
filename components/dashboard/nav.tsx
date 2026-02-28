"use client";

import {
  Building2,
  CreditCard,
  FileText,
  FolderOpen,
  Home,
  Import,
  Link2,
  Settings,
  Upload,
  Users,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";

interface NavItem {
  title: string;
  href: string;
  icon: React.ReactNode;
  roles?: string[];
}

const navItems: NavItem[] = [
  {
    title: "Vue d'ensemble",
    href: "/dashboard/overview",
    icon: <Home className="h-4 w-4" />,
  },
  {
    title: "Clients",
    href: "/dashboard/clients",
    icon: <Building2 className="h-4 w-4" />,
  },
  {
    title: "Dossiers",
    href: "/dashboard/dossiers",
    icon: <FolderOpen className="h-4 w-4" />,
  },
  {
    title: "Imports",
    href: "/dashboard/imports",
    icon: <Import className="h-4 w-4" />,
  },
  {
    title: "Exports",
    href: "/dashboard/exports",
    icon: <Upload className="h-4 w-4" />,
  },
  {
    title: "Connecteurs",
    href: "/dashboard/connectors",
    icon: <Link2 className="h-4 w-4" />,
    roles: ["owner", "admin"],
  },
  {
    title: "Équipe",
    href: "/dashboard/team",
    icon: <Users className="h-4 w-4" />,
    roles: ["owner", "admin"],
  },
  {
    title: "Facturation",
    href: "/dashboard/billing",
    icon: <CreditCard className="h-4 w-4" />,
    roles: ["owner"],
  },
  {
    title: "Paramètres",
    href: "/dashboard/settings",
    icon: <Settings className="h-4 w-4" />,
  },
];

interface DashboardNavProps {
  orgName: string;
  userRole: string;
}

export function DashboardNav({ orgName, userRole }: DashboardNavProps) {
  const pathname = usePathname();

  const filteredNavItems = navItems.filter(
    (item) => !item.roles || item.roles.includes(userRole)
  );

  return (
    <aside className="fixed left-0 top-0 z-40 h-screen w-64 border-r bg-card">
      <div className="flex h-full flex-col">
        {/* Logo */}
        <div className="flex h-16 items-center gap-2 border-b px-6">
          <FileText className="h-6 w-6 text-primary" />
          <div className="flex flex-col">
            <span className="text-sm font-semibold">E-Invoicing</span>
            <span className="text-xs text-muted-foreground">
              Migration Copilot
            </span>
          </div>
        </div>

        {/* Organization */}
        <div className="border-b p-4">
          <div className="flex items-center gap-2 rounded-lg bg-muted p-2">
            <Building2 className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm font-medium truncate">{orgName}</span>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto p-4">
          <ul className="space-y-1">
            {filteredNavItems.map((item) => {
              const isActive = pathname === item.href || pathname.startsWith(item.href + "/");
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className={cn(
                      "flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors",
                      isActive
                        ? "bg-primary text-primary-foreground"
                        : "text-muted-foreground hover:bg-muted hover:text-foreground"
                    )}
                  >
                    {item.icon}
                    {item.title}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        {/* Footer */}
        <div className="border-t p-4">
          <p className="text-xs text-muted-foreground text-center">
            Outil d&apos;aide à la migration
          </p>
          <p className="text-xs text-muted-foreground text-center mt-1">
            Non-PDP • Non garanti
          </p>
        </div>
      </div>
    </aside>
  );
}
