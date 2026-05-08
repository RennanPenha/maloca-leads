"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Save, Eye, Users, Settings, Mail, Paperclip, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { RichTextEditor } from "@/components/editor/RichTextEditor";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";

interface Lead {
  contact_name: string;
  institution_name: string;
  city: string;
  email: string;
}

const btnGold = {
  background: "linear-gradient(135deg, oklch(0.84 0.19 82), oklch(0.70 0.18 66))",
  color: "oklch(0.12 0.04 52)",
  boxShadow: "0 2px 12px oklch(0.82 0.19 80 / 0.35)",
} as React.CSSProperties;

export default function NewCampaignPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    subject: "",
    body: "",
    sender_name: "Maloca Games",
    sender_email: "noreply@malocagames.com",
    reply_to: "comercial.malocagames@gmail.com",
    delay_seconds: "120",
    daily_limit: "100",
    category_filter: "all",
  });

  const [previewLead, setPreviewLead] = useState<Lead | null>(null);
  const [recipientCount, setRecipientCount] = useState(0);
  const [files, setFiles] = useState<File[]>([]);
  const [signature, setSignature] = useState({ name: "", logoUrl: "" });

  useEffect(() => {
    try {
      const saved = localStorage.getItem("malocomail_settings");
      if (saved) {
        const s = JSON.parse(saved);
        setFormData((prev) => ({
          ...prev,
          sender_name: s.senderName ?? prev.sender_name,
          sender_email: s.senderEmail ?? prev.sender_email,
          reply_to: s.replyTo ?? prev.reply_to,
          delay_seconds: s.defaultDelay ?? prev.delay_seconds,
          daily_limit: s.defaultDailyLimit ?? prev.daily_limit,
        }));
        setSignature({
          name: s.signatureName ?? "",
          logoUrl: s.signatureLogoUrl ?? "",
        });
      }
    } catch {}
  }, []);

  useEffect(() => {
    fetch("/api/leads?search=")
      .then((r) => r.json())
      .then((data: Lead[]) => { if (data.length > 0) setPreviewLead(data[0]); })
      .catch(console.error);
  }, []);

  useEffect(() => {
    const params = new URLSearchParams({ category: formData.category_filter });
    fetch(`/api/leads/count?${params}`)
      .then((r) => r.json())
      .then((data) => setRecipientCount(data.count ?? 0))
      .catch(console.error);
  }, [formData.category_filter]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const getPersonalizedBody = (body: string, lead: Lead | null) => {
    if (!lead) return body;
    return body
      .replace(/\{\{nome_contato\}\}/g, lead.contact_name || "Contato")
      .replace(/\{\{instituicao\}\}/g, lead.institution_name || "Instituição")
      .replace(/\{\{cidade\}\}/g, lead.city || "sua cidade");
  };

  const buildSignatureHtml = () => {
    if (!signature.name && !signature.logoUrl) return "";
    return `<br><hr style="border:none;border-top:1px solid #e5e7eb;margin:24px 0 16px">
<table cellpadding="0" cellspacing="0" border="0" style="font-family:Arial,sans-serif">
  <tr>
    ${signature.logoUrl ? `<td style="padding-right:14px;vertical-align:middle"><img src="${signature.logoUrl}" alt="Logo" style="height:48px;display:block"></td>` : ""}
    <td style="vertical-align:middle">
      ${signature.name ? `<p style="margin:0;font-size:14px;font-weight:bold;color:#1a1a1a">${signature.name}</p>` : ""}
      <p style="margin:2px 0 0;font-size:12px;color:#666">Maloca Games</p>
    </td>
  </tr>
</table>`;
  };

  const handleCreateCampaign = async () => {
    if (!formData.name || !formData.subject || !formData.body) {
      toast.error("Preencha os campos obrigatórios: Nome, Assunto e Mensagem");
      return;
    }
    setLoading(true);
    const bodyWithSignature = formData.body + buildSignatureHtml();
    try {
      const res = await fetch("/api/campaigns", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          campaign: {
            name: formData.name,
            subject: formData.subject,
            body: bodyWithSignature,
            sender_name: formData.sender_name,
            sender_email: formData.sender_email,
            reply_to: formData.reply_to,
            delay_seconds: parseInt(formData.delay_seconds),
            daily_limit: parseInt(formData.daily_limit),
            status: "draft",
            total_recipients: recipientCount,
            pending_count: recipientCount,
          },
          categoryFilter: formData.category_filter,
        }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error ?? "Erro desconhecido");
      }

      const campaign = await res.json();

      if (files.length > 0) {
        const uploadResults = await Promise.all(
          files.map(async (file) => {
            const fd = new FormData();
            fd.append("file", file);
            fd.append("campaign_id", campaign.id);
            const r = await fetch("/api/attachments", { method: "POST", body: fd });
            if (!r.ok) {
              const body = await r.json().catch(() => ({}));
              throw new Error(`Falha ao enviar "${file.name}": ${body.error ?? r.statusText}`);
            }
            return r;
          })
        );
        void uploadResults; // all resolved successfully
      }

      toast.success("Campanha criada com sucesso!");
      router.push("/campaigns");
    } catch (error: unknown) {
      toast.error(`Erro ao criar campanha: ${error instanceof Error ? error.message : "Erro desconhecido"}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-20">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => router.back()}
            className="hover:bg-amber-50 hover:text-amber-700 dark:hover:bg-amber-950/30 dark:hover:text-amber-400 transition-colors"
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <h1 className="text-3xl font-bold tracking-tight text-amber-gradient">Nova Campanha</h1>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="outline" onClick={() => router.back()} disabled={loading} className="hover:border-amber-400">
            Cancelar
          </Button>
          <Button
            style={btnGold}
            className="gap-2 transition-all duration-200 hover:scale-[1.02] active:scale-[0.98]"
            onClick={handleCreateCampaign}
            disabled={loading}
          >
            {loading ? "Criando..." : <><Save className="h-4 w-4" /> Criar Rascunho</>}
          </Button>
        </div>
      </div>

      <Tabs defaultValue="config" className="w-full">
        <TabsList className="grid w-full grid-cols-3 mb-6 bg-muted/60">
          <TabsTrigger
            value="config"
            className="flex gap-2 data-[state=active]:bg-background data-[state=active]:text-amber-700 dark:data-[state=active]:text-amber-400 data-[state=active]:shadow-sm transition-all"
          >
            <Settings className="h-4 w-4" /> Configuração
          </TabsTrigger>
          <TabsTrigger
            value="content"
            className="flex gap-2 data-[state=active]:bg-background data-[state=active]:text-amber-700 dark:data-[state=active]:text-amber-400 data-[state=active]:shadow-sm transition-all"
          >
            <Mail className="h-4 w-4" /> Conteúdo
          </TabsTrigger>
          <TabsTrigger
            value="preview"
            className="flex gap-2 data-[state=active]:bg-background data-[state=active]:text-amber-700 dark:data-[state=active]:text-amber-400 data-[state=active]:shadow-sm transition-all"
          >
            <Eye className="h-4 w-4" /> Prévia
          </TabsTrigger>
        </TabsList>

        {/* ── Configuração ── */}
        <TabsContent value="config" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card className="border-border/60 card-hover">
              <CardHeader>
                <CardTitle>Dados da Campanha</CardTitle>
                <CardDescription>Identificação interna e regras de envio.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Nome da Campanha (interno)</Label>
                  <Input id="name" name="name" placeholder="Ex: Proposta SESC Capital — Maio 2026" value={formData.name} onChange={handleInputChange} />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="delay_seconds">Intervalo (segundos)</Label>
                    <Input id="delay_seconds" name="delay_seconds" type="number" min="30" value={formData.delay_seconds} onChange={handleInputChange} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="daily_limit">Limite Diário</Label>
                    <Input id="daily_limit" name="daily_limit" type="number" min="1" value={formData.daily_limit} onChange={handleInputChange} />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-border/60 card-hover">
              <CardHeader>
                <CardTitle>Público-alvo</CardTitle>
                <CardDescription>Filtre quem receberá este e-mail.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label>Filtrar por Categoria</Label>
                  <Select
                    value={formData.category_filter}
                    onValueChange={(v) => setFormData((prev) => ({ ...prev, category_filter: v ?? "all" }))}
                  >
                    <SelectTrigger><SelectValue placeholder="Selecione a categoria" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Todos os Leads</SelectItem>
                      <SelectItem value="SESC">SESC</SelectItem>
                      <SelectItem value="Escolas">Escolas</SelectItem>
                      <SelectItem value="ONGs">ONGs</SelectItem>
                      <SelectItem value="Secretarias de Cultura">Secretarias de Cultura</SelectItem>
                      <SelectItem value="Secretarias de Educação">Secretarias de Educação</SelectItem>
                      <SelectItem value="Empresas">Empresas</SelectItem>
                      <SelectItem value="Eventos">Eventos</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div
                  className="p-4 rounded-xl flex items-center justify-between"
                  style={{ background: "oklch(0.82 0.19 80 / 0.10)", border: "1px solid oklch(0.82 0.19 80 / 0.25)" }}
                >
                  <div className="flex items-center gap-2" style={{ color: "oklch(0.62 0.16 66)" }}>
                    <Users className="h-5 w-5" />
                    <span className="font-semibold text-sm">Destinatários estimados</span>
                  </div>
                  <Badge
                    className="text-lg px-3 font-bold"
                    style={{ ...btnGold, boxShadow: "0 2px 8px oklch(0.82 0.19 80 / 0.3)" }}
                  >
                    {recipientCount}
                  </Badge>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* ── Conteúdo ── */}
        <TabsContent value="content" className="space-y-4">
          <Card className="border-border/60">
            <CardHeader>
              <CardTitle>Composição da Mensagem</CardTitle>
              <CardDescription>
                Use variáveis como{" "}
                <code className="text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 px-1 rounded text-xs">
                  {"{{nome_contato}}"}
                </code>{" "}
                para personalizar cada e-mail.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="sender_name">Nome do Remetente</Label>
                  <Input id="sender_name" name="sender_name" value={formData.sender_name} onChange={handleInputChange} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="sender_email">E-mail do Remetente</Label>
                  <Input id="sender_email" name="sender_email" type="email" value={formData.sender_email} onChange={handleInputChange} />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="subject">Assunto do E-mail</Label>
                <Input id="subject" name="subject" placeholder="Olá {{nome_contato}}, temos uma proposta para a {{instituicao}}" value={formData.subject} onChange={handleInputChange} />
              </div>
              <div className="space-y-2">
                <Label>Corpo do E-mail</Label>
                <RichTextEditor
                  value={formData.body}
                  onChange={(html) => setFormData((p) => ({ ...p, body: html }))}
                />
              </div>

              {/* Anexos */}
              <div className="space-y-2">
                <Label>Anexos</Label>
                <label
                  className="flex flex-col items-center justify-center gap-2 p-5 border-2 border-dashed rounded-xl cursor-pointer transition-colors hover:bg-amber-50/50 dark:hover:bg-amber-950/20 hover:border-amber-400"
                  style={{ borderColor: "oklch(0.82 0.19 80 / 0.3)" }}
                >
                  <Paperclip className="h-5 w-5 text-amber-500/70" />
                  <span className="text-sm font-medium text-muted-foreground">Clique para anexar arquivos</span>
                  <span className="text-xs text-muted-foreground/70">PDF, DOCX, PPTX, JPG, PNG — máx. 25 MB cada</span>
                  <input
                    type="file"
                    multiple
                    accept=".pdf,.doc,.docx,.ppt,.pptx,.jpg,.jpeg,.png"
                    className="hidden"
                    onChange={(e) => {
                      const MAX = 25 * 1024 * 1024;
                      const selected = Array.from(e.target.files ?? []);
                      const oversized = selected.filter((f) => f.size > MAX);
                      if (oversized.length > 0) {
                        toast.error(`Arquivo(s) muito grande(s) (máx. 25 MB): ${oversized.map((f) => f.name).join(", ")}`);
                      }
                      const valid = selected.filter((f) => f.size <= MAX);
                      setFiles((prev) => {
                        const names = new Set(prev.map((f) => f.name));
                        return [...prev, ...valid.filter((f) => !names.has(f.name))];
                      });
                      e.target.value = "";
                    }}
                  />
                </label>
                {files.length > 0 && (
                  <ul className="space-y-1.5 mt-2">
                    {files.map((file) => (
                      <li key={file.name} className="flex items-center justify-between text-sm px-3 py-2 bg-amber-50/60 dark:bg-amber-950/20 rounded-lg border border-amber-200/50 dark:border-amber-800/40">
                        <span className="truncate text-amber-800 dark:text-amber-300 flex items-center gap-2">
                          <Paperclip className="h-3.5 w-3.5 shrink-0 text-amber-500" />
                          {file.name}
                        </span>
                        <button
                          type="button"
                          onClick={() => setFiles((prev) => prev.filter((f) => f.name !== file.name))}
                          className="ml-2 text-muted-foreground hover:text-red-500 shrink-0 transition-colors"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ── Prévia ── */}
        <TabsContent value="preview" className="space-y-4">
          <Card className="max-w-2xl mx-auto shadow-xl border-border/60 overflow-hidden">
            {/* Top accent bar */}
            <div className="h-1 w-full" style={{ background: "linear-gradient(90deg, oklch(0.84 0.19 82), oklch(0.70 0.18 66))" }} />
            <CardHeader className="bg-muted/40 rounded-t-none border-b">
              <div className="text-xs text-muted-foreground space-y-1">
                <p>
                  <span className="font-semibold">De:</span>{" "}
                  <span className="text-foreground">{formData.sender_name}</span>{" "}
                  <span className="text-muted-foreground">&lt;{formData.sender_email}&gt;</span>
                </p>
                <p>
                  <span className="font-semibold">Para:</span>{" "}
                  <span className="text-foreground">{previewLead?.contact_name || "João Silva"}</span>{" "}
                  <span className="text-muted-foreground">&lt;{previewLead?.email || "contato@exemplo.com"}&gt;</span>
                </p>
              </div>
              <div className="text-base font-bold mt-3">
                {getPersonalizedBody(formData.subject, previewLead) || (
                  <span className="text-muted-foreground italic">Assunto aparecerá aqui</span>
                )}
              </div>
            </CardHeader>
            <CardContent className="py-8 px-10 min-h-[380px] text-foreground/90">
              {formData.body ? (
                <div
                  className="prose prose-sm max-w-none leading-relaxed"
                  style={{ fontFamily: "Arial, sans-serif", fontSize: "15px" }}
                  dangerouslySetInnerHTML={{
                    __html: getPersonalizedBody(formData.body + buildSignatureHtml(), previewLead),
                  }}
                />
              ) : (
                <span className="text-muted-foreground italic">Sua mensagem aparecerá aqui...</span>
              )}
            </CardContent>
            {files.length > 0 && (
              <div className="px-10 pb-6 border-t pt-4">
                <p className="text-xs text-muted-foreground mb-2 flex items-center gap-1.5">
                  <Paperclip className="h-3.5 w-3.5 text-amber-500" />
                  <span className="font-semibold text-amber-600 dark:text-amber-400">{files.length} {files.length === 1 ? "anexo" : "anexos"}</span>
                </p>
                <ul className="space-y-1">
                  {files.map((file) => (
                    <li key={file.name} className="text-sm text-muted-foreground flex items-center gap-2">
                      <Paperclip className="h-3.5 w-3.5 shrink-0 text-amber-400/60" />
                      {file.name}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </Card>
          <p className="text-center text-xs text-muted-foreground italic">
            Prévia com dados do primeiro lead da lista.
          </p>
        </TabsContent>
      </Tabs>
    </div>
  );
}
