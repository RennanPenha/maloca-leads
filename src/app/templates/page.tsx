"use client";

import { useState, useEffect, useCallback } from "react";
import { Plus, FileText, Loader2, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { toast } from "sonner";

interface Template {
  id: string;
  name: string;
  category: string;
  subject: string;
  body: string;
  created_at: string;
}

const CATEGORIES = ["Geral", "SESC", "Escolas", "ONGs", "Secretarias de Cultura", "Secretarias de Educação", "Empresas", "Editais", "Eventos"];

export default function TemplatesPage() {
  const [templates, setTemplates] = useState<Template[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ name: "", category: "Geral", subject: "", body: "" });

  const fetchTemplates = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/templates");
      if (!res.ok) throw new Error();
      setTemplates(await res.json());
    } catch {
      toast.error("Erro ao carregar templates");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchTemplates(); }, [fetchTemplates]);

  const handleSave = async () => {
    if (!form.name || !form.subject || !form.body) {
      toast.error("Preencha nome, assunto e corpo do template");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/templates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error ?? "Erro desconhecido");
      }
      toast.success("Template criado!");
      setOpen(false);
      setForm({ name: "", category: "Geral", subject: "", body: "" });
      fetchTemplates();
    } catch (error: unknown) {
      toast.error(`Erro: ${error instanceof Error ? error.message : "Erro desconhecido"}`);
    } finally {
      setSaving(false);
    }
  };

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast.success(`${label} copiado!`);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-amber-gradient">Templates</h1>
          <p className="text-muted-foreground mt-1">Modele suas mensagens, assinaturas e variáveis.</p>
        </div>

        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger
            render={
              <Button
                className="gap-2 transition-all duration-200 hover:scale-[1.02] active:scale-[0.98]"
                style={{
                  background: "linear-gradient(135deg, oklch(0.84 0.19 82), oklch(0.70 0.18 66))",
                  color: "oklch(0.12 0.04 52)",
                  boxShadow: "0 2px 12px oklch(0.82 0.19 80 / 0.35)",
                }}
              />
            }
          >
            <Plus className="h-4 w-4" />
            Criar Template
          </DialogTrigger>

          <DialogContent className="sm:max-w-2xl">
            <DialogHeader>
              <DialogTitle>Novo Template</DialogTitle>
              <DialogDescription>
                Crie um modelo reutilizável. Use{" "}
                <code className="text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 px-1 rounded">
                  {"{{nome_contato}}"}
                </code>
                ,{" "}
                <code className="text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 px-1 rounded">
                  {"{{instituicao}}"}
                </code>{" "}
                e{" "}
                <code className="text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 px-1 rounded">
                  {"{{cidade}}"}
                </code>{" "}
                como variáveis.
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="t-name">Nome do Template</Label>
                  <Input
                    id="t-name"
                    placeholder="Ex: Apresentação Institucional"
                    value={form.name}
                    onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Categoria</Label>
                  <Select value={form.category} onValueChange={(v) => setForm((p) => ({ ...p, category: v ?? "Geral" }))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="t-subject">Assunto</Label>
                <Input
                  id="t-subject"
                  placeholder="Olá {{nome_contato}}, temos uma proposta..."
                  value={form.subject}
                  onChange={(e) => setForm((p) => ({ ...p, subject: e.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <Label htmlFor="t-body">Corpo do E-mail</Label>
                  <div className="flex gap-1">
                    {["{{nome_contato}}", "{{instituicao}}", "{{cidade}}"].map((v) => (
                      <Badge
                        key={v}
                        variant="outline"
                        className="cursor-pointer text-xs hover:bg-amber-50 hover:text-amber-700 hover:border-amber-300 dark:hover:bg-amber-950/30 dark:hover:text-amber-400 transition-colors"
                        onClick={() => setForm((p) => ({ ...p, body: p.body + " " + v }))}
                      >
                        + {v.replace(/\{\{|\}\}/g, "")}
                      </Badge>
                    ))}
                  </div>
                </div>
                <Textarea
                  id="t-body"
                  rows={10}
                  placeholder="Escreva o corpo do e-mail..."
                  value={form.body}
                  onChange={(e) => setForm((p) => ({ ...p, body: e.target.value }))}
                  className="font-sans text-base leading-relaxed"
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="ghost" onClick={() => setOpen(false)} disabled={saving}>Cancelar</Button>
              <Button
                style={{ background: "linear-gradient(135deg, oklch(0.84 0.19 82), oklch(0.70 0.18 66))", color: "oklch(0.12 0.04 52)" }}
                onClick={handleSave}
                disabled={saving}
              >
                {saving ? "Salvando..." : "Salvar Template"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {/* Content */}
      {loading ? (
        <div className="flex items-center justify-center py-20 text-muted-foreground gap-2">
          <Loader2 className="h-6 w-6 animate-spin text-amber-500" />
          Carregando templates...
        </div>
      ) : templates.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-muted-foreground gap-4">
          <div
            className="h-16 w-16 rounded-2xl flex items-center justify-center animate-float"
            style={{ background: "oklch(0.82 0.19 80 / 0.12)", border: "1px solid oklch(0.82 0.19 80 / 0.25)" }}
          >
            <FileText className="h-7 w-7 text-amber-500" />
          </div>
          <p>Nenhum template criado ainda.</p>
          <Button variant="outline" onClick={() => setOpen(true)} className="gap-2 hover:border-amber-400 hover:text-amber-700">
            <Plus className="h-4 w-4" /> Criar primeiro template
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {templates.map((template) => (
            <Card
              key={template.id}
              className="card-hover border-border/60 group overflow-hidden"
            >
              <div
                className="h-1 w-full transition-all duration-300 group-hover:h-1.5"
                style={{ background: "linear-gradient(90deg, oklch(0.84 0.19 82), oklch(0.70 0.18 66))" }}
              />
              <CardHeader className="pb-3 pt-4">
                <div className="flex justify-between items-start mb-1">
                  <Badge
                    variant="outline"
                    className="text-xs bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/30 dark:text-amber-400 dark:border-amber-800"
                  >
                    {template.category}
                  </Badge>
                  <FileText className="h-4 w-4 text-muted-foreground group-hover:text-amber-500 transition-colors" />
                </div>
                <CardTitle className="text-lg">{template.name}</CardTitle>
                <CardDescription className="line-clamp-2 mt-1 text-xs">
                  {template.subject}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="text-xs font-mono bg-muted/60 p-2.5 rounded-lg text-muted-foreground line-clamp-3 leading-relaxed">
                  {template.body || "Sem corpo definido"}
                </div>
                <div className="flex gap-2 pt-1">
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1 text-xs hover:border-amber-400 hover:text-amber-700 dark:hover:text-amber-400 transition-colors"
                    onClick={() => copyToClipboard(template.subject, "Assunto")}
                  >
                    Copiar assunto
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1 text-xs hover:border-amber-400 hover:text-amber-700 dark:hover:text-amber-400 transition-colors"
                    onClick={() => copyToClipboard(template.body, "Corpo")}
                  >
                    Copiar corpo
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-muted-foreground hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
                    title="Excluir template"
                    onClick={async () => {
                      if (!confirm("Excluir este template?")) return;
                      try {
                        const res = await fetch(`/api/templates/${template.id}`, { method: "DELETE" });
                        if (!res.ok) throw new Error();
                        toast.success("Template excluído");
                        fetchTemplates();
                      } catch {
                        toast.error("Erro ao excluir template");
                      }
                    }}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
