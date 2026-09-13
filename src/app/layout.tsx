import React from 'react'
import { Metadata, Viewport } from 'next'
import { Inter, Outfit, Sora, JetBrains_Mono } from 'next/font/google'
import { ThemeProvider } from '@/components/theme-provider'
import { AuthProvider } from '@/components/providers/AuthProvider'
import { Toaster } from 'sonner'
import ServiceWorkerRegistrar from '@/components/ServiceWorkerRegistrar'
import PWAInstallPrompt from '@/components/PWAInstallPrompt'
import { OfflineBanner } from '@/components/layout/OfflineBanner'
import { TransitionProvider } from '@/components/animations/TransitionProvider'
import { Analytics } from '@vercel/analytics/react'
import { SpeedInsights } from '@vercel/speed-insights/next'
import './globals.css'

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: 'cover',
  themeColor: '#090d16',
}

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXTAUTH_URL || 'http://localhost:3000'),
  title: {
    default: 'Classroom Management System | Portal',
    template: '%s | Classroom Management System'
  },
  description: 'Next-generation Classroom Management System & CR Portal for University Batches and Departments. Powered by Syed Systems.',
  keywords: ['classroom management', 'student portal', 'class representative', 'routine', 'announcements', 'exams', 'google drive'],
  authors: [{ name: 'Syed Systems' }],
  creator: 'Syed Systems',
  icons: {
    icon: '/icons/icon-192.png',
    shortcut: '/icons/icon-192.png',
    apple: '/icons/icon-192.png',
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'Classroom',
  },
  robots: {
    index: true,
    follow: true,
  },
  formatDetection: {
    telephone: false,
  },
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
  variable: '--font-mono',
  display: 'swap',
})

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" suppressHydrationWarning className={`${inter.variable} ${outfit.variable} ${sora.variable} ${jetbrainsMono.variable}`}>
      <body className="antialiased min-h-screen font-sans bg-shell text-slate-900 dark:text-slate-100 flex flex-col selection:bg-brand-500/20 selection:text-brand-500">
        <AuthProvider>
          <ThemeProvider
            attribute="class"
            defaultTheme="system"
            enableSystem
            disableTransitionOnChange
          >
            <TransitionProvider>
              <OfflineBanner />
              {children}
              <ServiceWorkerRegistrar />
              <PWAInstallPrompt />
              <Toaster richColors position="top-right" />
              <Analytics />
              <SpeedInsights />
            </TransitionProvider>
          </ThemeProvider>
        </AuthProvider>
      </body>
    </html>
  )
}
