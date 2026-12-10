"use client";

import { LayoutDashboard, Users, Shield, Mail, Activity, Settings } from "lucide-react";
import { useRequireAuth, useAuth } from "@/lib/auth";
import { AppShell, type SidebarItem } from "@/components/layout/Sidebar";

const ITEMS: SidebarItem[] = [
  { href: "/dashboard", label: "Back to Dashboard", icon: LayoutDashboard },
  { href: "/admin/users", label: "Users", icon: Users },
  { href: "/admin/roles", label: "Roles & Permissions", icon: Shield },
  { href: "/admin/invites", label: "Invites", icon: Mail },
  { href: "/admin/activity", label: "Activity", icon: Activity },
  { href: "/admin/settings", label: "Settings", icon: Settings },
];

export default function AdminPortalLayout({ children }: { children: React.ReactNode }) {
  const { user, loading } = useRequireAuth("admin:*", "/admin/login");
  const { logout } = useAuth();

  if (loading || !user) return null;

  return (
    <AppShell items={ITEMS} user={{ name: user.name, roleLabel: "Super Admin" }} onSignOut={logout}>
      {children}
    </AppShell>
  );
}
