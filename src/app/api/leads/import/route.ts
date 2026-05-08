import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/service'

export async function POST(request: NextRequest) {
  const supabase = createServiceClient()
  const body = await request.json()
  const { leads } = body as { leads: Record<string, string>[] }

  if (!leads || leads.length === 0) {
    return NextResponse.json({ error: 'Nenhum lead fornecido' }, { status: 400 })
  }

  const { data, error } = await supabase.from('leads').insert(leads).select()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ count: data?.length ?? 0 }, { status: 201 })
}
