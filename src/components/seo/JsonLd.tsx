/**
 * SEO: JSON-LD Structured Data Component
 * Implements Schema.org markup for better search engine understanding
 */

interface JsonLdProps {
  data: Record<string, any>
}

export function JsonLd({ data }: JsonLdProps) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(data),
      }}
      suppressHydrationWarning
    />
  )
}

/**
 * Organization schema for IPE-24 Classroom
 * Helps search engines understand the organization
 */
export const organizationSchema = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: 'IPE-24 Classroom',
  alternateName: ['IPE-24 Portal', 'IPE Classroom', 'IUT IPE-24'],
  url: 'https://ipe24.syedsystems.dev',
  logo: 'https://ipe24.syedsystems.dev/iut-logo.svg',
  description: 'Centralized academic management portal for IPE-24 batch at Islamic University of Technology',
  sameAs: [
    'https://www.iut-dhaka.edu',
  ],
  contactPoint: {
    '@type': 'ContactPoint',
    contactType: 'student-support',
    name: 'IPE-24 Batch Support',
  },
  location: {
    '@type': 'Place',
    name: 'Islamic University of Technology',
    address: {
      '@type': 'PostalAddress',
      streetAddress: 'Gazipur',
      addressLocality: 'Dhaka',
      addressCountry: 'BD',
    },
  },
}

/**
 * WebSite schema with search action
 * Enables sitelinks search box in Google
 */
export const websiteSchema = {
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  name: 'IPE-24 Classroom',
  url: 'https://ipe24.syedsystems.dev',
  potentialAction: {
    '@type': 'SearchAction',
    target: {
      '@type': 'EntryPoint',
      urlTemplate: 'https://ipe24.syedsystems.dev/search?q={search_term_string}',
    },
    'query-input': 'required name=search_term_string',
  },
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
