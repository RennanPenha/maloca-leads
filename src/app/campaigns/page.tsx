"use client";

import { useState, useEffect, useCallback, Fragment } from "react";
import { useRouter } from "next/navigation";
import {
  Plus, Play, Pause, Square, Copy, Loader2, Send, SendHorizontal,
  List, X, Pencil, CheckCircle2, Clock, AlertCircle, Ban, Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
  DialogFooter, DialogClose,
} from "@/components/ui/dialog";
import { toast } from "sonner";

interface Campaign {
  id: string;
  name: string;
  subject: string;
  body: string;
  sender_name: string;
  sender_email: string;
  reply_to: string;
  delay_seconds: number;
  daily_limit: number;
  status: string;
  sent_count: number;
  total_recipients: number;
  created_at: string;
  error_count: number;
}

interface Recipient {
  id: string;
  status: string;
  error_message: string | null;
  sent_at: string | null;
  leads: { email: string; contact_name: string | null; institution_name: string | null } | null;
}

const STATUS_LABEL: Record<string, string> = {
  draft: "Rascunho", running: "Em andamento",
  paused: "Pausada", finished: "Finalizada", error: "Erro",
};

const STATUS_BADGE: Record<string, string> = {
  draft:    "bg-stone-100 text-stone-600 border-stone-200 dark:bg-stone-800/50 dark:text-stone-300 dark:border-stone-700",
  running:  "bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-900/40 dark:text-emerald-400 dark:border-emerald-800",
  paused:   "bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-900/40 dark:text-amber-400 dark:border-amber-800",
  finished: "bg-amber-50 text-amber-600 border-amber-100 dark:bg-amber-950/40 dark:text-amber-500 dark:border-amber-900",
  error:    "bg-red-100 text-red-700 border-red-200 dark:bg-red-900/40 dark:text-red-400 dark:border-red-800",
};

const REC_STATUS: Record<string, { label: string; icon: React.ReactNode; cls: string; pill: string }> = {
  sent:     { label: "Enviado",   icon: <CheckCircle2 className="h-3 w-3" />, cls: "text-emerald-600 dark:text-emerald-400", pill: "bg-emerald-100 text-emerald-700 border border-emerald-200 dark:bg-emerald-900/40 dark:text-emerald-400 dark:border-emerald-800" },
  error:    { label: "Erro",      icon: <AlertCircle  className="h-3 w-3" />, cls: "text-red-500 dark:text-red-400",         pill: "bg-red-100 text-red-700 border border-red-200 dark:bg-red-900/40 dark:text-red-400 dark:border-red-800" },
  pending:  { label: "Pendente",  icon: <Clock        className="h-3 w-3" />, cls: "text-stone-500 dark:text-stone-400",     pill: "bg-stone-100 text-stone-600 border border-stone-200 dark:bg-stone-800/50 dark:text-stone-300 dark:border-stone-700" },
  canceled: { label: "Cancelado", icon: <Ban          className="h-3 w-3" />, cls: "text-stone-400 dark:text-stone-500",     pill: "bg-stone-50 text-stone-500 border border-stone-200 dark:bg-stone-800/30 dark:text-stone-500 dark:border-stone-700" },
};

function estimateSendTime(pendingIndex: number, camp: Campaign, allRec: Recipient[]): Date {
  const now = new Date();
  const todayStart = new Date(now); todayStart.setHours(0, 0, 0, 0);
  const sentToday = allRec.filter(r => r.status === "sent" && r.sent_at && new Date(r.sent_at) >= todayStart).length;
  const lastSent = [...allRec].filter(r => r.status === "sent" && r.sent_at).sort((a, b) => new Date(b.sent_at!).getTime() - new Date(a.sent_at!).getTime())[0];
  const base = lastSent?.sent_at ? new Date(lastSent.sent_at) : now;
  const delay = Math.max(camp.delay_seconds ?? 60, 1) * 1000;
  const remainingToday = Math.max(0, (camp.daily_limit ?? 1) - sentToday);

  if (pendingIndex < remainingToday) {
    return new Date(base.getTime() + (pendingIndex + 1) * delay);
  }
  const overflow = pendingIndex - remainingToday;
  const daysAhead = Math.floor(overflow / (camp.daily_limit ?? 1)) + 1;
  const posInDay = overflow % (camp.daily_limit ?? 1);
  const targetDay = new Date(todayStart);
  targetDay.setDate(targetDay.getDate() + daysAhead);
  targetDay.setHours(base.getHours(), base.getMinutes(), 0, 0);
  return new Date(targetDay.getTime() + posInDay * delay);
}

function formatEstimate(date: Date): string {
  const now = new Date();
  const tomorrow = new Date(now); tomorrow.setDate(tomorrow.getDate() + 1);
  const time = date.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
  if (date.toDateString() === now.toDateString()) return `Hoje ~${time}`;
  if (date.toDateString() === tomorrow.toDateString()) return `Amanhã ~${time}`;
  return `${date.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" })} ~${time}`;
}

const btnGold: React.CSSProperties = {
  background: "linear-gradient(135deg, oklch(0.84 0.19 82), oklch(0.70 0.18 66))",
  color: "oklch(0.12 0.04 52)",
  boxShadow: "0 2px 12px oklch(0.82 0.19 80 / 0.35)",
};

export default function CampaignsPage() {
  const router = useRouter();
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState<Set<string>>(new Set());
  const [sendingRec, setSendingRec] = useState<Set<string>>(new Set());
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [recipients, setRecipients] = useState<Record<string, Recipient[]>>({});
  const [loadingRec, setLoadingRec] = useState<Set<string>>(new Set());

  // delete dialog
  const [deleteTarget, setDeleteTarget] = useState<Campaign | null>(null);
  const [deleting, setDeleting] = useState(false);

  const deleteCampaign = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/campaigns/${deleteTarget.id}`, { method: "DELETE" });
      if (!res.ok) throw new Error();
      toast.success("Campanha excluída.");
      setDeleteTarget(null);
      fetchCampaigns();
    } catch {
      toast.error("Erro ao excluir campanha");
    } finally {
      setDeleting(false);
    }
  };

  // edit dialog
  const [editOpen, setEditOpen] = useState(false);
  const [editCamp, setEditCamp] = useState<Campaign | null>(null);
  const [editForm, setEditForm] = useState({
    name: "", subject: "", sender_name: "", sender_email: "",
    reply_to: "", delay_seconds: "", daily_limit: "",
  });
  const [saving, setSaving] = useState(false);

  const fetchCampaigns = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/campaigns");
      if (!res.ok) throw new Error();
      setCampaigns(await res.json());
    } catch {
      toast.error("Erro ao carregar campanhas");
    } finally {
      setLoading(false);
    }
  }, []);

  const refreshRecipients = useCallback(async (campId: string) => {
    try {
      const res = await fetch(`/api/campaigns/${campId}`);
      if (res.ok) {
        const data = await res.json();
        setRecipients((p) => ({ ...p, [campId]: data }));
      }
    } catch { /* silently ignore */ }
  }, []);

  useEffect(() => { fetchCampaigns(); }, [fetchCampaigns]);

  const toggleDetails = async (id: string) => {
    if (expandedId === id) { setExpandedId(null); return; }
    setExpandedId(id);
    if (recipients[id]) return;
    setLoadingRec((p) => new Set(p).add(id));
    try {
      const res = await fetch(`/api/campaigns/${id}`);
      if (!res.ok) throw new Error();
      const data = await res.json();
      setRecipients((p) => ({ ...p, [id]: data }));
    } catch {
      toast.error("Erro ao carregar destinatários");
    } finally {
      setLoadingRec((p) => { const s = new Set(p); s.delete(id); return s; });
    }
  };

  const patchStatus = async (id: string, status: string, extra?: Record<string, unknown>) => {
    const res = await fetch(`/api/campaigns/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status, ...extra }),
    });
    if (!res.ok) throw new Error("Falha ao atualizar campanha");
    fetchCampaigns();
  };

  const stopCampaign = async (id: string) => {
    try {
      await patchStatus(id, "finished", { finished_at: new Date().toISOString() });
      toast.success("Campanha encerrada.");
      await refreshRecipients(id);
    } catch { toast.error("Erro ao encerrar campanha"); }
  };

  const startCampaign = async (id: string) => {
    setSending((p) => new Set(p).add(id));
    try {
      await patchStatus(id, "running", { started_at: new Date().toISOString() });
      toast.info("Enviando e-mails…");
      const res = await fetch(`/api/campaigns/${id}/send`, { method: "POST" });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error ?? "Erro no envio");
      toast.success(`Concluído: ${result.sent} enviados, ${result.errors} erros`);
      await refreshRecipients(id);
      fetchCampaigns();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro desconhecido");
    } finally {
      setSending((p) => { const s = new Set(p); s.delete(id); return s; });
    }
  };

  const forceAllPending = async (campId: string) => {
    setSending((p) => new Set(p).add(campId));
    try {
      toast.info("Reenviando pendentes…");
      const res = await fetch(`/api/campaigns/${campId}/send`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ force: true }),
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error ?? "Erro no reenvio");
      toast.success(`Concluído: ${result.sent} enviados, ${result.errors} erros`);
      await refreshRecipients(campId);
      fetchCampaigns();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao reenviar");
    } finally {
      setSending((p) => { const s = new Set(p); s.delete(campId); return s; });
    }
  };

  const openEdit = (camp: Campaign) => {
    setEditCamp(camp);
    setEditForm({
      name: camp.name,
      subject: camp.subject,
      sender_name: camp.sender_name,
      sender_email: camp.sender_email,
      reply_to: camp.reply_to ?? "",
      delay_seconds: String(camp.delay_seconds),
      daily_limit: String(camp.daily_limit),
    });
    setEditOpen(true);
  };

  const saveEdit = async () => {
    if (!editCamp) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/campaigns/${editCamp.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: editForm.name,
          subject: editForm.subject,
          sender_name: editForm.sender_name,
          sender_email: editForm.sender_email,
          reply_to: editForm.reply_to,
          delay_seconds: parseInt(editForm.delay_seconds),
          daily_limit: parseInt(editForm.daily_limit),
        }),
      });
      if (!res.ok) throw new Error();
      toast.success("Campanha atualizada!");
      setEditOpen(false);
      fetchCampaigns();
    } catch {
      toast.error("Erro ao salvar alterações");
    } finally {
      setSaving(false);
    }
  };

  const forceSendRecipient = async (campId: string, recId: string) => {
    setSendingRec((p) => new Set(p).add(recId));
    try {
      const res = await fetch(`/api/campaigns/${campId}/recipients/${recId}/send`, { method: "POST" });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error ?? "Erro no envio");
      toast.success("E-mail enviado com sucesso!");
      const rRes = await fetch(`/api/campaigns/${campId}`);
      if (rRes.ok) {
        const data = await rRes.json();
        setRecipients((p) => ({ ...p, [campId]: data }));
      }
      fetchCampaigns();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao enviar e-mail");
    } finally {
      setSendingRec((p) => { const s = new Set(p); s.delete(recId); return s; });
    }
  };

  const duplicateCampaign = async (camp: Campaign) => {
    try {
      const res = await fetch("/api/campaigns", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          campaign: {
            name: `${camp.name} (cópia)`, subject: camp.subject, body: camp.body,
            sender_name: camp.sender_name, sender_email: camp.sender_email,
            reply_to: camp.reply_to, status: "draft",
            total_recipients: 0, pending_count: 0,
            delay_seconds: camp.delay_seconds, daily_limit: camp.daily_limit,
          },
          categoryFilter: "all",
        }),
      });
      if (!res.ok) throw new Error();
      toast.success("Campanha duplicada como rascunho!");
      fetchCampaigns();
    } catch { toast.error("Erro ao duplicar campanha"); }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-amber-gradient">Campanhas</h1>
          <p className="text-muted-foreground mt-1">Gerencie os disparos em andamento, pausas e relatórios.</p>
        </div>
        <Button
          className="gap-2 transition-all duration-200 hover:scale-[1.02] active:scale-[0.98]"
          style={btnGold}
          onClick={() => router.push("/campaigns/new")}
        >
          <Plus className="h-4 w-4" /> Nova Campanha
        </Button>
      </div>

      {/* Table */}
      <div className="rounded-xl border border-border/60 overflow-hidden shadow-sm bg-card">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/50 hover:bg-muted/50">
              <TableHead className="font-semibold">Nome / Assunto</TableHead>
              <TableHead className="font-semibold">Status</TableHead>
              <TableHead className="font-semibold">Progresso</TableHead>
              <TableHead className="font-semibold">Data</TableHead>
              <TableHead className="text-right font-semibold pr-4">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center py-16">
                  <div className="flex items-center justify-center gap-2 text-muted-foreground">
                    <Loader2 className="h-5 w-5 animate-spin text-amber-500" />
                    Carregando campanhas…
                  </div>
                </TableCell>
              </TableRow>
            ) : campaigns.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center py-16">
                  <div className="flex flex-col items-center gap-3 text-muted-foreground">
                    <SendHorizontal className="h-10 w-10 text-amber-500/30" />
                    <p>Nenhuma campanha. Crie uma nova para começar.</p>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              campaigns.map((camp) => {
                const pct = camp.total_recipients > 0 ? (camp.sent_count / camp.total_recipients) * 100 : 0;
                const isExpanded = expandedId === camp.id;
                const campRec = recipients[camp.id] ?? [];

                return (
                  <Fragment key={camp.id}>
                    <TableRow className={`transition-colors hover:bg-muted/30 ${isExpanded ? "bg-muted/20" : ""}`}>
                      {/* Name */}
                      <TableCell className="max-w-xs">
                        <div className="font-medium truncate">{camp.name}</div>
                        <div className="text-xs text-muted-foreground truncate mt-0.5">{camp.subject}</div>
                      </TableCell>

                      {/* Status */}
                      <TableCell>
                        <Badge variant="outline" className={`text-xs gap-1 ${STATUS_BADGE[camp.status] ?? STATUS_BADGE.draft}`}>
                          {camp.status === "running"  && <Play  className="h-2.5 w-2.5 fill-current" />}
                          {camp.status === "paused"   && <Pause className="h-2.5 w-2.5 fill-current" />}
                          {camp.status === "finished" && <Square className="h-2.5 w-2.5 fill-current" />}
                          {STATUS_LABEL[camp.status] ?? camp.status}
                        </Badge>
                      </TableCell>

                      {/* Progress */}
                      <TableCell>
                        <div className="flex flex-col gap-1">
                          <div className="flex items-center gap-2 text-xs font-medium">
                            <span>{camp.sent_count} / {camp.total_recipients}</span>
                            {camp.error_count > 0 && (
                              <span className="text-red-500 dark:text-red-400">
                                · {camp.error_count} erro{camp.error_count !== 1 ? "s" : ""}
                              </span>
                            )}
                          </div>
                          <div className="h-1.5 w-32 bg-muted rounded-full overflow-hidden">
                            <div
                              className="h-full rounded-full transition-all duration-500"
                              style={{ width: `${pct}%`, background: "linear-gradient(90deg, oklch(0.84 0.19 82), oklch(0.70 0.18 66))" }}
                            />
                          </div>
                        </div>
                      </TableCell>

                      {/* Date */}
                      <TableCell className="text-muted-foreground text-sm">
                        {new Date(camp.created_at).toLocaleDateString("pt-BR")}
                      </TableCell>

                      {/* Actions */}
                      <TableCell className="text-right pr-4">
                        <div className="flex items-center justify-end gap-1">

                          {/* Ver destinatários */}
                          {(camp.total_recipients > 0 || camp.sent_count > 0 || camp.status !== "draft") && (
                            <Button
                              variant="ghost" size="icon"
                              className={`h-8 w-8 ${isExpanded ? "text-amber-600 bg-amber-50 dark:bg-amber-950/30" : "text-muted-foreground hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/30"}`}
                              onClick={() => toggleDetails(camp.id)}
                              title={isExpanded ? "Fechar detalhes" : "Ver destinatários"}
                            >
                              {isExpanded ? <X className="h-4 w-4" /> : <List className="h-4 w-4" />}
                            </Button>
                          )}

                          {/* Editar — disponível sempre exceto em andamento */}
                          {camp.status !== "running" && (
                            <Button
                              variant="ghost" size="icon"
                              className="h-8 w-8 text-muted-foreground hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/30"
                              onClick={() => openEdit(camp)}
                              title="Editar campanha"
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                          )}

                          {/* Iniciar (draft) */}
                          {camp.status === "draft" && (
                            <Button
                              variant="ghost" size="icon"
                              className="h-8 w-8 text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/30"
                              onClick={() => startCampaign(camp.id)}
                              disabled={sending.has(camp.id)}
                              title="Iniciar envio"
                            >
                              {sending.has(camp.id) ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                            </Button>
                          )}

                          {/* Pausar (running) */}
                          {camp.status === "running" && (
                            <Button
                              variant="ghost" size="icon"
                              className="h-8 w-8 text-amber-600 hover:text-amber-700 hover:bg-amber-50 dark:hover:bg-amber-950/30"
                              onClick={() => patchStatus(camp.id, "paused").catch(() => toast.error("Erro ao pausar"))}
                              title="Pausar"
                            >
                              <Pause className="h-4 w-4" />
                            </Button>
                          )}

                          {/* Retomar (paused) */}
                          {camp.status === "paused" && (
                            <Button
                              variant="ghost" size="icon"
                              className="h-8 w-8 text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/30"
                              onClick={() => startCampaign(camp.id)}
                              disabled={sending.has(camp.id)}
                              title="Retomar envio"
                            >
                              {sending.has(camp.id) ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
                            </Button>
                          )}

                          {/* Parar (running ou paused) */}
                          {(camp.status === "running" || camp.status === "paused") && (
                            <Button
                              variant="ghost" size="icon"
                              className="h-8 w-8 text-red-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30"
                              onClick={() => stopCampaign(camp.id)}
                              title="Encerrar campanha"
                            >
                              <Square className="h-4 w-4 fill-current" />
                            </Button>
                          )}

                          {/* Duplicar */}
                          <Button
                            variant="ghost" size="icon"
                            className="h-8 w-8 text-muted-foreground hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/30"
                            onClick={() => duplicateCampaign(camp)}
                            title="Duplicar como rascunho"
                          >
                            <Copy className="h-4 w-4" />
                          </Button>

                          {/* Deletar */}
                          <Button
                            variant="ghost" size="icon"
                            className="h-8 w-8 text-muted-foreground hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30"
                            onClick={() => setDeleteTarget(camp)}
                            title="Excluir campanha"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>

                    {/* Recipient details panel */}
                    {isExpanded && (
                      <TableRow>
                        <TableCell colSpan={5} className="p-0">
                          <div className="bg-muted/20 dark:bg-muted/10 border-t border-border/40 px-6 py-4">
                            <div className="flex items-center justify-between mb-4">
                              <div className="flex items-center gap-3 flex-wrap">
                                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                                  Destinatários
                                </p>
                                <div className="flex items-center gap-2">
                                  {campRec.filter(r => r.status === "sent").length > 0 && (
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-700 border border-emerald-200 dark:bg-emerald-900/40 dark:text-emerald-400 dark:border-emerald-800">
                                      <CheckCircle2 className="h-2.5 w-2.5" /> {campRec.filter(r => r.status === "sent").length} enviados
                                    </span>
                                  )}
                                  {campRec.filter(r => r.status === "pending").length > 0 && (
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-stone-100 text-stone-600 border border-stone-200 dark:bg-stone-800/50 dark:text-stone-300 dark:border-stone-700">
                                      <Clock className="h-2.5 w-2.5" /> {campRec.filter(r => r.status === "pending").length} pendentes
                                    </span>
                                  )}
                                  {campRec.filter(r => r.status === "error").length > 0 && (
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-red-100 text-red-700 border border-red-200 dark:bg-red-900/40 dark:text-red-400 dark:border-red-800">
                                      <AlertCircle className="h-2.5 w-2.5" /> {campRec.filter(r => r.status === "error").length} erros
                                    </span>
                                  )}
                                </div>
                              </div>
                              {campRec.some(r => r.status === "pending" || r.status === "error") && camp.status !== "running" && (
                                <Button
                                  size="sm"
                                  className="h-7 gap-1.5 text-xs transition-all hover:scale-[1.02] active:scale-[0.98]"
                                  style={btnGold}
                                  onClick={() => forceAllPending(camp.id)}
                                  disabled={sending.has(camp.id)}
                                >
                                  {sending.has(camp.id)
                                    ? <Loader2 className="h-3 w-3 animate-spin" />
                                    : <SendHorizontal className="h-3 w-3" />}
                                  Reenviar pendentes
                                </Button>
                              )}
                            </div>
                            {loadingRec.has(camp.id) ? (
                              <div className="flex items-center gap-2 text-sm text-muted-foreground py-4">
                                <Loader2 className="h-4 w-4 animate-spin text-amber-500" /> Carregando destinatários…
                              </div>
                            ) : campRec.length === 0 ? (
                              <p className="text-sm text-muted-foreground py-2">Nenhum destinatário encontrado.</p>
                            ) : (
                              <div className="max-h-80 overflow-y-auto -mx-2 px-2 space-y-0.5">
                                {(() => { let pendingCounter = 0; return campRec.map((r) => {
                                  const st = REC_STATUS[r.status] ?? REC_STATUS.pending;
                                  const canForce = r.status === "pending" || r.status === "error";
                                  const isSendingThis = sendingRec.has(r.id);
                                  const myPendingIdx = r.status === "pending" ? pendingCounter++ : -1;
                                  const estimated = r.status === "pending" ? estimateSendTime(myPendingIdx, camp, campRec) : null;
                                  return (
                                    <div key={r.id} className="group flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-muted/50 transition-colors">
                                      {/* Status pill */}
                                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold whitespace-nowrap min-w-[88px] justify-center ${st.pill}`}>
                                        {st.icon} {st.label}
                                      </span>

                                      {/* Name */}
                                      <span className="font-medium text-sm w-32 shrink-0 truncate text-foreground">
                                        {r.leads?.contact_name ?? "—"}
                                      </span>

                                      {/* Email */}
                                      <span className="text-muted-foreground text-xs flex-1 min-w-0 truncate">
                                        {r.leads?.email}
                                      </span>

                                      {/* Right info */}
                                      <div className="text-xs text-right shrink-0 min-w-[140px]">
                                        {r.status === "sent" && r.sent_at && (
                                          <span className="text-muted-foreground">
                                            {new Date(r.sent_at).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", year: "2-digit", hour: "2-digit", minute: "2-digit" })}
                                          </span>
                                        )}
                                        {r.status === "pending" && estimated && (
                                          <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400 font-medium">
                                            <Clock className="h-3 w-3" />
                                            {formatEstimate(estimated)}
                                          </span>
                                        )}
                                        {r.status === "error" && r.error_message && (
                                          <span className="text-red-500 dark:text-red-400 max-w-[180px] truncate block" title={r.error_message}>
                                            {r.error_message}
                                          </span>
                                        )}
                                      </div>

                                      {/* Force send button — visible on hover */}
                                      <div className="w-7 shrink-0 flex justify-end">
                                        {canForce && (
                                          <Button
                                            variant="ghost" size="icon"
                                            className="h-7 w-7 text-muted-foreground hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 opacity-0 group-hover:opacity-100 transition-opacity"
                                            onClick={() => forceSendRecipient(camp.id, r.id)}
                                            disabled={isSendingThis}
                                            title="Enviar agora"
                                          >
                                            {isSendingThis ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <SendHorizontal className="h-3.5 w-3.5" />}
                                          </Button>
                                        )}
                                      </div>
                                    </div>
                                  );
                                }); })()}
                              </div>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    )}
                  </Fragment>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>

      {/* Delete Confirmation Dialog */}
      <Dialog open={!!deleteTarget} onOpenChange={(open) => { if (!open) setDeleteTarget(null); }}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Excluir campanha?</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            A campanha <span className="font-semibold text-foreground">"{deleteTarget?.name}"</span> e todos os seus destinatários serão excluídos permanentemente. Esta ação não pode ser desfeita.
          </p>
          <DialogFooter>
            <DialogClose render={<Button variant="outline" />}>
              Cancelar
            </DialogClose>
            <Button
              className="gap-2 bg-red-500 hover:bg-red-600 text-white"
              onClick={deleteCampaign}
              disabled={deleting}
            >
              {deleting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
              Excluir
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Editar Campanha</DialogTitle>
          </DialogHeader>

          <div className="grid gap-4 py-2">
            <div className="space-y-1.5">
              <Label htmlFor="e-name">Nome interno</Label>
              <Input id="e-name" value={editForm.name} onChange={(e) => setEditForm((p) => ({ ...p, name: e.target.value }))} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="e-subject">Assunto do e-mail</Label>
              <Input id="e-subject" value={editForm.subject} onChange={(e) => setEditForm((p) => ({ ...p, subject: e.target.value }))} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="e-sname">Nome do remetente</Label>
                <Input id="e-sname" value={editForm.sender_name} onChange={(e) => setEditForm((p) => ({ ...p, sender_name: e.target.value }))} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="e-semail">E-mail do remetente</Label>
                <Input id="e-semail" type="email" value={editForm.sender_email} onChange={(e) => setEditForm((p) => ({ ...p, sender_email: e.target.value }))} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="e-reply">Responder para (Reply-To)</Label>
              <Input id="e-reply" type="email" value={editForm.reply_to} onChange={(e) => setEditForm((p) => ({ ...p, reply_to: e.target.value }))} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="e-delay">Intervalo (segundos)</Label>
                <Input id="e-delay" type="number" min="30" value={editForm.delay_seconds} onChange={(e) => setEditForm((p) => ({ ...p, delay_seconds: e.target.value }))} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="e-limit">Limite diário</Label>
                <Input id="e-limit" type="number" min="1" value={editForm.daily_limit} onChange={(e) => setEditForm((p) => ({ ...p, daily_limit: e.target.value }))} />
              </div>
            </div>
          </div>

          <DialogFooter>
            <DialogClose render={<Button variant="outline" />}>
              Cancelar
            </DialogClose>
            <Button style={btnGold} onClick={saveEdit} disabled={saving} className="gap-2">
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Salvar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
