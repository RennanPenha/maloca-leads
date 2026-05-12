import { NextRequest, NextResponse } from 'next/server'
import { sendCampaignBatch } from '@/lib/send-campaign'

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const body = await request.json().catch(() => ({}))
  const result = await sendCampaignBatch(id, body.force === true)

  if ('error' in result) {
    return NextResponse.json({ error: result.error }, { status: 400 })
  }

  return NextResponse.json(result)
}
