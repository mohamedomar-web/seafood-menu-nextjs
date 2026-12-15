import React from "react";
import { redirect } from "next/navigation";
import { getAdminData } from "@/db/queries";
import { getAdminSession, isDefaultPasswordActive } from "@/lib/auth";
import { AdminDashboard } from "@/components/admin/AdminDashboard";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const session = await getAdminSession();
  if (!session) {
    redirect("/admin/login");
  }

  const [initialData, defaultPasswordWarning] = await Promise.all([
    getAdminData(),
    Promise.resolve(isDefaultPasswordActive()),
  ]);

  return (
    <AdminDashboard
      initialData={initialData}
      defaultPasswordWarning={defaultPasswordWarning}
    />
  );
}
