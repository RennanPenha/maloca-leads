-- Execute este script no SQL Editor do Supabase

-- 1. Tabela de Leads
CREATE TABLE IF NOT EXISTS public.leads (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  institution_name text NOT NULL,
  contact_name text,
  email text NOT NULL,
  phone text,
  city text,
  state text,
  category text,
  subcategory text,
  status text DEFAULT 'Novo',
  tags text[],
  notes text,
  source text,
  consent_status text,
  do_not_contact boolean DEFAULT false,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  last_email_sent_at timestamp with time zone,
  total_emails_sent integer DEFAULT 0
);

-- 2. Tabela de Templates de E-mail
CREATE TABLE IF NOT EXISTS public.email_templates (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  name text NOT NULL,
  category text,
  subject text NOT NULL,
  body text NOT NULL,
  signature text,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 3. Tabela de Campanhas de E-mail
CREATE TABLE IF NOT EXISTS public.email_campaigns (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  name text NOT NULL,
  subject text NOT NULL,
  body text NOT NULL,
  sender_name text NOT NULL,
  sender_email text NOT NULL,
  reply_to text,
  status text DEFAULT 'draft', -- draft, running, paused, finished, error
  total_recipients integer DEFAULT 0,
  sent_count integer DEFAULT 0,
  error_count integer DEFAULT 0,
  pending_count integer DEFAULT 0,
  delay_seconds integer DEFAULT 90,
  daily_limit integer DEFAULT 100,
  created_by uuid REFERENCES auth.users(id),
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  started_at timestamp with time zone,
  finished_at timestamp with time zone
);

-- 4. Tabela de Fila de Envio (Recipientes da Campanha)
CREATE TABLE IF NOT EXISTS public.email_campaign_recipients (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  campaign_id uuid REFERENCES public.email_campaigns(id) ON DELETE CASCADE,
  lead_id uuid REFERENCES public.leads(id) ON DELETE CASCADE,
  personalized_subject text,
  personalized_body text,
  status text DEFAULT 'pending', -- pending, sent, error, canceled
  error_message text,
  scheduled_at timestamp with time zone DEFAULT timezone('utc'::text, now()),
  sent_at timestamp with time zone,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 5. Tabela de Anexos
CREATE TABLE IF NOT EXISTS public.email_attachments (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  campaign_id uuid REFERENCES public.email_campaigns(id) ON DELETE CASCADE,
  template_id uuid REFERENCES public.email_templates(id) ON DELETE CASCADE,
  file_name text NOT NULL,
  file_url text NOT NULL,
  file_type text,
  file_size integer,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 6. Tabela de Opt-out (Supression List)
CREATE TABLE IF NOT EXISTS public.email_suppression_list (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  email text UNIQUE NOT NULL,
  reason text,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Habilitar RLS (Row Level Security)
ALTER TABLE public.leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.email_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.email_campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.email_campaign_recipients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.email_attachments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.email_suppression_list ENABLE ROW LEVEL SECURITY;

-- Políticas de Acesso (Apenas usuários autenticados da equipe podem gerenciar)
CREATE POLICY "Permitir leitura para usuários autenticados" ON public.leads FOR SELECT TO authenticated USING (true);
CREATE POLICY "Permitir inserção para usuários autenticados" ON public.leads FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Permitir atualização para usuários autenticados" ON public.leads FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Permitir deleção para usuários autenticados" ON public.leads FOR DELETE TO authenticated USING (true);

-- Replique a mesma lógica simples (pois é uma ferramenta interna) para as outras tabelas:
CREATE POLICY "Acesso total templates" ON public.email_templates FOR ALL TO authenticated USING (true);
CREATE POLICY "Acesso total campanhas" ON public.email_campaigns FOR ALL TO authenticated USING (true);
CREATE POLICY "Acesso total recipients" ON public.email_campaign_recipients FOR ALL TO authenticated USING (true);
CREATE POLICY "Acesso total attachments" ON public.email_attachments FOR ALL TO authenticated USING (true);
CREATE POLICY "Acesso total suppression" ON public.email_suppression_list FOR ALL TO authenticated USING (true);

-- Permite que o Worker (usando a Service Role Key) acesse tudo sem passar pelo RLS
-- O Service Role Key bypassa o RLS nativamente, então não precisamos criar policy pra ele.
