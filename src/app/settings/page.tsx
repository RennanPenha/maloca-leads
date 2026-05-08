"use client";

import { useState, useEffect } from "react";
import { Save, Mail, Clock, ShieldCheck, Info, Pen } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";

const STORAGE_KEY = "malocomail_settings";

const DEFAULTS = {
  senderName: "Maloca Games",
  senderEmail: "contato@malocagames.com",
  replyTo: "comercial.malocagames@gmail.com",
  defaultDelay: "120",
  defaultDailyLimit: "100",
  signatureName: "",
  signatureLogoUrl: "",
};

const btnGold = {
  background: "linear-gradient(135deg, oklch(0.84 0.19 82), oklch(0.70 0.18 66))",
  color: "oklch(0.12 0.04 52)",
  boxShadow: "0 2px 12px oklch(0.82 0.19 80 / 0.35)",
} as React.CSSProperties;

export default function SettingsPage() {
  const [settings, setSettings] = useState(DEFAULTS);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) setSettings({ ...DEFAULTS, ...JSON.parse(saved) });
    } catch {}
  }, []);

  const set = (field: string, value: string) =>
    setSettings((prev) => ({ ...prev, [field]: value }));

  const handleSave = () => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
      toast.success("Configurações salvas!");
    } catch {
      toast.error("Erro ao salvar configurações");
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-amber-gradient">Configurações</h1>
        <p className="text-muted-foreground mt-1">Personalize os padrões de envio da plataforma.</p>
      </div>

      <Card className="border-border/60 card-hover">
        <CardHeader>
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-amber-500/15 flex items-center justify-center">
              <Mail className="h-4 w-4 text-amber-600 dark:text-amber-400" />
            </div>
            <CardTitle>Remetente Padrão</CardTitle>
          </div>
          <CardDescription>Dados usados como padrão ao criar novas campanhas.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="sender-name">Nome do Remetente</Label>
            <Input id="sender-name" value={settings.senderName} onChange={(e) => set("senderName", e.target.value)} placeholder="Ex: Maloca Games" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="sender-email">E-mail do Remetente</Label>
            <Input id="sender-email" type="email" value={settings.senderEmail} onChange={(e) => set("senderEmail", e.target.value)} placeholder="noreply@malocagames.com" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="reply-to">Reply-To (onde chegam as respostas)</Label>
            <Input id="reply-to" type="email" value={settings.replyTo} onChange={(e) => set("replyTo", e.target.value)} placeholder="comercial.malocagames@gmail.com" />
          </div>
        </CardContent>
      </Card>

      <Card className="border-border/60 card-hover">
        <CardHeader>
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-amber-500/15 flex items-center justify-center">
              <Clock className="h-4 w-4 text-amber-600 dark:text-amber-400" />
            </div>
            <CardTitle>Limites de Envio</CardTitle>
          </div>
          <CardDescription>Configurações de segurança para evitar bloqueios pelos provedores.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="delay">Intervalo Padrão (segundos)</Label>
              <Input id="delay" type="number" min="30" value={settings.defaultDelay} onChange={(e) => set("defaultDelay", e.target.value)} />
              <p className="text-xs text-muted-foreground">Mínimo recomendado: 90s entre envios</p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="daily-limit">Limite Diário Padrão</Label>
              <Input id="daily-limit" type="number" min="1" value={settings.defaultDailyLimit} onChange={(e) => set("defaultDailyLimit", e.target.value)} />
              <p className="text-xs text-muted-foreground">Máximo recomendado: 100–200/dia</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="border-border/60 card-hover">
        <CardHeader>
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-amber-500/15 flex items-center justify-center">
              <Pen className="h-4 w-4 text-amber-600 dark:text-amber-400" />
            </div>
            <CardTitle>Assinatura de E-mail</CardTitle>
          </div>
          <CardDescription>Aparece ao final de cada e-mail enviado.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="signature-name">Nome na Assinatura</Label>
            <Input
              id="signature-name"
              placeholder="Ex: Karoline Santos"
              value={settings.signatureName}
              onChange={(e) => set("signatureName", e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="signature-logo">URL da Logo</Label>
            <Input
              id="signature-logo"
              placeholder="https://... (URL pública da imagem)"
              value={settings.signatureLogoUrl}
              onChange={(e) => set("signatureLogoUrl", e.target.value)}
            />
            <p className="text-xs text-muted-foreground">
              Cole aqui a URL pública da logo (ex: do Supabase Storage ou site). Altura recomendada: 48px.
            </p>
          </div>
          {(settings.signatureName || settings.signatureLogoUrl) && (
            <div className="p-4 rounded-xl border bg-muted/30 space-y-2">
              <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide">Prévia</p>
              <div className="flex items-center gap-3">
                {settings.signatureLogoUrl && (
                  <img src={settings.signatureLogoUrl} alt="Logo" className="h-10 object-contain" />
                )}
                <div>
                  <p className="font-semibold text-sm">{settings.signatureName || "Nome"}</p>
                  <p className="text-xs text-muted-foreground">Maloca Games</p>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="border-border/60 card-hover">
        <CardHeader>
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-amber-500/15 flex items-center justify-center">
              <ShieldCheck className="h-4 w-4 text-amber-600 dark:text-amber-400" />
            </div>
            <CardTitle>Informações do Sistema</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-center justify-between py-2.5 border-b border-border/50">
            <span className="text-sm text-muted-foreground">Versão da plataforma</span>
            <Badge variant="outline" className="text-xs">v0.1.0</Badge>
          </div>
          <div className="flex items-center justify-between py-2.5 border-b border-border/50">
            <span className="text-sm text-muted-foreground">Banco de dados</span>
            <Badge className="bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400 text-xs">Supabase conectado</Badge>
          </div>
          <div className="flex items-center justify-between py-2.5">
            <span className="text-sm text-muted-foreground">Serviço de e-mail</span>
            <Badge className="bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400 text-xs">Resend · malocagames.com</Badge>
          </div>
          <div
            className="mt-4 p-3 rounded-xl border flex gap-2"
            style={{ background: "oklch(0.82 0.19 80 / 0.08)", borderColor: "oklch(0.82 0.19 80 / 0.25)" }}
          >
            <Info className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <p className="text-xs text-amber-700 dark:text-amber-400/90">
              Respostas dos leads chegam em{" "}
              <strong>comercial.malocagames@gmail.com</strong> via Reply-To. O domínio{" "}
              <strong>malocagames.com</strong> está verificado no Resend.
            </p>
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button
          style={btnGold}
          className="gap-2 transition-all duration-200 hover:scale-[1.02] active:scale-[0.98]"
          onClick={handleSave}
        >
          <Save className="h-4 w-4" />
          Salvar Configurações
        </Button>
      </div>
    </div>
  );
}
