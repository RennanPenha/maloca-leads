import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/service'

export async function GET() {
  const supabase = createServiceClient()

  const { data, error } = await supabase
    .from('email_campaigns')
    .select('id, name, subject, body, sender_name, sender_email, reply_to, delay_seconds, daily_limit, status, sent_count, total_recipients, created_at, started_at, finished_at, error_count')
    .order('created_at', { ascending: false })

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}

export async function POST(request: NextRequest) {
  const supabase = createServiceClient()
  const body = await request.json()
  const { campaign, categoryFilter } = body

  const { data: newCampaign, error: campError } = await supabase
    .from('email_campaigns')
    .insert([campaign])
    .select()
    .single()

  if (campError) return NextResponse.json({ error: campError.message }, { status: 500 })

  let leadQuery = supabase
    .from('leads')
    .select('id, contact_name, institution_name, city')
    .eq('do_not_contact', false)

  if (categoryFilter && categoryFilter !== 'all') {
    leadQuery = leadQuery.eq('category', categoryFilter)
  }

  const { data: targetLeads, error: leadError } = await leadQuery

  if (leadError) return NextResponse.json({ error: leadError.message }, { status: 500 })

  if (targetLeads && targetLeads.length > 0) {
    const recipients = targetLeads.map((lead) => ({
      campaign_id: newCampaign.id,
      lead_id: lead.id,
      status: 'pending',
    }))

    const { error: recError } = await supabase
      .from('email_campaign_recipients')
      .insert(recipients)

    if (recError) return NextResponse.json({ error: recError.message }, { status: 500 })

    await supabase
      .from('email_campaigns')
      .update({ total_recipients: targetLeads.length })
      .eq('id', newCampaign.id)

    newCampaign.total_recipients = targetLeads.length
  }

  return NextResponse.json(newCampaign, { status: 201 })
}
