export const dynamic = 'force-dynamic'
import { revalidatePath } from 'next/cache'
import { auth } from '@/lib/auth'
import { ok, ERRORS } from '@/lib/api-response'
import { logAudit } from '@/lib/audit'
import { appSettingsSchema, saveAppSettings } from '@/lib/app-settings'

/**
 * PUT /api/v1/admin/platform-settings
 * Update branding, access and routine settings. Super admin only.
 */
export async function PUT(req: Request) {
  const session = await auth() as any
  if (!session?.user) return ERRORS.UNAUTHORIZED()
  if (session.user.role !== 'super_admin') return ERRORS.FORBIDDEN()

  try {
    const parsed = appSettingsSchema.partial().safeParse(await req.json())
    if (!parsed.success) {
      const issue = parsed.error.errors[0]
      return ERRORS.VALIDATION(issue ? `${issue.path.join('.')}: ${issue.message}` : 'Invalid settings')
    }

    const settings = await saveAppSettings(parsed.data)
    await logAudit(session.user.id, 'UPDATE', 'system_config', 'app_settings', parsed.data)
    revalidatePath('/', 'layout')

    return ok(settings)
  } catch (error) {
    console.error('[Platform Settings] PUT error:', error)
    return ERRORS.INTERNAL()
  }
}
