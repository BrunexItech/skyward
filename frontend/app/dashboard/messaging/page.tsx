"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function MessagingIndexPage() {
  const router = useRouter();
  useEffect(() => {
    router.replace("/dashboard/messaging/whatsapp");
  }, [router]);
  return null;
}
