'use server'

import { randomInt } from 'node:crypto'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { prottoyonApplications } from '@/lib/db/schema'
import { and, desc, eq } from 'drizzle-orm'
import { headers } from 'next/headers'

type Attachment = { pathname: string; name: string; type: string; size: number }

type ApplicationInput = { applicationId?: string; service: string; payload: Record<string, unknown>; attachments: Attachment[] }

function validateApplicationInput(input: ApplicationInput, userId: string) {
  if (!input || typeof input.service !== 'string' || input.service.trim().length < 1 || input.service.length > 120 || !input.payload || typeof input.payload !== 'object') {
    throw new Error('Invalid application')
  }
  if (Buffer.byteLength(JSON.stringify(input.payload), 'utf8') > 50_000) throw new Error('আবেদনের তথ্যের আকার সীমা ছাড়িয়েছে')
  if (!Array.isArray(input.attachments) || input.attachments.length > 8) throw new Error('Invalid attachments')
  const attachments = input.attachments.filter((item) =>
    item && typeof item.pathname === 'string' && item.pathname.startsWith(`prottoyon/${userId}/`) &&
    typeof item.name === 'string' && typeof item.type === 'string' && Number.isFinite(item.size) && item.size <= 10_000_000,
  )
  if (attachments.length !== input.attachments.length) throw new Error('Invalid attachments')
  const applicant = input.payload.applicant as Record<string, unknown> | undefined
  const name = typeof applicant?.nameBn === 'string' ? applicant.nameBn.trim().slice(0, 150) : ''
  return { attachments, name }
}

export async function saveProttoyonDraft(input: ApplicationInput) {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) throw new Error('Unauthorized')
  const { attachments, name } = validateApplicationInput(input, session.user.id)
  const applicationId = input.applicationId ?? String(randomInt(100_000_000_000, 999_999_999_999))
  if (!/^\\d{12}$/.test(applicationId)) throw new Error('Invalid draft identifier')
  const existing = await db.select({ applicationId: prottoyonApplications.applicationId }).from(prottoyonApplications)
    .where(and(eq(prottoyonApplications.applicationId, applicationId), eq(prottoyonApplications.userId, session.user.id), eq(prottoyonApplications.status, 'draft'))).limit(1)
  if (existing.length) {
    await db.update(prottoyonApplications).set({ service: input.service, applicantName: name || 'অসম্পূর্ণ ড্রাফট', payload: input.payload, attachments })
      .where(and(eq(prottoyonApplications.applicationId, applicationId), eq(prottoyonApplications.userId, session.user.id), eq(prottoyonApplications.status, 'draft')))
  } else {
    await db.insert(prottoyonApplications).values({ applicationId, userId: session.user.id, service: input.service, applicantName: name || 'অসম্পূর্ণ ড্রাফট', payload: input.payload, attachments, status: 'draft' })
  }
  return { applicationId, savedAt: new Date().toISOString() }
}

export async function loadLatestProttoyonDraft(service: string) {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) throw new Error('Unauthorized')
  if (typeof service !== 'string' || service.length > 120) throw new Error('Invalid service')
  const [draft] = await db.select().from(prottoyonApplications)
    .where(and(eq(prottoyonApplications.userId, session.user.id), eq(prottoyonApplications.service, service), eq(prottoyonApplications.status, 'draft')))
    .orderBy(desc(prottoyonApplications.createdAt)).limit(1)
  return draft ? { applicationId: draft.applicationId, payload: draft.payload, attachments: draft.attachments, savedAt: draft.createdAt.toISOString() } : null
}

export async function submitProttoyonApplication(input: ApplicationInput) {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) throw new Error('Unauthorized')
  const { attachments, name } = validateApplicationInput(input, session.user.id)
  const mobile = typeof (input.payload.applicant as Record<string, unknown> | undefined)?.mobile === 'string'
    ? String((input.payload.applicant as Record<string, unknown>).mobile).replace(/[^\d+\- ]/g, '').slice(0, 24)
    : ''
  if (!name || !mobile) throw new Error('আবেদনকারীর বাংলা নাম ও মোবাইল নম্বর প্রয়োজন')
  const applicationId = input.applicationId ?? String(randomInt(100_000_000_000, 999_999_999_999))
  if (!/^\d{12}$/.test(applicationId)) throw new Error('Invalid application identifier')
  const existing = await db.select({ applicationId: prottoyonApplications.applicationId }).from(prottoyonApplications)
    .where(and(eq(prottoyonApplications.applicationId, applicationId), eq(prottoyonApplications.userId, session.user.id), eq(prottoyonApplications.status, 'draft'))).limit(1)
  if (input.applicationId && !existing.length) throw new Error('Draft not found')
  if (existing.length) {
    await db.update(prottoyonApplications).set({ service: input.service, applicantName: name, payload: input.payload, attachments, status: 'demo_submitted' })
      .where(and(eq(prottoyonApplications.applicationId, applicationId), eq(prottoyonApplications.userId, session.user.id), eq(prottoyonApplications.status, 'draft')))
  } else {
    await db.insert(prottoyonApplications).values({ applicationId, userId: session.user.id, service: input.service, applicantName: name, payload: input.payload, attachments, status: 'demo_submitted' })
  }
  return { applicationId, createdAt: new Date().toISOString() }
}
