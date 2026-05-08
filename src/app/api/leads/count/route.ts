import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/service'

export async function GET(request: NextRequest) {
  const supabase = createServiceClient()
  const { searchParams } = new URL(request.url)
  const category = searchParams.get('category') ?? 'all'

  let query = supabase
    .from('leads')
    .select('*', { count: 'exact', head: true })
    .eq('do_not_contact', false)

  if (category !== 'all') {
    query = query.eq('category', category)
  }

  const { count, error } = await query

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ count: count ?? 0 })
}
