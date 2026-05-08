"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

interface Lead {
  id: string;
  institution_name: string;
  contact_name: string;
  email: string;
  phone: string;
  city: string;
  state: string;
  category: string;
  status: string;
  notes: string;
}

export function ViewLeadDialog({ lead, onUpdate }: { lead: Lead; onUpdate?: () => void }) {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<Lead>(lead);

  const set = (field: keyof Lead, value: string) =>
    setForm((prev) => ({ ...prev, [field]: value }));

  const handleInput = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    set(e.target.name as keyof Lead, e.target.value);

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetch(`/api/leads/${lead.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (!res.ok) throw new Error((await res.json()).error ?? "Erro ao salvar");
      toast.success("Lead atualizado!");
      setEditing(false);
      onUpdate?.();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro desconhecido");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm("Excluir este lead permanentemente?")) return;
    try {
      const res = await fetch(`/api/leads/${lead.id}`, { method: "DELETE" });
      if (!res.ok) throw new Error();
      toast.success("Lead excluído");
      setOpen(false);
      onUpdate?.();
    } catch {
      toast.error("Erro ao excluir lead");
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (!o) setEditing(false); }}>
      <DialogTrigger render={<Button variant="ghost" size="sm" className="text-indigo-600 dark:text-indigo-400" />}>
        Ver
      </DialogTrigger>

      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-between pr-6">
            <span>{form.institution_name}</span>
            <button
              onClick={() => setEditing((e) => !e)}
              className="text-neutral-400 hover:text-indigo-500 transition-colors"
              title="Editar"
            >
              <Pencil className="h-4 w-4" />
            </button>
          </DialogTitle>
        </DialogHeader>

        <div className="grid gap-3 py-2">
          {editing ? (
            <>
              <div className="space-y-1">
                <Label>Instituição</Label>
                <Input name="institution_name" value={form.institution_name} onChange={handleInput} />
              </div>
              <div className="space-y-1">
                <Label>Nome do Contato</Label>
                <Input name="contact_name" value={form.contact_name ?? ""} onChange={handleInput} />
              </div>
              <div className="space-y-1">
                <Label>E-mail</Label>
                <Input name="email" type="email" value={form.email} onChange={handleInput} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label>Telefone</Label>
                  <Input name="phone" value={form.phone ?? ""} onChange={handleInput} />
                </div>
                <div className="space-y-1">
                  <Label>Cidade</Label>
                  <Input name="city" value={form.city ?? ""} onChange={handleInput} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label>Categoria</Label>
                  <Select value={form.category ?? ""} onValueChange={(v) => set("category", v ?? "")}>
                    <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                    <SelectContent>
                      {["SESC","Escolas","ONGs","Secretarias de Cultura","Secretarias de Educação","Empresas","Eventos"].map((c) => (
                        <SelectItem key={c} value={c}>{c}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label>Status</Label>
                  <Select value={form.status ?? "Novo"} onValueChange={(v) => set("status", v ?? "Novo")}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Novo">Novo</SelectItem>
                      <SelectItem value="Qualificado">Qualificado</SelectItem>
                      <SelectItem value="Contatado">Contatado</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </>
          ) : (
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
              <dt className="text-neutral-500">Contato</dt>
              <dd className="font-medium">{form.contact_name || "—"}</dd>
              <dt className="text-neutral-500">E-mail</dt>
              <dd className="text-indigo-600 break-all">{form.email}</dd>
              <dt className="text-neutral-500">Telefone</dt>
              <dd>{form.phone || "—"}</dd>
              <dt className="text-neutral-500">Cidade</dt>
              <dd>{form.city || "—"}</dd>
              <dt className="text-neutral-500">Categoria</dt>
              <dd>{form.category || "—"}</dd>
              <dt className="text-neutral-500">Status</dt>
              <dd>{form.status || "—"}</dd>
            </dl>
          )}
        </div>

        <DialogFooter>
          <Button
            variant="ghost"
            size="sm"
            className="text-red-500 hover:text-red-600 mr-auto"
            onClick={handleDelete}
          >
            <Trash2 className="h-4 w-4 mr-1" />
            Excluir
          </Button>
          {editing ? (
            <>
              <Button variant="outline" onClick={() => { setEditing(false); setForm(lead); }} disabled={saving}>
                Cancelar
              </Button>
              <Button className="bg-indigo-600 hover:bg-indigo-700 text-white" onClick={handleSave} disabled={saving}>
                {saving ? "Salvando..." : "Salvar"}
              </Button>
            </>
          ) : (
            <Button variant="outline" onClick={() => setOpen(false)}>Fechar</Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
