import { NextRequest, NextResponse } from 'next/server'
import { sendSingleRecipient } from '@/lib/send-campaign'

export async function POST(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string; recipientId: string }> }
) {
  const { id, recipientId } = await params
  const result = await sendSingleRecipient(id, recipientId)

  if ('error' in result) {
    return NextResponse.json({ error: result.error }, { status: 400 })
  }

  return NextResponse.json(result)
}
