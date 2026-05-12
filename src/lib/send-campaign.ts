import { createServiceClient } from './supabase/service'
import { Resend } from 'resend'

const resend = new Resend(process.env.RESEND_API_KEY)

type Attachment = { filename: string; content: Buffer }

async function loadAttachments(
  supabase: ReturnType<typeof createServiceClient>,
  campaignId: string
): Promise<Attachment[]> {
  const { data } = await supabase
    .from('email_attachments')
    .select('file_name, file_url')
    .eq('campaign_id', campaignId)

  if (!data?.length) return []

  const results: Attachment[] = []
  for (const att of data) {
    const { data: blob, error } = await supabase.storage
      .from('campaign-attachments')
      .download(att.file_url)
    if (error || !blob) {
      console.error(`[attachments] falha ao baixar "${att.file_name}" (${att.file_url}):`, error?.message ?? 'blob vazio')
      continue
    }
    const buf = Buffer.from(await blob.arrayBuffer())
    results.push({ filename: att.file_name, content: buf })
  }
  return results
}

type Lead = {
  id: string
  email: string
  contact_name: string | null
  institution_name: string | null
  city: string | null
}

type Recipient = {
  id: string
  lead_id: string
  leads: Lead | null
}

function personalize(text: string, lead: Lead): string {
  return text
    .replace(/\{\{nome_contato\}\}/gi, lead.contact_name ?? '')
    .replace(/\{\{instituicao\}\}/gi, lead.institution_name ?? '')
    .replace(/\{\{cidade\}\}/gi, lead.city ?? '')
}

export async function sendSingleRecipient(campaignId: string, recipientId: string) {
  const supabase = createServiceClient()

  const { data: campaign, error: campError } = await supabase
    .from('email_campaigns')
    .select('*')
    .eq('id', campaignId)
    .single()

  if (campError || !campaign) return { error: 'Campaign not found' }

  const { data: raw, error: recError } = await supabase
    .from('email_campaign_recipients')
    .select('id, lead_id, leads!lead_id(id, email, contact_name, institution_name, city)')
    .eq('id', recipientId)
    .eq('campaign_id', campaignId)
    .single()

  if (recError || !raw) return { error: 'Recipient not found' }

  const recipient = raw as unknown as Recipient
  const lead = recipient.leads

  if (!lead?.email) {
    await supabase
      .from('email_campaign_recipients')
      .update({ status: 'error', error_message: 'Lead sem e-mail' })
      .eq('id', recipientId)
    return { error: 'Lead sem e-mail' }
  }

  const attachments = await loadAttachments(supabase, campaignId)

  const subject = personalize(campaign.subject, lead)
  const rawBody = personalize(campaign.body, lead)
  const replyTo = campaign.reply_to ?? 'comercial.malocagames@gmail.com'

  const isHtml = rawBody.trim().startsWith('<')
  const bodyHtml = isHtml ? rawBody : rawBody.replace(/\n/g, '<br>')
  const bodyText = isHtml
    ? rawBody.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
    : rawBody

  const wrappedHtml = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
</head>
<body style="font-family:Arial,sans-serif;line-height:1.7;color:#222;max-width:600px;margin:0 auto;padding:24px">
${bodyHtml}
</body>
</html>`

  try {
    await resend.emails.send({
      from: `${campaign.sender_name} <${campaign.sender_email}>`,
      to: lead.email,
      subject,
      html: wrappedHtml,
      text: bodyText,
      replyTo,
      headers: {
        'List-Unsubscribe': `<mailto:${replyTo}?subject=unsubscribe>`,
        'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
      },
      ...(attachments.length > 0 && { attachments }),
    })

    await supabase
      .from('email_campaign_recipients')
      .update({ status: 'sent', sent_at: new Date().toISOString(), error_message: null })
      .eq('id', recipientId)

    const { data: current } = await supabase
      .from('email_campaigns')
      .select('sent_count')
      .eq('id', campaignId)
      .single()

    await supabase
      .from('email_campaigns')
      .update({ sent_count: (current?.sent_count ?? 0) + 1 })
      .eq('id', campaignId)

    return { sent: true }
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Erro desconhecido'
    await supabase
      .from('email_campaign_recipients')
      .update({ status: 'error', error_message: msg })
      .eq('id', recipientId)
    return { error: msg }
  }
}

export async function sendCampaignBatch(campaignId: string, force = false) {
  const supabase = createServiceClient()

  const { data: campaign, error: campError } = await supabase
    .from('email_campaigns')
    .select('*')
    .eq('id', campaignId)
    .single()

  if (campError || !campaign) return { error: 'Campaign not found' }
  if (!force && campaign.status !== 'running') return { error: 'Campaign is not running' }

  const todayStart = new Date()
  todayStart.setHours(0, 0, 0, 0)

  const { count: sentToday } = await supabase
    .from('email_campaign_recipients')
    .select('*', { count: 'exact', head: true })
    .eq('campaign_id', campaignId)
    .eq('status', 'sent')
    .gte('sent_at', todayStart.toISOString())

  const batchSize = campaign.daily_limit - (sentToday ?? 0)

  if (batchSize <= 0) return { sent: 0, errors: 0, limitReached: true }

  const { data: recipients, error: recError } = await supabase
    .from('email_campaign_recipients')
    .select('id, lead_id, leads!lead_id(id, email, contact_name, institution_name, city)')
    .eq('campaign_id', campaignId)
    .eq('status', 'pending')
    .limit(batchSize)

  if (recError) return { error: recError.message }

  if (!recipients || recipients.length === 0) {
    await supabase
      .from('email_campaigns')
      .update({ status: 'finished', finished_at: new Date().toISOString() })
      .eq('id', campaignId)
    return { sent: 0, errors: 0, finished: true }
  }

  const attachments = await loadAttachments(supabase, campaignId)

  let sentCount = 0
  let errorCount = 0

  for (const raw of recipients) {
    const recipient = raw as unknown as Recipient
    const lead = recipient.leads

    if (!lead?.email) {
      await supabase
        .from('email_campaign_recipients')
        .update({ status: 'error', error_message: 'Lead sem e-mail' })
        .eq('id', recipient.id)
      errorCount++
      continue
    }

    const subject = personalize(campaign.subject, lead)
    const rawBody = personalize(campaign.body, lead)
    const replyTo = campaign.reply_to ?? 'comercial.malocagames@gmail.com'

    const isHtml = rawBody.trim().startsWith('<')
    const bodyHtml = isHtml ? rawBody : rawBody.replace(/\n/g, '<br>')
    const bodyText = isHtml
      ? rawBody.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
      : rawBody

    const wrappedHtml = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
</head>
<body style="font-family:Arial,sans-serif;line-height:1.7;color:#222;max-width:600px;margin:0 auto;padding:24px">
${bodyHtml}
</body>
</html>`

    try {
      await resend.emails.send({
        from: `${campaign.sender_name} <${campaign.sender_email}>`,
        to: lead.email,
        subject,
        html: wrappedHtml,
        text: bodyText,
        replyTo,
        headers: {
          'List-Unsubscribe': `<mailto:${replyTo}?subject=unsubscribe>`,
          'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
        },
        ...(attachments.length > 0 && { attachments }),
      })

      await supabase
        .from('email_campaign_recipients')
        .update({ status: 'sent', sent_at: new Date().toISOString() })
        .eq('id', recipient.id)

      sentCount++
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erro desconhecido'
      await supabase
        .from('email_campaign_recipients')
        .update({ status: 'error', error_message: msg })
        .eq('id', recipient.id)
      errorCount++
    }
  }

  const { data: current } = await supabase
    .from('email_campaigns')
    .select('sent_count, error_count')
    .eq('id', campaignId)
    .single()

  const updatePayload: Record<string, unknown> = {
    sent_count: (current?.sent_count ?? 0) + sentCount,
    error_count: (current?.error_count ?? 0) + errorCount,
  }

  const { count: remaining } = await supabase
    .from('email_campaign_recipients')
    .select('*', { count: 'exact', head: true })
    .eq('campaign_id', campaignId)
    .eq('status', 'pending')

  if (!force && (remaining ?? 0) === 0) {
    updatePayload.status = 'finished'
    updatePayload.finished_at = new Date().toISOString()
  }

  await supabase.from('email_campaigns').update(updatePayload).eq('id', campaignId)

  return { sent: sentCount, errors: errorCount, finished: remaining === 0 }
}
