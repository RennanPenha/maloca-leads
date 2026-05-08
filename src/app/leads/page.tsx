"use client";

import { useState, useEffect, useCallback } from "react";
import { Search, Filter, Loader2, Users } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ImportCsvDialog } from "@/components/leads/ImportCsvDialog";
import { NewLeadDialog } from "@/components/leads/NewLeadDialog";
import { ViewLeadDialog } from "@/components/leads/ViewLeadDialog";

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
  created_at: string;
}

const statusColors: Record<string, string> = {
  Novo:        "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-400",
  Qualificado: "bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-400",
  Contatado:   "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400",
};

export default function LeadsPage() {
  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchLeads = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ search: searchTerm, category: categoryFilter });
      const res = await fetch(`/api/leads?${params}`);
      if (!res.ok) throw new Error("Falha ao carregar leads");
      setLeads(await res.json());
    } catch (error) {
      console.error("Erro ao carregar leads:", error);
    } finally {
      setLoading(false);
    }
  }, [searchTerm, categoryFilter]);

  useEffect(() => {
    const timer = setTimeout(fetchLeads, 300);
    return () => clearTimeout(timer);
  }, [fetchLeads]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-amber-gradient">Leads</h1>
          <p className="text-muted-foreground mt-1">Gerencie sua base de contatos institucionais.</p>
        </div>
        <div className="flex items-center gap-2">
          <ImportCsvDialog onImportSuccess={fetchLeads} />
          <NewLeadDialog onSuccess={fetchLeads} />
        </div>
      </div>

      {/* Filtros */}
      <div className="bg-card border border-border/60 p-4 rounded-xl shadow-sm flex flex-col md:flex-row gap-4 items-center justify-between">
        <div className="flex flex-1 gap-4 w-full md:w-auto">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Buscar por nome ou e-mail..."
              className="pl-9 transition-shadow focus:shadow-[0_0_0_2px_oklch(0.82_0.19_80_/_0.25)]"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <Select value={categoryFilter} onValueChange={(v) => setCategoryFilter(v ?? "all")}>
            <SelectTrigger className="w-[190px]">
              <Filter className="h-4 w-4 mr-2 text-muted-foreground shrink-0" />
              <SelectValue placeholder="Categoria" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas categorias</SelectItem>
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
        <div className="text-sm text-muted-foreground">
          <span className="font-semibold text-foreground">{leads.length}</span> leads encontrados
        </div>
      </div>

      {/* Tabela */}
      <div className="rounded-xl border border-border/60 overflow-hidden shadow-sm bg-card">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/50 hover:bg-muted/50">
              <TableHead className="font-semibold">Instituição / Nome</TableHead>
              <TableHead className="font-semibold">E-mail</TableHead>
              <TableHead className="font-semibold">Categoria</TableHead>
              <TableHead className="font-semibold">Status</TableHead>
              <TableHead className="text-right font-semibold">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center py-16">
                  <div className="flex items-center justify-center gap-2 text-muted-foreground">
                    <Loader2 className="h-5 w-5 animate-spin text-amber-500" />
                    Carregando leads...
                  </div>
                </TableCell>
              </TableRow>
            ) : leads.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center py-16">
                  <div className="flex flex-col items-center gap-3 text-muted-foreground">
                    <Users className="h-10 w-10 text-amber-500/30" />
                    <p>Nenhum lead encontrado. Importe um CSV ou adicione manualmente.</p>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              leads.map((lead) => (
                <TableRow key={lead.id} className="transition-colors hover:bg-muted/30">
                  <TableCell>
                    <div className="font-medium">{lead.institution_name}</div>
                    <div className="text-sm text-muted-foreground">{lead.contact_name}</div>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{lead.email}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/30 dark:text-amber-400 dark:border-amber-800">
                      {lead.category || "—"}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge className={statusColors[lead.status] ?? "bg-stone-100 text-stone-600"}>
                      {lead.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <ViewLeadDialog lead={lead} onUpdate={fetchLeads} />
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
