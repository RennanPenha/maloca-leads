import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/service'

const BUCKET = 'campaign-attachments'
const MAX_FILE_SIZE = 25 * 1024 * 1024 // 25 MB

async function ensureBucket(supabase: ReturnType<typeof createServiceClient>) {
  const { error } = await supabase.storage.createBucket(BUCKET, {
    public: false,
    fileSizeLimit: MAX_FILE_SIZE,
  })
  if (error && !error.message.includes('already exists')) {
    throw error
  }
  // keep size limit in sync even if bucket already existed
  await supabase.storage.updateBucket(BUCKET, { fileSizeLimit: MAX_FILE_SIZE })
}

export async function POST(request: NextRequest) {
  const supabase = createServiceClient()

  const formData = await request.formData()
  const file = formData.get('file') as File | null
  const campaignId = formData.get('campaign_id') as string | null

  if (!file || !campaignId) {
    return NextResponse.json({ error: 'file e campaign_id são obrigatórios' }, { status: 400 })
  }

  try {
    await ensureBucket(supabase)
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Erro ao criar bucket'
    console.error('[attachments] ensureBucket falhou:', msg)
    return NextResponse.json({ error: msg }, { status: 500 })
  }

  const bytes = await file.arrayBuffer()
  const safeName = file.name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')   // remove diacritics
    .replace(/[^a-zA-Z0-9._-]/g, '_') // replace unsafe chars
  const filePath = `${campaignId}/${Date.now()}-${safeName}`

  const { error: uploadError } = await supabase.storage
    .from(BUCKET)
    .upload(filePath, bytes, { contentType: file.type })

  if (uploadError) {
    console.error('[attachments] upload falhou:', uploadError.message)
    return NextResponse.json({ error: uploadError.message }, { status: 500 })
  }

  const { data, error } = await supabase
    .from('email_attachments')
    .insert({
      campaign_id: campaignId,
      file_name: file.name,
      file_url: filePath,
      file_type: file.type,
      file_size: file.size,
    })
    .select()
    .single()

  if (error) {
    console.error('[attachments] insert falhou:', error.message)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
  return NextResponse.json(data, { status: 201 })
}

export async function DELETE(request: NextRequest) {
  const supabase = createServiceClient()
  const { id, file_url } = await request.json()

  await supabase.storage.from(BUCKET).remove([file_url])
  await supabase.from('email_attachments').delete().eq('id', id)

  return new NextResponse(null, { status: 204 })
}
