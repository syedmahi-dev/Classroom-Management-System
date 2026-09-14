import { MetadataRoute } from 'next'
import { getAppSettings } from '@/lib/app-settings'

export const revalidate = 300

// Only public pages belong here: routine, announcements, etc. require sign-in, so search engines can't see them.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = (process.env.NEXTAUTH_URL || 'http://localhost:3000').replace(/\/$/, '')
  const { allowIndexing } = await getAppSettings()
  if (!allowIndexing) return []

  return [
    {
      url: baseUrl,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 1,
    },
    {
      url: `${baseUrl}/login`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.5,
    },
  ]
}
