import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Inter } from "next/font/google";
import { Toaster } from "react-hot-toast";
import { Providers } from "@/lib/providers";
import "./globals.css";

const display = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
  variable: "--font-display",
  display: "swap",
});

const body = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-body",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Skyward Ops | Skyward Airlines",
  description: "Internal CRM, social media and marketing platform for Skyward Airlines",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <body>
        <Providers>
          {children}
          <Toaster position="top-right" toastOptions={{ style: { background: "var(--sw-card)", color: "#f5f7fa", border: "1px solid rgba(255,255,255,0.08)" } }} />
        </Providers>
      </body>
    </html>
  );
}
