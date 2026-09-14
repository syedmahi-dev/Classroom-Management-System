'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Settings, Palette, ShieldCheck, CalendarClock, ListChecks, ArrowRight, Loader2, AlertTriangle, Search } from 'lucide-react'
import { AdminPageHeader } from '@/components/admin/AdminPageHeader'
import { AdminFormField } from '@/components/admin/AdminFormField'
import { DAY_NAMES, type AppSettings, type DayName } from '@/lib/app-settings-defaults'

const NEXT_STEPS = [
  { href: '/admin/courses', label: 'Add your courses' },
  { href: '/admin/routine', label: 'Build the class routine' },
  { href: '/admin/users', label: 'Add students and promote class representatives' },
  { href: '/admin/drives', label: 'Connect Google Drive for course files' },
  { href: '/admin/announcements', label: 'Post your first announcement' },
]

const cardClass = 'glass p-6 md:p-8 rounded-[2rem] border border-white/60 dark:border-slate-700/50 bg-white/60 dark:bg-slate-800/60 shadow-xl space-y-5'

function SectionTitle({ icon: Icon, title, description }: { icon: typeof Settings; title: string; description: string }) {
  return (
    <div>
      <h2 className="text-xl font-black text-slate-800 dark:text-slate-100 flex items-center gap-3">
        <Icon className="w-5 h-5 text-admin-purple dark:text-indigo-400" />
        {title}
      </h2>
      <p className="text-sm text-slate-500 dark:text-slate-400 font-medium mt-1">{description}</p>
    </div>
  )
}

export function PlatformSettingsForm({ initialSettings }: { initialSettings: AppSettings }) {
  const router = useRouter()
  const [settings, setSettings] = useState(initialSettings)
  const [saving, setSaving] = useState(false)
  const isFirstRun = !initialSettings.setupComplete

  const update = <K extends keyof AppSettings>(key: K, value: AppSettings[K]) =>
    setSettings((prev) => ({ ...prev, [key]: value }))

  const toggleDay = (day: DayName, checked: boolean) =>
    update('workingDays', checked ? [...settings.workingDays, day] : settings.workingDays.filter((d) => d !== day))

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      const res = await fetch('/api/v1/admin/platform-settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...settings, setupComplete: true }),
      })
      const result = await res.json()
      if (!result.success) throw new Error(result.error?.message)

      setSettings(result.data)
      toast.success(isFirstRun ? 'Portal configured. Continue with the next steps below.' : 'Platform settings saved')
      router.refresh()
    } catch (err: any) {
      toast.error(err.message || 'Could not save settings')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSave} className="space-y-8 max-w-4xl mx-auto animate-fade-in pb-20">
      <AdminPageHeader
        icon={Settings}
        title="Platform Setup"
        subtitle={isFirstRun
          ? 'Welcome! Configure your portal once. You can change any of this later.'
          : 'Branding, sign-in access and routine rules for your portal'}
      />

      <section className={cardClass}>
        <SectionTitle icon={Palette} title="Branding" description="Shown on the landing page, sign-in page, sidebar, loading screens and browser tab." />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <AdminFormField type="text" label="Portal name" required value={settings.portalName} onChange={(v) => update('portalName', v)} placeholder="CSE-26 Class Portal" />
          <AdminFormField type="text" label="Short name" required value={settings.shortName} onChange={(v) => update('shortName', v)} placeholder="CSE-26" hint="Sidebar and loading screens (up to 20 characters)" />
          <AdminFormField type="text" label="Institution" value={settings.institutionName} onChange={(v) => update('institutionName', v)} placeholder="Your University" />
          <AdminFormField type="text" label="Logo URL" required value={settings.logoUrl} onChange={(v) => update('logoUrl', v)} placeholder="/logo.svg" hint="A file in /public (e.g. /logo.svg) or an https:// image link" />
        </div>
      </section>

      <section className={cardClass}>
        <SectionTitle icon={Search} title="Search engines (SEO)" description="How your portal appears in Google, Bing and link previews. Only the landing page is public; everything else stays behind sign-in." />
        <AdminFormField type="checkbox" label="Allow search engines to list this site" checked={settings.allowIndexing} onChange={(v) => update('allowIndexing', v)} />
        {!settings.allowIndexing && (
          <div className="flex items-start gap-3 p-4 rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/20">
            <AlertTriangle className="w-4 h-4 text-amber-500 mt-0.5 shrink-0" />
            <p className="text-xs font-medium text-amber-700 dark:text-amber-300">
              Search engines are asked not to list any page. Turn this on when you want the portal to be found.
            </p>
          </div>
        )}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <AdminFormField type="text" label="Search result title" value={settings.seoTitle} onChange={(v) => update('seoTitle', v)} placeholder={settings.portalName} hint={`${settings.seoTitle.length}/60 recommended. Leave empty to use the portal name.`} />
          <AdminFormField type="text" label="Keywords" value={settings.seoKeywords} onChange={(v) => update('seoKeywords', v)} placeholder="CSE-26, Dhaka University, class routine" hint="Comma-separated. Include your batch, department and university names." />
        </div>
        <AdminFormField type="textarea" rows={3} label="Search result description" value={settings.seoDescription} onChange={(v) => update('seoDescription', v)} placeholder="Class routine, announcements, exams and course files for the CSE-26 batch at Dhaka University." hint={`${settings.seoDescription.length}/160 recommended. Google shows about 155 characters.`} />
        <AdminFormField type="text" label="Link preview image URL" value={settings.ogImageUrl} onChange={(v) => update('ogImageUrl', v)} placeholder="/og-image.png" hint="1200 × 630 image shown when the link is shared on WhatsApp, Facebook or X. Leave empty to use the logo." />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <AdminFormField type="text" label="Google Search Console verification" value={settings.googleSiteVerification} onChange={(v) => update('googleSiteVerification', v)} placeholder='<meta name="google-site-verification" ...>' hint="Search Console → Add property → URL prefix → HTML tag. Paste the code or the whole tag." />
          <AdminFormField type="text" label="Bing Webmaster verification" value={settings.bingSiteVerification} onChange={(v) => update('bingSiteVerification', v)} placeholder='<meta name="msvalidate.01" ...>' hint="Bing Webmaster Tools → Add site → HTML meta tag. Paste the code or the whole tag." />
        </div>
      </section>

      <section className={cardClass}>
        <SectionTitle icon={ShieldCheck} title="Sign-in access" description="Who can sign in with Google. The super admin (SUPER_ADMIN_EMAIL) can always sign in." />
        <AdminFormField type="text" label="Allowed email domain" value={settings.allowedDomain} onChange={(v) => update('allowedDomain', v)} placeholder="university.edu" hint="Only Google accounts ending in @this-domain can sign in. Leave empty to allow any domain." />
        <AdminFormField type="checkbox" label="Roster mode: only allow users added on the Users page" checked={settings.rosterOnly} onChange={(v) => update('rosterOnly', v)} />
        {!settings.allowedDomain && !settings.rosterOnly && (
          <div className="flex items-start gap-3 p-4 rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/20">
            <AlertTriangle className="w-4 h-4 text-amber-500 mt-0.5 shrink-0" />
            <p className="text-xs font-medium text-amber-700 dark:text-amber-300">
              With no domain and roster mode off, anyone with a Google account can sign in as a student.
            </p>
          </div>
        )}
      </section>

      <section className={cardClass}>
        <SectionTitle icon={CalendarClock} title="Class routine" description="How the weekly routine, lab groups and A/B weeks work for your class." />
        <div>
          <p className="text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">Working days</p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-4 gap-y-1">
            {DAY_NAMES.map((day) => (
              <AdminFormField key={day} type="checkbox" label={day} checked={settings.workingDays.includes(day)} onChange={(checked) => toggleDay(day, checked)} />
            ))}
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <AdminFormField
            type="select"
            label="Week starts on"
            value={String(settings.weekStartDay)}
            onChange={(v) => update('weekStartDay', Number(v))}
            options={DAY_NAMES.map((day, i) => ({ value: String(i), label: day }))}
            hint="Set this before the semester starts; skipped weeks are stored by week start date."
          />
          <AdminFormField type="text" label="Time zone" required value={settings.timeZone} onChange={(v) => update('timeZone', v)} placeholder="Asia/Dhaka" hint="IANA name, e.g. Asia/Dhaka, Europe/London, America/New_York" />
          <AdminFormField
            type="select"
            label="Lab groups"
            value={settings.labGrouping}
            onChange={(v) => update('labGrouping', v as AppSettings['labGrouping'])}
            options={[
              { value: 'STUDENT_ID_PARITY', label: 'Two groups by student ID (odd / even last digit)' },
              { value: 'NONE', label: 'No lab groups' },
            ]}
          />
          <AdminFormField
            type="select"
            label="Week rotation"
            value={settings.weekRotation}
            onChange={(v) => update('weekRotation', v as AppSettings['weekRotation'])}
            options={[
              { value: 'ALTERNATING', label: 'Alternate Type A / Type B weeks' },
              { value: 'NONE', label: 'Same routine every week' },
            ]}
          />
        </div>
      </section>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={saving}
          className="px-8 py-4 bg-gradient-to-r from-indigo-600 to-admin-purple hover:from-indigo-500 hover:to-purple-500 text-white rounded-xl font-bold transition-all shadow-lg shadow-indigo-500/30 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {saving ? <Loader2 className="w-5 h-5 animate-spin" /> : <ArrowRight className="w-5 h-5" />}
          {isFirstRun ? 'Save & finish setup' : 'Save settings'}
        </button>
      </div>

      <section className={cardClass}>
        <SectionTitle icon={ListChecks} title="Next steps" description="Everything else is managed from the admin panel." />
        <ul className="divide-y divide-slate-100 dark:divide-slate-700/50">
          {NEXT_STEPS.map((step) => (
            <li key={step.href}>
              <Link href={step.href} className="flex items-center justify-between py-3 text-sm font-bold text-slate-700 dark:text-slate-200 hover:text-admin-purple dark:hover:text-indigo-400 transition-colors">
                {step.label}
                <ArrowRight className="w-4 h-4" />
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </form>
  )
}
