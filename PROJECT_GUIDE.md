# Maloca Mail - Disparador de Leads Interno

Plataforma robusta para gestão de leads e disparos de e-mails individualizados e personalizados para a Maloca Games.

## 🚀 Tecnologias (Stack)
- **Framework:** Next.js 16+ (App Router)
- **Linguagem:** TypeScript
- **Banco de Dados & Auth:** Supabase (PostgreSQL)
- **UI & Estilização:** Tailwind CSS v4 + shadcn/ui (Base UI version)
- **Ícones:** Lucide React
- **Processamento de CSV:** PapaParse
- **Provedor de E-mail:** Resend (Configuração pendente)

---

## 📂 Estrutura de Pastas Chave
- `/src/app`: Rotas e páginas (Leads, Campaigns, Templates).
- `/src/components`: Componentes reutilizáveis (Sidebar, Diálogos).
- `/src/lib/supabase`: Configuração dos clientes de banco de dados (Client/Server).
- `/database_schema.sql`: Script de criação de tabelas e políticas RLS.

---

## 💾 Modelo de Dados (Supabase)

### 1. `leads`
Armazena os contatos. Possui campos de instituição, contato, e-mail, telefone, categoria, subcategoria e status.
- **Destaque:** Campo `do_not_contact` para controle de Opt-out.

### 2. `email_campaigns`
Armazena o cabeçalho das campanhas de disparo.
- Campos: Assunto, Corpo (com tags `{{variables}}`), Delay de envio e Limites diários.

### 3. `email_campaign_recipients`
A **Fila de Envio**. Cada lead de uma campanha gera um registro aqui com status `pending`, `sent` ou `error`.

---

## 🛠️ Funcionalidades Implementadas

### 1. Gestão de Leads
- **Listagem Real:** Busca direta do Supabase com carregamento de estado (loading).
- **Filtros Avançados:** Filtro por categoria e busca textual (ilike) por nome ou e-mail.
- **Importador de CSV Inteligente:** Localizado em `src/components/leads/ImportCsvDialog.tsx`. 
  - Possui mapeamento flexível (Regex/Keywords) que identifica colunas de e-mail e nome mesmo que o CSV tenha nomes variados (Ex: "E-mail", "Email", "Correio").
  - Suporta ponto e vírgula (;) e vírgula (,) automaticamente.

### 2. Gestão de Campanhas
- **Criação de Campanhas:** Tela em `src/app/campaigns/new/page.tsx`.
- **Personalização Dinâmica:** Suporte a tags `{{nome_contato}}`, `{{instituicao}}` e `{{cidade}}`.
- **Sistema de Prévia:** Visualização real de como o e-mail será enviado antes de confirmar.
- **Cálculo de Público:** Contador em tempo real de quantos destinatários o filtro selecionado irá atingir.

---

## 🎨 Padrão Visual (UI/UX)
O projeto segue a linha **Premium/Dark Mode**, utilizando o novo shadcn/ui baseado em **Base UI**.
- **Sidebar:** Navegação fixa à esquerda.
- **Feedback:** Uso intensivo de `sonner` para toasts de sucesso/erro.
- **Componentes:** Todos os triggers de Dialog/Select usam a prop `render` (padrão Base UI) em vez de `asChild`.

---

## 🚧 Próximos Passos (Roadmap)
1. **Integração Resend:** Implementar o envio real no `src/app/api/send/route.ts`.
2. **Worker de Fila:** Criar um processador que percorra a tabela `email_campaign_recipients` e dispare os e-mails respeitando o `delay_seconds`.
3. **Gestão de Anexos:** Implementar o upload de arquivos para o Supabase Storage e vincular às campanhas.
4. **Histórico:** Tela detalhada de log de envios e erros.

---

## 🔑 Configuração (Environment Variables)
O arquivo `.env.local` deve conter:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` (Para scripts de importação e Workers)
- `RESEND_API_KEY`
