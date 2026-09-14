/**
 * SEO: JSON-LD Structured Data Component
 * Implements Schema.org markup for better search engine understanding
 */
import type { AppSettings } from '@/lib/app-settings-defaults'

interface JsonLdProps {
  data: Record<string, any>
}

export function JsonLd({ data }: JsonLdProps) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        // Escape "<" so admin-provided names can't close the script tag
        __html: JSON.stringify(data).replace(/</g, '\\u003c'),
      }}
      suppressHydrationWarning
    />
  )
}

/**
 * Organization schema for the portal
 * Helps search engines understand the organization
 */
export function organizationSchema({ portalName, institutionName, logoUrl, seoDescription }: AppSettings, siteUrl: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: portalName,
    url: siteUrl,
    logo: new URL(logoUrl, siteUrl).toString(),
    description: seoDescription || `Centralized academic management portal${institutionName ? ` for ${institutionName}` : ''}`,
  }
}

/**
 * WebSite schema with search action
 * Enables sitelinks search box in Google
 */
export function websiteSchema({ portalName }: AppSettings, siteUrl: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: portalName,
    url: siteUrl,
    potentialAction: {
      '@type': 'SearchAction',
      target: {
        '@type': 'EntryPoint',
        urlTemplate: `${siteUrl}/search?q={search_term_string}`,
      },
      'query-input': 'required name=search_term_string',
    },
  }
}

/**
 * BreadcrumbList schema for navigation
 */
export function BreadcrumbSchema({ items }: { items: Array<{ name: string; url: string }> }) {
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: item.url,
    })),
  }

  return <JsonLd data={schema} />
}
