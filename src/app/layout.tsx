import React from 'react'
// Build Trigger: Performance Optimization Push v1.2
import { Metadata, Viewport } from 'next'
import { Inter, Outfit, Sora, JetBrains_Mono } from 'next/font/google'
import { ThemeProvider } from '@/components/theme-provider'
import { AuthProvider } from '@/components/providers/AuthProvider'
import { AppSettingsProvider } from '@/components/providers/AppSettingsProvider'
import { Toaster } from 'sonner'
import ServiceWorkerRegistrar from '@/components/ServiceWorkerRegistrar'
import PWAInstallPrompt from '@/components/PWAInstallPrompt'
import { OfflineBanner } from '@/components/layout/OfflineBanner'
import { TransitionProvider } from '@/components/animations/TransitionProvider'
import { Analytics } from '@vercel/analytics/react'
import { SpeedInsights } from '@vercel/speed-insights/next'
import { JsonLd, organizationSchema, websiteSchema } from '@/components/seo/JsonLd'
import { getAppSettings } from '@/lib/app-settings'
import './globals.css'

// Branding and access rules live in the database (Platform Setup), so render per request
export const dynamic = 'force-dynamic'

const siteUrl = (process.env.NEXTAUTH_URL || 'http://localhost:3000').replace(/\/$/, '')

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: 'cover',
  themeColor: '#000008',
}

export async function generateMetadata(): Promise<Metadata> {
  const { portalName, shortName, institutionName, logoUrl } = await getAppSettings()
  const description = `${portalName}${institutionName ? ` for ${institutionName}` : ''}: class routine, announcements, exam tracker, course resources and polls in one place.`

  return {
    metadataBase: new URL(siteUrl),
    title: {
      default: portalName,
      template: `%s | ${portalName}`,
    },
    description,
    keywords: ['class portal', 'academic management', 'student portal', 'classroom management', 'class routine'],
    applicationName: portalName,
    icons: {
      icon: logoUrl,
      shortcut: logoUrl,
      apple: '/icons/icon-192.png',
    },
    appleWebApp: {
      capable: true,
      statusBarStyle: 'black-translucent',
      title: shortName,
    },
    openGraph: {
      type: 'website',
      url: siteUrl,
      siteName: portalName,
      title: portalName,
      description,
      images: [{ url: logoUrl, alt: portalName }],
    },
    twitter: {
      card: 'summary',
      title: portalName,
      description,
      images: [logoUrl],
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        'max-video-preview': -1,
        'max-image-preview': 'large',
        'max-snippet': -1,
      },
    },
    formatDetection: {
      telephone: false,
    },
  }
}

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
})

const outfit = Outfit({
  subsets: ['latin'],
  variable: '--font-outfit',
  weight: ['300', '400', '500', '600', '700', '800'],
  display: 'swap',
})

const sora = Sora({
  subsets: ['latin'],
  variable: '--font-sora',
  weight: ['400', '600', '700'],
  display: 'swap',
})

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-jetbrains-mono',
  weight: ['400', '500'],
  display: 'swap',
})

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const settings = await getAppSettings()

  return (
    <html lang="en" suppressHydrationWarning>
        <head>
          {/* SEO: Structured Data for Organization */}
          <JsonLd data={organizationSchema(settings, siteUrl)} />
          <JsonLd data={websiteSchema(settings, siteUrl)} />

          {/* SEO: Canonical URL */}
          <link rel="canonical" href={siteUrl} />

          {/* SEO: Preconnect to external services */}
          <link rel="preconnect" href="https://fonts.googleapis.com" />
          <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        </head>
        <body className={`${inter.variable} ${outfit.variable} ${sora.variable} ${jetbrainsMono.variable} font-sans antialiased bg-mesh min-h-screen text-slate-900 dark:text-slate-100 selection:bg-cyan-500/30 selection:text-cyan-100`}>
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          enableSystem={false}
          disableTransitionOnChange
        >
          <AuthProvider>
            <AppSettingsProvider settings={settings}>
              <React.Suspense fallback={<div className="min-h-screen bg-slate-950" />}>
                <OfflineBanner />
                <TransitionProvider>
                  {children}
                  <Toaster richColors position="top-right" />
                  <ServiceWorkerRegistrar />
                  <PWAInstallPrompt />
                </TransitionProvider>
                <Analytics />
                <SpeedInsights />
              </React.Suspense>
            </AppSettingsProvider>
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
