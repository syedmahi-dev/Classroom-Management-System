'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { Palette, Shield, Building2, School, Globe, Key, Save, CheckCircle2, AlertCircle, Sparkles } from 'lucide-react'
import { toast } from 'sonner'
import { AdminPageHeader } from '@/components/admin/AdminPageHeader'

export default function AdminBrandingPage() {
  const { data: session, status } = useSession()
  const router = useRouter()

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  const [form, setForm] = useState({
    institutionName: '',
    departmentName: '',
    portalTitle: '',
    institutionLogoUrl: '',
    departmentLogoUrl: '',
    allowedEmailDomains: '',
    whiteLabelLicenseKey: '',
  })

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/login')
    } else if (session?.user && session.user.role !== 'super_admin') {
      router.push('/admin')
    }
  }, [status, session, router])

  useEffect(() => {
    async function fetchBranding() {
      try {
        const res = await fetch('/api/v1/admin/branding')
        const json = await res.json()
        if (json.success && json.data) {
          setForm({
            institutionName: json.data.institutionName || '',
            departmentName: json.data.departmentName || '',
            portalTitle: json.data.portalTitle || '',
            institutionLogoUrl: json.data.institutionLogoUrl || '',
            departmentLogoUrl: json.data.departmentLogoUrl || '',
            allowedEmailDomains: (json.data.allowedEmailDomains || []).join(', '),
            whiteLabelLicenseKey: json.data.whiteLabelLicenseKey || '',
          })
        }
      } catch (err) {
        toast.error('Failed to load branding configurations')
      } finally {
        setLoading(false)
      }
    }
    fetchBranding()
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)

    try {
      const res = await fetch('/api/v1/admin/branding', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      const json = await res.json()
      if (!json.success) {
        throw new Error(json.error?.message || 'Failed to update branding')
      }

      toast.success('Visual branding and identity saved successfully')
    } catch (err: any) {
      toast.error(err.message || 'Error updating settings')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="p-12 text-center">
        <div className="w-10 h-10 border-4 border-brand-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
        <p className="text-slate-500 font-medium">Loading branding settings...</p>
      </div>
    )
  }

  return (
    <div className="space-y-8 max-w-5xl mx-auto pb-20 animate-fade-in">
      <AdminPageHeader
        icon={Palette}
        title="Visual Branding & Identity"
        subtitle="Configure institution logos, names, domain constraints, and white-label licensing"
      />

      <form onSubmit={handleSubmit} className="space-y-8">
        {/* Core Identity Card */}
        <div className="glass p-8 rounded-[2rem] border border-white/60 dark:border-slate-800 bg-white/70 dark:bg-slate-900/70 shadow-xl space-y-6">
          <div className="flex items-center gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
            <School className="w-6 h-6 text-brand-500" />
            <div>
              <h2 className="text-xl font-bold text-slate-800 dark:text-slate-100">Institutional Identity</h2>
              <p className="text-xs text-slate-500">Configure your university, department, and portal titles</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                Institution / University Name
              </label>
              <input
                type="text"
                value={form.institutionName}
                onChange={(e) => setForm({ ...form, institutionName: e.target.value })}
                placeholder="e.g. Islamic University of Technology"
                className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                Department / Batch Name
              </label>
              <input
                type="text"
                value={form.departmentName}
                onChange={(e) => setForm({ ...form, departmentName: e.target.value })}
                placeholder="e.g. Department of Industrial & Production Engineering"
                className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                Portal Display Title
              </label>
              <input
                type="text"
                value={form.portalTitle}
                onChange={(e) => setForm({ ...form, portalTitle: e.target.value })}
                placeholder="e.g. Classroom Management System"
                className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
            </div>
          </div>
        </div>

        {/* Logos & Assets */}
        <div className="glass p-8 rounded-[2rem] border border-white/60 dark:border-slate-800 bg-white/70 dark:bg-slate-900/70 shadow-xl space-y-6">
          <div className="flex items-center gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
            <Building2 className="w-6 h-6 text-indigo-500" />
            <div>
              <h2 className="text-xl font-bold text-slate-800 dark:text-slate-100">Logos & Visual Assets</h2>
              <p className="text-xs text-slate-500">Provide image URLs or CDN paths for your institution</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                Institution Logo URL
              </label>
              <input
                type="text"
                value={form.institutionLogoUrl}
                onChange={(e) => setForm({ ...form, institutionLogoUrl: e.target.value })}
                placeholder="https://.../institution-logo.png"
                className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                Departmental Crest / Logo URL
              </label>
              <input
                type="text"
                value={form.departmentLogoUrl}
                onChange={(e) => setForm({ ...form, departmentLogoUrl: e.target.value })}
                placeholder="https://.../department-badge.png"
                className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>
        </div>

        {/* Security & Access Constraint */}
        <div className="glass p-8 rounded-[2rem] border border-white/60 dark:border-slate-800 bg-white/70 dark:bg-slate-900/70 shadow-xl space-y-6">
          <div className="flex items-center gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
            <Globe className="w-6 h-6 text-amber-500" />
            <div>
              <h2 className="text-xl font-bold text-slate-800 dark:text-slate-100">Access & Domain Restrictions</h2>
              <p className="text-xs text-slate-500">Constrain Google OAuth sign-in to authorized institutional emails</p>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
              Allowed Email Domains (Comma-separated)
            </label>
            <input
              type="text"
              value={form.allowedEmailDomains}
              onChange={(e) => setForm({ ...form, allowedEmailDomains: e.target.value })}
              placeholder="e.g. iut-dhaka.edu, alumni.iut-dhaka.edu (Leave blank to allow any domain)"
              className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
            <p className="text-xs text-slate-500 mt-2">
              Students signing in via Google will be checked against this domain suffix and the pre-configured Student Roster.
            </p>
          </div>
        </div>

        {/* Dual Licensing Card */}
        <div className="glass p-8 rounded-[2rem] border border-white/60 dark:border-slate-800 bg-white/70 dark:bg-slate-900/70 shadow-xl space-y-6">
          <div className="flex items-center gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
            <Key className="w-6 h-6 text-purple-500" />
            <div>
              <h2 className="text-xl font-bold text-slate-800 dark:text-slate-100">Dual-Licensing & White-Label</h2>
              <p className="text-xs text-slate-500">Commercial enterprise unbranded deployment key</p>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-100 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            <p className="font-semibold text-slate-800 dark:text-slate-100 mb-1">Open-Source Free Tier Attribution Policy</p>
            This portal is free and open-source. Community deployments proudly display the <strong>"Made with ❤️ by Syed Systems"</strong> footer. If you have purchased an official Commercial White-Label License, enter your license key below to remove the attribution.
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
              White-Label License Key
            </label>
            <input
              type="text"
              value={form.whiteLabelLicenseKey}
              onChange={(e) => setForm({ ...form, whiteLabelLicenseKey: e.target.value })}
              placeholder="SYED-WL-XXXXXXXXXXXXXXXX"
              className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
          </div>
        </div>

        {/* Save Bar */}
        <div className="flex justify-end gap-4 pt-4">
          <button
            type="submit"
            disabled={saving}
            className="flex items-center gap-2 px-8 py-3.5 rounded-2xl bg-brand-600 hover:bg-brand-500 text-white font-bold shadow-lg shadow-brand-500/25 transition-all hover:scale-105 active:scale-95 disabled:opacity-50"
          >
            <Save className="w-5 h-5" />
            {saving ? 'Saving...' : 'Save Branding Configurations'}
          </button>
        </div>
      </form>
    </div>
  )
}
