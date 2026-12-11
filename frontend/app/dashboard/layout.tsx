"use client";

import { useQuery } from "@tanstack/react-query";
import { LayoutDashboard, Contact, Megaphone, Mail, MessageCircle, BookUser, ShieldCheck } from "lucide-react";
import { useRequireAuth, useAuth } from "@/lib/auth";
import { AppShell, type SidebarItem } from "@/components/layout/Sidebar";
import { crmApi } from "@/lib/api";

const ROLE_LABELS: Record<string, string> = {
  super_admin: "Super Admin", crm_agent: "CRM Agent", social_manager: "Social Media Manager",
  email_manager: "Marketing Manager", viewer: "Viewer",
};

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user, loading } = useRequireAuth();
  const { logout, has } = useAuth();
  const { data: leadSummary } = useQuery({
    queryKey: ["social-leads-summary"], queryFn: crmApi.socialLeadsSummary, enabled: !!user,
  });

  if (loading || !user) return null;

  const items: SidebarItem[] = [
    { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
    { href: "/dashboard/crm", label: "CRM", icon: Contact, badge: leadSummary?.new },
  ];
  if (has("social:read")) {
    items.push({ href: "/dashboard/social", label: "Social", icon: Megaphone });
  }
  if (has("email:write")) {
    items.push({ href: "/dashboard/email", label: "Email", icon: Mail });
  }
  if (has("messaging:read")) {
    items.push({ href: "/dashboard/messaging", label: "Messaging", icon: MessageCircle });
    items.push({ href: "/dashboard/phonebook", label: "Phone Book", icon: BookUser });
  }
  if (has("admin:*")) {
    items.push({ href: "/admin/users", label: "Admin", icon: ShieldCheck });
  }

  return (
    <AppShell
      items={items}
      user={{ name: user.name, roleLabel: ROLE_LABELS[user.role_slug] || user.role_name }}
      onSignOut={logout}
    >
      {children}
    </AppShell>
  );
}
