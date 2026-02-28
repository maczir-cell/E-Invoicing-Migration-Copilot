import { redirect } from "next/navigation";

import { DashboardNav } from "@/components/dashboard/nav";
import { DashboardHeader } from "@/components/dashboard/header";
import { createClient } from "@/lib/supabase/server";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  // Get user's organization and membership
  const { data: membership } = await supabase
    .from("memberships")
    .select(`
      *,
      organisation:organisations(*)
    `)
    .eq("user_id", user.id)
    .single();

  // If no organization, redirect to onboarding
  if (!membership) {
    redirect("/onboarding");
  }

  return (
    <div className="flex min-h-screen">
      <DashboardNav
        orgName={membership.organisation?.name || "Organisation"}
        userRole={membership.role}
      />
      <div className="flex flex-1 flex-col pl-64">
        <DashboardHeader
          user={user}
          organisation={membership.organisation}
        />
        <main className="flex-1 p-6">{children}</main>
      </div>
    </div>
  );
}
