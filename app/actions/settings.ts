'use server'

import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { dashboardSettings } from '@/lib/db/schema'
import type { DashboardSettings } from '@/lib/dashboard-settings-types'
import { headers } from 'next/headers'

const allowedWidgets = new Set(['applications', 'services', 'notifications', 'certificates', 'voters', 'official'])

export async function saveDashboardSettings(input: DashboardSettings) {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) throw new Error('Unauthorized')

  if (!input || !['bn', 'en'].includes(input.language) || !['light', 'dark'].includes(input.theme)) {
    throw new Error('Invalid settings')
  }

  const widgets = Array.isArray(input.widgets)
    ? [...new Set(input.widgets.filter((widget) => allowedWidgets.has(widget)))].slice(0, allowedWidgets.size)
    : []

  await db.insert(dashboardSettings).values({
    userId: session.user.id,
    language: input.language,
    theme: input.theme,
    widgets,
    updatedAt: new Date(),
  }).onConflictDoUpdate({
    target: dashboardSettings.userId,
    set: { language: input.language, theme: input.theme, widgets, updatedAt: new Date() },
  })

  return { language: input.language, theme: input.theme, widgets }
}
