export type DashboardSettings = {
  language: 'bn' | 'en'
  theme: 'light' | 'dark'
  widgets: string[]
}

export const defaultDashboardSettings: DashboardSettings = {
  language: 'bn',
  theme: 'light',
  widgets: ['applications', 'services', 'notifications'],
}
