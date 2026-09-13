import { prisma } from './prisma'
import { cacheResponse } from './cache'

export interface BrandingConfig {
  institutionName: string
  departmentName: string
  portalTitle: string
  institutionLogoUrl: string
  departmentLogoUrl: string
  allowedEmailDomains: string[]
  isWhiteLabel: boolean
}

const DEFAULT_BRANDING: BrandingConfig = {
  institutionName: 'Classroom Portal',
  departmentName: 'Department Management',
  portalTitle: 'Classroom Management System',
  institutionLogoUrl: '',
  departmentLogoUrl: '',
  allowedEmailDomains: process.env.ALLOWED_DOMAIN ? [process.env.ALLOWED_DOMAIN.toLowerCase().trim()] : [],
  isWhiteLabel: false,
}

/**
 * Fetches dynamic branding from the database (SystemConfig table).
 * Caches for 10 minutes, invalidates on update.
 */
export async function getBrandingConfig(): Promise<BrandingConfig> {
  return await cacheResponse('system:branding_config', async () => {
    try {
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
        .map((d) => d.toLowerCase().trim())
        .filter(Boolean)

      const licenseKey = map.get('WHITE_LABEL_LICENSE_KEY') || ''
      const isWhiteLabel = licenseKey.trim().length > 0 && licenseKey === process.env.WHITE_LABEL_LICENSE_KEY

      return {
        institutionName: map.get('INSTITUTION_NAME') || DEFAULT_BRANDING.institutionName,
        departmentName: map.get('DEPARTMENT_NAME') || DEFAULT_BRANDING.departmentName,
        portalTitle: map.get('PORTAL_TITLE') || DEFAULT_BRANDING.portalTitle,
        institutionLogoUrl: map.get('INSTITUTION_LOGO_URL') || '',
        departmentLogoUrl: map.get('DEPARTMENT_LOGO_URL') || '',
        allowedEmailDomains,
        isWhiteLabel,
      }
    } catch {
      return DEFAULT_BRANDING
    }
  }, 600)
}
