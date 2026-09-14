import { describe, it, expect } from 'vitest'
import { appSettingsSchema } from '@/lib/app-settings'

const seo = appSettingsSchema.pick({ googleSiteVerification: true, bingSiteVerification: true, ogImageUrl: true, allowedDomain: true })

describe('Platform settings validation', () => {
  it('accepts a bare search engine verification code', () => {
    const r = seo.parse({ googleSiteVerification: 'abc_DEF-123', bingSiteVerification: '', ogImageUrl: '', allowedDomain: '' })
    expect(r.googleSiteVerification).toBe('abc_DEF-123')
  })

  it('extracts the code from a pasted <meta> tag', () => {
    const r = seo.parse({
      googleSiteVerification: '<meta name="google-site-verification" content="Xy9_abc-DEF" />',
      bingSiteVerification: "<meta name='msvalidate.01' content='1A2B3C4D5E' />",
      ogImageUrl: '',
      allowedDomain: '',
    })
    expect(r.googleSiteVerification).toBe('Xy9_abc-DEF')
    expect(r.bingSiteVerification).toBe('1A2B3C4D5E')
  })

  it('rejects verification values that could inject markup', () => {
    expect(seo.safeParse({ googleSiteVerification: '"><script>', bingSiteVerification: '', ogImageUrl: '', allowedDomain: '' }).success).toBe(false)
  })

  it('only allows site paths or https preview images', () => {
    const base = { googleSiteVerification: '', bingSiteVerification: '', allowedDomain: '' }
    expect(seo.safeParse({ ...base, ogImageUrl: '/og.png' }).success).toBe(true)
    expect(seo.safeParse({ ...base, ogImageUrl: 'https://cdn.example.com/og.png' }).success).toBe(true)
    expect(seo.safeParse({ ...base, ogImageUrl: 'javascript:alert(1)' }).success).toBe(false)
    expect(seo.safeParse({ ...base, ogImageUrl: '//evil.example/og.png' }).success).toBe(false)
  })

  it('normalizes the allowed domain', () => {
    const r = seo.parse({ googleSiteVerification: '', bingSiteVerification: '', ogImageUrl: '', allowedDomain: ' @University.EDU ' })
    expect(r.allowedDomain).toBe('university.edu')
  })
})
