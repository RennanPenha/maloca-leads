"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { toast } from "sonner";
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

const EMPTY = {
  institution_name: "",
  contact_name: "",
  email: "",
  phone: "",
  city: "",
  state: "",
  category: "",
  status: "Novo",
};

export function NewLeadDialog({ onSuccess }: { onSuccess?: () => void }) {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(EMPTY);

  const set = (field: string, value: string) =>
    setForm((prev) => ({ ...prev, [field]: value }));

  const handleInput = (e: React.ChangeEvent<HTMLInputElement>) =>
    set(e.target.name, e.target.value);

  const handleSubmit = async () => {
    if (!form.institution_name || !form.email) {
      toast.error("Preencha Instituição e E-mail");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error ?? "Erro ao salvar");
      }

      toast.success("Lead adicionado!");
      setForm(EMPTY);
      setOpen(false);
      onSuccess?.();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro desconhecido");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button className="bg-indigo-600 hover:bg-indigo-700 text-white gap-2" />}>
        <Plus className="h-4 w-4" />
        Novo Lead
      </DialogTrigger>

      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Novo Lead</DialogTitle>
        </DialogHeader>

        <div className="grid gap-4 py-2">
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2 space-y-1">
              <Label htmlFor="institution_name">Instituição *</Label>
              <Input
                id="institution_name"
                name="institution_name"
                value={form.institution_name}
                onChange={handleInput}
                placeholder="Ex: SESC Belém"
              />
            </div>
            <div className="col-span-2 space-y-1">
              <Label htmlFor="contact_name">Nome do Contato</Label>
              <Input
                id="contact_name"
                name="contact_name"
                value={form.contact_name}
                onChange={handleInput}
                placeholder="Ex: João Silva"
              />
            </div>
            <div className="col-span-2 space-y-1">
              <Label htmlFor="email">E-mail *</Label>
              <Input
                id="email"
                name="email"
                type="email"
                value={form.email}
                onChange={handleInput}
                placeholder="contato@instituicao.com"
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="phone">Telefone</Label>
              <Input
                id="phone"
                name="phone"
                value={form.phone}
                onChange={handleInput}
                placeholder="(91) 99999-9999"
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="city">Cidade</Label>
              <Input
                id="city"
                name="city"
                value={form.city}
                onChange={handleInput}
                placeholder="Belém"
              />
            </div>
            <div className="space-y-1">
              <Label>Categoria</Label>
              <Select value={form.category} onValueChange={(v) => set("category", v ?? "")}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione" />
                </SelectTrigger>
                <SelectContent>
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
            <div className="space-y-1">
              <Label>Status</Label>
              <Select value={form.status} onValueChange={(v) => set("status", v ?? "Novo")}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Novo">Novo</SelectItem>
                  <SelectItem value="Qualificado">Qualificado</SelectItem>
                  <SelectItem value="Contatado">Contatado</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)} disabled={saving}>
            Cancelar
          </Button>
          <Button
            className="bg-indigo-600 hover:bg-indigo-700 text-white"
            onClick={handleSubmit}
            disabled={saving}
          >
            {saving ? "Salvando..." : "Adicionar Lead"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
