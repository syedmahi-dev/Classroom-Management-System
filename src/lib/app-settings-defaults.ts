// Client-safe (no server imports): shared by the server loader and the client provider.

export const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const
export type DayName = (typeof DAY_NAMES)[number]

export type AppSettings = {
  // Branding
  portalName: string
  shortName: string
  institutionName: string
  logoUrl: string
  // Access
  allowedDomain: string
  rosterOnly: boolean
  // Routine
  workingDays: DayName[]
  weekStartDay: number
  labGrouping: 'STUDENT_ID_PARITY' | 'NONE'
  weekRotation: 'ALTERNATING' | 'NONE'
  timeZone: string
  // SEO
  allowIndexing: boolean
  seoTitle: string
  seoDescription: string
  seoKeywords: string
  ogImageUrl: string
  googleSiteVerification: string
  bingSiteVerification: string
  // Onboarding
  setupComplete: boolean
}

export const DEFAULT_APP_SETTINGS: AppSettings = {
  portalName: 'Classroom Portal',
  shortName: 'Classroom',
  institutionName: '',
  logoUrl: '/logo.svg',
  allowedDomain: '',
  rosterOnly: false,
  workingDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
  weekStartDay: 1,
  labGrouping: 'STUDENT_ID_PARITY',
  weekRotation: 'ALTERNATING',
  timeZone: 'UTC',
  allowIndexing: true,
  seoTitle: '',
  seoDescription: '',
  seoKeywords: '',
  ogImageUrl: '',
  googleSiteVerification: '',
  bingSiteVerification: '',
  setupComplete: false,
}
