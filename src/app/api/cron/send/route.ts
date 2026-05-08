import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/service'
import { sendCampaignBatch } from '@/lib/send-campaign'

export async function GET(request: NextRequest) {
  const auth = request.headers.get('authorization')
  if (auth !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const supabase = createServiceClient()

  const { data: campaigns, error } = await supabase
    .from('email_campaigns')
    .select('id')
    .eq('status', 'running')

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  if (!campaigns?.length) return NextResponse.json({ message: 'No running campaigns' })

  const results = await Promise.all(
    campaigns.map((c) => sendCampaignBatch(c.id).then((r) => ({ id: c.id, ...r })))
  )

  return NextResponse.json({ processed: results })
}
