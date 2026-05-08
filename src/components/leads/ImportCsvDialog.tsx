"use client";

import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { UploadCloud, CheckCircle2 } from "lucide-react";
import Papa from "papaparse";
import { toast } from "sonner";
import { ScrollArea } from "@/components/ui/scroll-area";

export function ImportCsvDialog({ onImportSuccess }: { onImportSuccess?: () => void }) {
  const [open, setOpen] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<unknown[]>([]);
  const [isUploading, setIsUploading] = useState(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selectedFile = e.target.files[0];
      setFile(selectedFile);

      Papa.parse(selectedFile, {
        header: true,
        skipEmptyLines: true,
        complete: (results) => {
          setPreview(results.data.slice(0, 3));
        },
      });
    }
  };

  const handleImport = async () => {
    if (!file) return;
    setIsUploading(true);

    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: async (results) => {
        try {
          const leadsToImport = (results.data as Record<string, string>[])
            .map((row) => {
              const findValue = (keywords: string[]) => {
                const key = Object.keys(row).find((k) =>
                  keywords.some((kw) =>
                    k.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").includes(kw)
                  )
                );
                return key ? row[key] : null;
              };

              return {
                institution_name:
                  findValue(["instituicao", "empresa", "organizacao", "unidade"]) ||
                  findValue(["nome"]) ||
                  "Sem Nome",
                contact_name: findValue(["contato", "pessoa", "responsavel"]) || findValue(["nome"]),
                email: findValue(["email", "e-mail", "correio"]),
                phone: findValue(["telefone", "celular", "whatsapp", "fone"]),
                category: findValue(["categoria", "tipo", "grupo"]) || "Outros",
                status: "Novo",
              };
            })
            .filter((lead) => lead.email && lead.email.includes("@"));

          if (leadsToImport.length === 0) {
            toast.error("Nenhum lead com e-mail válido encontrado. Verifique os nomes das colunas.");
            setIsUploading(false);
            return;
          }

          const res = await fetch("/api/leads/import", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ leads: leadsToImport }),
          });

          if (!res.ok) {
            const err = await res.json();
            throw new Error(err.error ?? "Erro desconhecido");
          }

          const { count } = await res.json();
          toast.success(`${count} leads importados com sucesso!`);
          setOpen(false);
          setFile(null);
          setPreview([]);
          onImportSuccess?.();
        } catch (error: unknown) {
          const message = error instanceof Error ? error.message : "Erro desconhecido";
          toast.error(`Erro na importação: ${message}`);
        } finally {
          setIsUploading(false);
        }
      },
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button variant="outline" className="flex items-center gap-2" />}>
        <UploadCloud className="h-4 w-4" />
        Importar CSV
      </DialogTrigger>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Importar Leads via CSV</DialogTitle>
          <DialogDescription>
            Faça upload de uma planilha CSV com colunas como: institution_name, contact_name, email, phone, category.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 py-4">
          <label
            htmlFor="dropzone-file"
            className="flex flex-col items-center justify-center w-full h-40 border-2 border-dashed rounded-lg cursor-pointer bg-neutral-50 dark:bg-neutral-900 hover:bg-neutral-100 dark:border-neutral-800 dark:hover:border-neutral-700 transition-colors"
          >
            <div className="flex flex-col items-center justify-center pt-5 pb-6">
              <UploadCloud className="w-8 h-8 mb-4 text-neutral-500 dark:text-neutral-400" />
              <p className="mb-2 text-sm text-neutral-500 dark:text-neutral-400">
                <span className="font-semibold">Clique para enviar</span> ou arraste e solte
              </p>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">Apenas arquivos .CSV</p>
            </div>
            <input
              id="dropzone-file"
              type="file"
              accept=".csv"
              className="hidden"
              onChange={handleFileChange}
            />
          </label>

          {file && (
            <div className="flex items-center gap-2 text-sm text-emerald-600 dark:text-emerald-400 font-medium bg-emerald-50 dark:bg-emerald-950/30 p-3 rounded-md border border-emerald-200 dark:border-emerald-900">
              <CheckCircle2 className="h-4 w-4" />
              Arquivo selecionado: {file.name}
            </div>
          )}

          {preview.length > 0 && (
            <div className="space-y-2">
              <h4 className="text-sm font-medium text-neutral-900 dark:text-neutral-100">
                Prévia (3 primeiras linhas)
              </h4>
              <ScrollArea className="h-32 rounded-md border dark:border-neutral-800">
                <div className="p-4">
                  <pre className="text-xs text-neutral-500">{JSON.stringify(preview, null, 2)}</pre>
                </div>
              </ScrollArea>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={() => setOpen(false)} disabled={isUploading}>
            Cancelar
          </Button>
          <Button
            onClick={handleImport}
            disabled={!file || isUploading}
            className="bg-indigo-600 hover:bg-indigo-700 text-white"
          >
            {isUploading ? "Processando..." : "Confirmar Importação"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
