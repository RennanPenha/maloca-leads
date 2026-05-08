"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Users, Mail, Settings, LayoutDashboard, FileText, SendHorizontal } from "lucide-react";
import { cn } from "@/lib/utils";

const navigation = [
  { name: "Dashboard", href: "/", icon: LayoutDashboard },
  { name: "Leads", href: "/leads", icon: Users },
  { name: "Campanhas", href: "/campaigns", icon: SendHorizontal },
  { name: "Templates", href: "/templates", icon: FileText },
  { name: "Configurações", href: "/settings", icon: Settings },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <div
      className="flex h-full w-64 flex-col fixed inset-y-0 left-0 z-50"
      style={{
        background: "linear-gradient(180deg, oklch(0.08 0.03 50) 0%, oklch(0.12 0.05 52) 100%)",
        borderRight: "1px solid oklch(0.20 0.05 52)",
      }}
    >
      {/* Logo */}
      <div
        className="flex h-16 shrink-0 items-center px-5 gap-3"
        style={{ borderBottom: "1px solid oklch(0.18 0.05 52)" }}
      >
        <div
          className="h-9 w-9 rounded-xl flex items-center justify-center shrink-0 animate-glow-pulse"
          style={{ background: "linear-gradient(135deg, oklch(0.84 0.19 82), oklch(0.70 0.18 66))" }}
        >
          <Mail className="h-4.5 w-4.5" style={{ color: "oklch(0.12 0.04 52)" }} />
        </div>
        <div className="flex flex-col leading-tight">
          <span className="text-base font-bold text-amber-gradient">Maloca Mail</span>
          <span className="text-[10px] uppercase tracking-widest" style={{ color: "oklch(0.55 0.08 68)" }}>
            by Maloca Games
          </span>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex flex-1 flex-col overflow-y-auto px-3 py-5 gap-0.5">
        {navigation.map((item, i) => {
          const isActive =
            pathname === item.href ||
            (item.href !== "/" && pathname?.startsWith(`${item.href}/`));

          return (
            <Link
              key={item.name}
              href={item.href}
              className={cn(
                "group relative flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200",
                isActive
                  ? "text-amber-300"
                  : "text-neutral-400 hover:text-amber-200"
              )}
              style={
                isActive
                  ? {
                      background: "linear-gradient(90deg, oklch(0.82 0.19 80 / 0.18), oklch(0.82 0.19 80 / 0.06))",
                      boxShadow: "inset 2px 0 0 oklch(0.82 0.19 80 / 0.85)",
                      animationDelay: `${i * 50}ms`,
                    }
                  : { animationDelay: `${i * 50}ms` }
              }
            >
              <div
                className={cn(
                  "flex items-center justify-center h-8 w-8 rounded-lg shrink-0 transition-all duration-200",
                  isActive
                    ? "bg-amber-500/20"
                    : "bg-white/5 group-hover:bg-amber-500/10"
                )}
              >
                <item.icon
                  className={cn(
                    "h-4 w-4 transition-all duration-200",
                    isActive
                      ? "text-amber-400"
                      : "text-neutral-500 group-hover:text-amber-400"
                  )}
                />
              </div>

              <span
                className={cn(
                  "transition-transform duration-200",
                  !isActive && "group-hover:translate-x-0.5"
                )}
              >
                {item.name}
              </span>

              {isActive && (
                <span
                  className="ml-auto h-1.5 w-1.5 rounded-full bg-amber-400 shrink-0"
                  style={{ boxShadow: "0 0 6px oklch(0.82 0.19 80 / 0.9)" }}
                />
              )}
            </Link>
          );
        })}
      </nav>

      {/* Footer */}
      <div
        className="p-4"
        style={{ borderTop: "1px solid oklch(0.18 0.05 52)" }}
      >
        <div className="flex items-center gap-3 px-2 py-2 rounded-xl transition-colors hover:bg-white/5 cursor-default">
          <div
            className="h-8 w-8 rounded-lg flex items-center justify-center text-xs font-bold shrink-0"
            style={{
              background: "linear-gradient(135deg, oklch(0.84 0.19 82), oklch(0.70 0.18 66))",
              color: "oklch(0.12 0.04 52)",
              boxShadow: "0 0 10px oklch(0.82 0.19 80 / 0.35)",
            }}
          >
            M
          </div>
          <div className="min-w-0">
            <p className="text-sm font-medium truncate" style={{ color: "oklch(0.82 0.05 76)" }}>
              Equipe Maloca
            </p>
            <p className="text-xs truncate" style={{ color: "oklch(0.55 0.05 68)" }}>
              painel interno
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
