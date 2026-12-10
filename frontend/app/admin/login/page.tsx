"use client";

import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { LoginCard } from "@/components/ui/LoginCard";
import { useAuth } from "@/lib/auth";

export default function AdminLoginPage() {
  const { login } = useAuth();
  const router = useRouter();

  return (
    <LoginCard
      title="Super Admin"
      subtitle="Platform administration: users, roles and access"
      onSubmit={async (email, password) => {
        const me = await login(email, password);
        if (!me.permissions.includes("admin:*")) {
          throw new Error("This account does not have super-admin access.");
        }
        toast.success("Welcome back, admin");
        router.replace("/admin/users");
      }}
    />
  );
}
