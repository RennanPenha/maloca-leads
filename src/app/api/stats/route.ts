import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/service'

export async function GET() {
  const supabase = createServiceClient()

  const now = new Date()
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString()

  const [
    { count: totalLeads },
    { count: emailsSentThisMonth },
    { count: activeCampaigns },
    { count: errorCount },
    { data: recentCampaigns },
  ] = await Promise.all([
    supabase.from('leads').select('*', { count: 'exact', head: true }),
    supabase
      .from('email_campaign_recipients')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'sent')
      .gte('sent_at', startOfMonth),
    supabase
      .from('email_campaigns')
      .select('*', { count: 'exact', head: true })
      .in('status', ['running', 'paused']),
    supabase
      .from('email_campaign_recipients')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'error'),
    supabase
      .from('email_campaigns')
      .select('id, name, status, sent_count, total_recipients, created_at')
      .order('created_at', { ascending: false })
      .limit(5),
  ])

  return NextResponse.json({
    totalLeads: totalLeads ?? 0,
    emailsSentThisMonth: emailsSentThisMonth ?? 0,
    activeCampaigns: activeCampaigns ?? 0,
    errorCount: errorCount ?? 0,
    recentCampaigns: recentCampaigns ?? [],
  })
}
