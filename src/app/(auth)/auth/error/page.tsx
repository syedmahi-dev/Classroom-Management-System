export const dynamic = 'force-dynamic';
import Link from 'next/link'
import { AlertTriangle, ShieldX } from 'lucide-react'
import { SyedSystemsFooter } from '@/components/layout/SyedSystemsFooter'

interface Props {
  searchParams: { [key: string]: string | string[] | undefined }
}

export default function AuthErrorPage({ searchParams }: Props) {
  const getParamStr = (val: string | string[] | undefined) => Array.isArray(val) ? val[0] : val
  const errorKey = getParamStr(searchParams?.error) || getParamStr(searchParams?.reason) || 'default'

  const ERROR_MESSAGES: Record<string, { title: string; message: string }> = {
    not_enrolled: {
      title: 'Account Not Enrolled',
      message: 'Your institutional email is not enrolled in the classroom roster yet. Please contact your Class Representative (CR) or Super Admin to request access.',
    },
    domain: {
      title: 'Domain Restriction',
      message: 'Access is restricted to authorized institutional email domains. Please sign in with your official university email.',
    },
    AccessDenied: {
      title: 'Access Denied',
      message: 'You do not have permission to access this portal or your sign-in was rejected.',
    },
    OAuthSignin: {
      title: 'OAuth Error',
      message: 'There was a problem connecting to the Google OAuth provider. Please try again.',
    },
    OAuthCallback: {
      title: 'OAuth Callback Error',
      message: 'There was a problem during authentication callback. Please try signing in again.',
    },
    EmailSignInError: {
      title: 'Sign In Error',
      message: 'There was a problem with your sign-in. Please verify your email and try again.',
    },
    CredentialsSignin: {
      title: 'Invalid Credentials',
      message: 'The email, password, or 2FA code provided is incorrect. Please check and try again.',
    },
    default: {
      title: 'Authentication Error',
      message: 'An unexpected error occurred during authentication. Please try again.',
    },
  }

  const currentError = ERROR_MESSAGES[errorKey] || ERROR_MESSAGES.default

  return (
    <div className="min-h-screen flex flex-col justify-between bg-slate-50 dark:bg-slate-950 px-4 py-8">
      <div className="flex-1 flex items-center justify-center">
        <div className="w-full max-w-md">
          <div className="glass rounded-[2rem] shadow-2xl p-8 text-center border border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80">
            {/* Error Icon */}
            <div className="mb-6 flex justify-center">
              <div className="w-16 h-16 bg-red-100 dark:bg-red-950/40 rounded-full flex items-center justify-center border border-red-200 dark:border-red-900/50">
                {errorKey === 'not_enrolled' ? (
                  <ShieldX className="w-8 h-8 text-red-500" />
                ) : (
                  <AlertTriangle className="w-8 h-8 text-red-500" />
                )}
              </div>
            </div>

            {/* Error Title and Message */}
            <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 mb-2">
              {currentError.title}
            </h1>
            <p className="text-slate-600 dark:text-slate-400 text-sm mb-6 leading-relaxed">
              {currentError.message}
            </p>

            {/* Action Buttons */}
            <div className="space-y-3">
              <Link
                href="/login"
                className="w-full inline-block px-6 py-3 bg-brand-600 hover:bg-brand-500 text-white font-semibold rounded-xl shadow-lg shadow-brand-500/20 transition-all hover:scale-[1.02] active:scale-95"
              >
                Back to Sign In
              </Link>
            </div>
          </div>
        </div>
      </div>

      <SyedSystemsFooter />
    </div>
  )
}
