export const dynamic = 'force-dynamic'

import { NextRequest } from 'next/server'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { ok, err, ERRORS } from '@/lib/api-response'
import { invalidateCache } from '@/lib/cache'
import { z } from 'zod'

const brandingSchema = z.object({
  institutionName: z.string().min(1, 'Institution name is required'),
  departmentName: z.string().optional(),
  portalTitle: z.string().min(1, 'Portal title is required'),
  institutionLogoUrl: z.string().optional(),
  departmentLogoUrl: z.string().optional(),
  allowedEmailDomains: z.string().optional(),
  whiteLabelLicenseKey: z.string().optional(),
})

export async function GET() {
  try {
    const session: any = await auth()
    if (!session?.user?.id) return ERRORS.UNAUTHORIZED()

    const dbUser = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { role: true },
    })

    if (dbUser?.role !== 'super_admin' && dbUser?.role !== 'admin') {
      return err('FORBIDDEN', 'Admin privileges required', 403)
    }

    const configs = await prisma.systemConfig.findMany({
      where: {
        key: {
          in: [
            'INSTITUTION_NAME',
            'DEPARTMENT_NAME',
            'PORTAL_TITLE',
            'INSTITUTION_LOGO_URL',
            'DEPARTMENT_LOGO_URL',
            'ALLOWED_EMAIL_DOMAINS',
            'WHITE_LABEL_LICENSE_KEY',
          ],
        },
      },
    })

    const map = new Map(configs.map((c) => [c.key, c.value]))

    const allowedDomainsRaw = map.get('ALLOWED_EMAIL_DOMAINS') || process.env.ALLOWED_DOMAIN || ''
    const allowedEmailDomains = allowedDomainsRaw
      .split(',')
      .map((d) => d.trim())
      .filter(Boolean)

    return ok({
      institutionName: map.get('INSTITUTION_NAME') || '',
      departmentName: map.get('DEPARTMENT_NAME') || '',
      portalTitle: map.get('PORTAL_TITLE') || '',
      institutionLogoUrl: map.get('INSTITUTION_LOGO_URL') || '',
      departmentLogoUrl: map.get('DEPARTMENT_LOGO_URL') || '',
      allowedEmailDomains,
      whiteLabelLicenseKey: map.get('WHITE_LABEL_LICENSE_KEY') || '',
    })
  } catch (error: any) {
    console.error('[Branding GET] Error:', error)
    return ERRORS.INTERNAL()
  }
}

export async function POST(req: NextRequest) {
  try {
    const session: any = await auth()
    if (!session?.user?.id) return ERRORS.UNAUTHORIZED()

    const dbUser = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { role: true },
    })

    if (dbUser?.role !== 'super_admin') {
      return err('FORBIDDEN', 'Only Super Admin can update visual branding and identity', 403)
    }

    const body = await req.json()
    const parsed = brandingSchema.safeParse(body)
    if (!parsed.success) {
      return ERRORS.VALIDATION(parsed.error.errors[0]?.message || 'Invalid branding data')
    }

    const {
      institutionName,
      departmentName,
      portalTitle,
      institutionLogoUrl,
      departmentLogoUrl,
      allowedEmailDomains,
      whiteLabelLicenseKey,
    } = parsed.data

    const upserts = [
      { key: 'INSTITUTION_NAME', value: institutionName || '' },
      { key: 'DEPARTMENT_NAME', value: departmentName || '' },
      { key: 'PORTAL_TITLE', value: portalTitle || '' },
      { key: 'INSTITUTION_LOGO_URL', value: institutionLogoUrl || '' },
      { key: 'DEPARTMENT_LOGO_URL', value: departmentLogoUrl || '' },
      { key: 'ALLOWED_EMAIL_DOMAINS', value: allowedEmailDomains || '' },
      { key: 'WHITE_LABEL_LICENSE_KEY', value: whiteLabelLicenseKey || '' },
    ]

    for (const item of upserts) {
      await prisma.systemConfig.upsert({
        where: { key: item.key },
        update: { value: item.value },
        create: item,
      })
    }

    // Invalidate branding cache
    await invalidateCache('system:branding_config')

    return ok({ message: 'Branding configurations saved successfully' })
  } catch (error: any) {
    console.error('[Branding POST] Error:', error)
    return ERRORS.INTERNAL()
  }
}
