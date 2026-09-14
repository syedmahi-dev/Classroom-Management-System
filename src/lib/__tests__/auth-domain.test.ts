import { describe, it, expect } from 'vitest'

// Extract domain-check logic into a testable pure function
function isDomainAllowed(email: string, allowed: string): boolean {
  if (!email || email.includes('\x00')) return false
  return email.toLowerCase().endsWith(`@${allowed}`)
}

describe('Domain restriction', () => {
  const DOMAIN = 'example.edu'

  it('TC-2.1.1: allows valid school email', () => {
    expect(isDomainAllowed('student@example.edu', DOMAIN)).toBe(true)
  })

  it('TC-2.1.2: rejects Gmail account', () => {
    expect(isDomainAllowed('student@gmail.com', DOMAIN)).toBe(false)
  })

  it('TC-2.1.3: rejects email with school domain as subdomain trick', () => {
    expect(isDomainAllowed('hack@example.edu.evil.com', DOMAIN)).toBe(false)
  })

  it('TC-2.1.4: rejects email with school domain prepended (spoofing)', () => {
    expect(isDomainAllowed('example.edu@evil.com', DOMAIN)).toBe(false)
  })

  it('TC-2.1.5: case-insensitive check (uppercase domain)', () => {
    expect(isDomainAllowed('STUDENT@EXAMPLE.EDU', DOMAIN)).toBe(true)
  })

  it('TC-2.1.6: rejects empty email', () => {
    expect(isDomainAllowed('', DOMAIN)).toBe(false)
  })

  it('TC-2.1.7: rejects email with no @ symbol', () => {
    expect(isDomainAllowed('notanemail', DOMAIN)).toBe(false)
  })

  it('TC-2.1.8: rejects email with null character injection', () => {
    expect(isDomainAllowed('user\x00@example.edu', DOMAIN)).toBe(false)
  })
})
