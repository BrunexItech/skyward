"use client";

import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { LoginCard } from "@/components/ui/LoginCard";
import { useAuth } from "@/lib/auth";

export default function StaffLoginPage() {
  const { login } = useAuth();
  const router = useRouter();

  return (
    <LoginCard
      title="Staff Sign In"
      subtitle="Sign in with your Skyward Airlines staff account"
      onSubmit={async (email, password) => {
        await login(email, password);
        toast.success("Welcome back");
        router.replace("/dashboard");
      }}
      footer={
        <p style={{ textAlign: "center", color: "var(--sw-muted)", fontSize: "0.8rem", marginTop: "1.25rem" }}>
          Super admin?{" "}
          <a href="/admin/login" style={{ color: "var(--sw-red)", fontWeight: 600 }}>
            Sign in here
          </a>
        </p>
      }
    />
  );
}
