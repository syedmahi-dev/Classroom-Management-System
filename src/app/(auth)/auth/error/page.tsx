export const dynamic = 'force-dynamic';
import Link from 'next/link'
import { AlertTriangle, XCircle } from 'lucide-react'
import { getAppSettings } from '@/lib/app-settings'
import { SyedSystemsFooter } from '@/components/layout/SyedSystemsFooter'

export const metadata = {
  title: 'Sign-in problem',
}

interface Props {
  searchParams: { [key: string]: string | string[] | undefined }
}

export default async function AuthErrorPage({ searchParams }: Props) {
  const getParamStr = (val: string | string[] | undefined) => Array.isArray(val) ? val[0] : val
  const errorKey = getParamStr(searchParams?.error) || getParamStr(searchParams?.reason) || 'default'
  const { allowedDomain } = await getAppSettings()

  const ERROR_MESSAGES: Record<string, { title: string; message: string }> = {
    domain: {
      title: 'Domain Mismatch',
      message: allowedDomain
        ? `Only users with @${allowedDomain} email addresses can access this portal. Please try signing in with your @${allowedDomain} Google account.`
        : 'Your Google account is not allowed to access this portal.',
    },
    roster: {
      title: 'Not on the Class List',
      message: 'Your account has not been added to this portal yet. Ask your class representative to add your email on the Users page.',
    },
    AccessDenied: {
      title: 'Access Denied',
      message: 'You do not have permission to access this resource or your sign-in was rejected.',
    },
    OAuthSignin: {
      title: 'OAuth Error',
      message: 'There was a problem connecting to the OAuth provider. Please try again.',
    },
    OAuthCallback: {
      title: 'OAuth Callback Error',
      message: 'There was a problem during the callback. Please try signing in again.',
    },
    EmailSignInError: {
      title: 'Sign In Error',
      message: 'There was a problem with your sign in. Please check your email and try again.',
    },
    CredentialsSignin: {
      title: 'Invalid Credentials',
      message: 'The email or 2FA code you provided could not be authenticated. Please check and try again.',
    },
    default: {
      title: 'Authentication Error',
      message: 'An unexpected error occurred during authentication. Please try again.',
    },
  }

  const currentError = ERROR_MESSAGES[errorKey] || ERROR_MESSAGES.default

  return (
    <div className="min-h-[100dvh] flex items-center justify-center px-4 py-10" style={{ background: 'var(--shell-bg)' }}>
      <div className="w-full max-w-md">
        <div
          className="rounded-2xl shadow-2xl p-8 text-center"
          style={{
            background: 'var(--card-bg)',
            backdropFilter: 'blur(24px)',
            WebkitBackdropFilter: 'blur(24px)',
            border: '1px solid var(--card-border)',
          }}
        >
          {/* Error Icon */}
          <div className="mb-6 flex justify-center">
            <div className="w-16 h-16 rounded-full flex items-center justify-center bg-red-500/10 border border-red-500/20">
              <AlertTriangle className="w-8 h-8 text-red-500 dark:text-red-400" />
            </div>
          </div>

          {/* Error Title and Message */}
          <h1 className="text-2xl font-bold mb-2 text-slate-900 dark:text-white" style={{ fontFamily: 'var(--font-sora, sans-serif)' }}>
            {currentError.title}
          </h1>
          <p className="mb-6" style={{ color: 'var(--text-secondary)' }}>
            Sorry, there was an issue signing you in. Here's what happened:
          </p>

          <div role="alert" className="rounded-xl p-4 mb-6 bg-red-500/10 border border-red-500/30">
            <p className="text-sm text-red-700 dark:text-red-300 flex items-start gap-2 text-left">
              <XCircle className="w-4 h-4 mt-0.5 flex-shrink-0" aria-hidden="true" />
              {currentError.message}
            </p>
          </div>

          {/* Action Buttons */}
          <div className="space-y-3 flex flex-col">
            <Link
              href="/login"
              className="py-3 px-4 bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-500 hover:to-blue-500 text-white font-semibold rounded-xl transition-all active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-indigo-400 focus-visible:outline-none"
            >
              Try Signing In Again
            </Link>
            <Link
              href="/"
              className="py-3 px-4 font-semibold rounded-xl transition-all active:scale-[0.98] text-slate-700 dark:text-slate-200 hover:bg-slate-500/10 focus-visible:ring-2 focus-visible:ring-indigo-400 focus-visible:outline-none"
              style={{ border: '1px solid var(--card-border)' }}
            >
              Go Home
            </Link>
          </div>

          {/* Support Information */}
          <div className="mt-8 pt-6 text-sm" style={{ borderTop: '1px solid var(--separator)', color: 'var(--text-secondary)' }}>
            <p>
              <strong className="text-slate-800 dark:text-slate-100">Need help?</strong> Contact the Class Representative (CR) for assistance.
            </p>
            {allowedDomain && (
              <p className="mt-2">
                Make sure you're using your official email address (username@{allowedDomain}).
              </p>
            )}
          </div>
        </div>
        <SyedSystemsFooter className="mt-4" />
      </div>
    </div>
  )
}
