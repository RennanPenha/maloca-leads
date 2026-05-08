import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Users, SendHorizontal, AlertCircle, TrendingUp } from "lucide-react";
import { createServiceClient } from "@/lib/supabase/service";

async function getStats() {
  const supabase = createServiceClient();
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();

  const [
    { count: totalLeads },
    { count: emailsSentThisMonth },
    { count: activeCampaigns },
    { count: errorCount },
    { data: recentCampaigns },
  ] = await Promise.all([
    supabase.from("leads").select("*", { count: "exact", head: true }),
    supabase
      .from("email_campaign_recipients")
      .select("*", { count: "exact", head: true })
      .eq("status", "sent")
      .gte("sent_at", startOfMonth),
    supabase
      .from("email_campaigns")
      .select("*", { count: "exact", head: true })
      .in("status", ["running", "paused"]),
    supabase
      .from("email_campaign_recipients")
      .select("*", { count: "exact", head: true })
      .eq("status", "error"),
    supabase
      .from("email_campaigns")
      .select("id, name, status, sent_count, total_recipients, created_at")
      .order("created_at", { ascending: false })
      .limit(5),
  ]);

  return {
    totalLeads: totalLeads ?? 0,
    emailsSentThisMonth: emailsSentThisMonth ?? 0,
    activeCampaigns: activeCampaigns ?? 0,
    errorCount: errorCount ?? 0,
    recentCampaigns: recentCampaigns ?? [],
  };
}

const statusLabels: Record<string, string> = {
  draft: "Rascunho",
  running: "Em andamento",
  paused: "Pausada",
  finished: "Finalizada",
  error: "Erro",
};

const statusColors: Record<string, string> = {
  draft: "bg-stone-100 text-stone-600 dark:bg-stone-800/60 dark:text-stone-300",
  running: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400",
  paused: "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-400",
  finished: "bg-amber-50 text-amber-600 dark:bg-amber-950/40 dark:text-amber-500",
  error: "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-400",
};

const statCards = [
  {
    label: "Total de Leads",
    desc: "Cadastrados no sistema",
    icon: Users,
    key: "totalLeads" as const,
    accent: "text-amber-500",
    bg: "bg-amber-500/10 dark:bg-amber-500/15",
  },
  {
    label: "E-mails Enviados",
    desc: "Neste mês",
    icon: SendHorizontal,
    key: "emailsSentThisMonth" as const,
    accent: "text-amber-600",
    bg: "bg-amber-600/10 dark:bg-amber-600/15",
  },
  {
    label: "Campanhas Ativas",
    desc: "Em andamento ou pausadas",
    icon: TrendingUp,
    key: "activeCampaigns" as const,
    accent: "text-amber-700",
    bg: "bg-amber-700/10 dark:bg-amber-700/15",
  },
  {
    label: "Erros / Bounces",
    desc: "Falhas de entrega",
    icon: AlertCircle,
    key: "errorCount" as const,
    accent: "text-red-500",
    bg: "bg-red-500/10 dark:bg-red-500/15",
    danger: true,
  },
];

export default async function Home() {
  const stats = await getStats();

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-amber-gradient">Dashboard</h1>
        <p className="text-muted-foreground mt-2">
          Bem-vindo ao Maloca Mail. Dispare e-mails individuais de forma segura e profissional.
        </p>
      </div>

      {/* Stats */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {statCards.map((s, i) => {
          const value = stats[s.key];
          return (
            <Card
              key={s.key}
              className="card-hover border-border/60 overflow-hidden"
              style={{ animationDelay: `${i * 60}ms` }}
            >
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
                <CardTitle className="text-sm font-medium text-muted-foreground">{s.label}</CardTitle>
                <div className={`h-9 w-9 rounded-xl flex items-center justify-center ${s.bg}`}>
                  <s.icon className={`h-4.5 w-4.5 ${s.accent}`} />
                </div>
              </CardHeader>
              <CardContent>
                <div className={`text-3xl font-bold tracking-tight ${s.danger && value > 0 ? "text-red-500" : "text-foreground"}`}>
                  {value}
                </div>
                <p className="text-xs text-muted-foreground mt-1">{s.desc}</p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Bottom row */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
        <Card className="col-span-4 card-hover border-border/60">
          <CardHeader>
            <CardTitle>Visão Geral de Envios</CardTitle>
            <CardDescription>
              Acompanhe o volume de disparos. Os envios são feitos com intervalos seguros.
            </CardDescription>
          </CardHeader>
          <CardContent className="h-[280px] flex flex-col items-center justify-center gap-3 border-t border-dashed mt-4 mx-6 mb-6">
            <div
              className="h-12 w-12 rounded-2xl flex items-center justify-center animate-float"
              style={{ background: "linear-gradient(135deg, oklch(0.84 0.19 82 / 0.2), oklch(0.70 0.18 66 / 0.2))", border: "1px solid oklch(0.82 0.19 80 / 0.25)" }}
            >
              <TrendingUp className="h-5 w-5 text-amber-500" />
            </div>
            <p className="text-sm text-muted-foreground">Gráfico disponível quando houver dados de envio.</p>
          </CardContent>
        </Card>

        <Card className="col-span-3 card-hover border-border/60">
          <CardHeader>
            <CardTitle>Campanhas Recentes</CardTitle>
            <CardDescription>Status das últimas campanhas disparadas.</CardDescription>
          </CardHeader>
          <CardContent>
            {stats.recentCampaigns.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-48 gap-3 border-dashed border-2 rounded-xl border-border/50">
                <SendHorizontal className="h-8 w-8 text-amber-500/40" />
                <p className="text-sm text-muted-foreground">Nenhuma campanha ainda</p>
              </div>
            ) : (
              <div className="space-y-4">
                {stats.recentCampaigns.map((campaign) => {
                  const pct =
                    campaign.total_recipients > 0
                      ? (campaign.sent_count / campaign.total_recipients) * 100
                      : 0;
                  return (
                    <div key={campaign.id} className="flex items-center justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{campaign.name}</p>
                        <div className="h-1.5 w-full bg-muted rounded-full mt-1.5 overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-500"
                            style={{
                              width: `${pct}%`,
                              background: "linear-gradient(90deg, oklch(0.84 0.19 82), oklch(0.70 0.18 66))",
                            }}
                          />
                        </div>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {campaign.sent_count} / {campaign.total_recipients} enviados
                        </p>
                      </div>
                      <Badge className={`shrink-0 text-xs ${statusColors[campaign.status] ?? statusColors.draft}`}>
                        {statusLabels[campaign.status] ?? campaign.status}
                      </Badge>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
