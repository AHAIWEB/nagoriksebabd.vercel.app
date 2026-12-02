import { boolean, jsonb, pgTable, text, timestamp } from 'drizzle-orm/pg-core'

export const prottoyonApplications = pgTable('prottoyon_applications', {
  applicationId: text('applicationId').primaryKey(),
  userId: text('userId').notNull(),
  service: text('service').notNull(),
  applicantName: text('applicantName').notNull(),
  payload: jsonb('payload').$type<Record<string, unknown>>().notNull(),
  attachments: jsonb('attachments').$type<{ pathname: string; name: string; type: string; size: number }[]>().notNull().default([]),
  status: text('status').notNull().default('submitted'),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
})

export const user = pgTable('user', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  emailVerified: boolean('emailVerified').notNull().default(false),
  image: text('image'),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
  updatedAt: timestamp('updatedAt').notNull().defaultNow(),
})

export const session = pgTable('session', {
  id: text('id').primaryKey(),
  expiresAt: timestamp('expiresAt').notNull(),
  token: text('token').notNull().unique(),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
  updatedAt: timestamp('updatedAt').notNull().defaultNow(),
  ipAddress: text('ipAddress'),
  userAgent: text('userAgent'),
  userId: text('userId').notNull().references(() => user.id, { onDelete: 'cascade' }),
})

export const account = pgTable('account', {
  id: text('id').primaryKey(),
  accountId: text('accountId').notNull(),
  providerId: text('providerId').notNull(),
  userId: text('userId').notNull().references(() => user.id, { onDelete: 'cascade' }),
  accessToken: text('accessToken'),
  refreshToken: text('refreshToken'),
  idToken: text('idToken'),
  accessTokenExpiresAt: timestamp('accessTokenExpiresAt'),
  refreshTokenExpiresAt: timestamp('refreshTokenExpiresAt'),
  scope: text('scope'),
  password: text('password'),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
  updatedAt: timestamp('updatedAt').notNull().defaultNow(),
})

export const verification = pgTable('verification', {
  id: text('id').primaryKey(),
  identifier: text('identifier').notNull(),
  value: text('value').notNull(),
  expiresAt: timestamp('expiresAt').notNull(),
  createdAt: timestamp('createdAt').defaultNow(),
  updatedAt: timestamp('updatedAt').defaultNow(),
})

export const dashboardSettings = pgTable('dashboard_settings', {
  userId: text('userId').primaryKey(),
  language: text('language').notNull().default('bn'),
  theme: text('theme').notNull().default('light'),
  widgets: jsonb('widgets').$type<string[]>().notNull().default(['applications', 'services', 'notifications']),
  updatedAt: timestamp('updatedAt').notNull().defaultNow(),
})
