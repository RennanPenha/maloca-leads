import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster } from "@/components/ui/sonner";
import { Sidebar } from "@/components/sidebar";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Maloca Mail — Leads & Campanhas",
  description: "Plataforma interna da Maloca Games para disparo de e-mails.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR">
      <body
        className={`${inter.className} min-h-screen bg-background text-foreground flex`}
      >
        <TooltipProvider>
          <Sidebar />
          <main className="flex-1 overflow-auto ml-64 p-8 bg-background min-h-screen">
            {children}
          </main>
          <Toaster richColors theme="system" />
        </TooltipProvider>
      </body>
    </html>
  );
}
