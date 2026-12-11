import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowLeft, CheckCircle2, Lock, Mail, Moon, Sun, User } from 'lucide-react';
import { toast } from 'sonner';
import { FinTrackMark } from '../components/shared/FinTrackMark';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Input, Label } from '../components/ui/input';
import { useAppStore } from '../hooks/useAppStore';
import { useAuth } from '../hooks/useAuth';

export const Login: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, loading, isConfigured, signIn, signUp } = useAuth();
  const { settings, toggleTheme } = useAppStore();

  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [organization, setOrganization] = useState('FinTrack Financial Desk');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const destination =
    (location.state as { from?: { pathname?: string } } | null)?.from?.pathname || '/dashboard';

  useEffect(() => {
    if (!loading && user) {
      navigate(destination, { replace: true });
    }
  }, [user, loading, navigate, destination]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');

    if (!email.trim() || !email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (mode === 'signup' && fullName.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'signin') {
        const res = await signIn(email, password);
        if (!res.ok) {
          setError(res.error ?? 'Unable to sign in. Please verify your credentials.');
          return;
        }
        toast.success('Signed in to FinTrack');
        navigate(destination, { replace: true });
      } else {
        const res = await signUp({
          email,
          password,
          fullName,
          organization,
        });
        if (!res.ok) {
          setError(res.error ?? 'Unable to create account.');
          return;
        }
        if (res.needsEmailConfirmation) {
          setNotice(
            'Account created. Please check your inbox to confirm your email address, then sign in.'
          );
          setMode('signin');
        } else {
          toast.success('Account created and signed in');
          navigate(destination, { replace: true });
        }
      }
    } catch (err) {
      const authErr = err as { message?: string; status?: number; name?: string };
      console.error('[Login handleSubmit error]', {
        message: authErr?.message ?? String(err),
        status: authErr?.status,
        name: authErr?.name,
        error: err,
      });
      setError(authErr?.message ?? 'Authentication request failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="jaali-pattern flex min-h-screen flex-col bg-[#F6F0E5] text-[#292B28] dark:bg-[#0D1D1A] dark:text-[#EAE4D7]">
      <header className="border-b border-[#B69A68]/30 bg-[#F6F0E5]/95 backdrop-blur-md dark:border-[#2C453E] dark:bg-[#0D1D1A]/95">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link
            to="/"
            className="flex items-center gap-2.5 text-[#173B35] dark:text-[#F6F0E5]"
          >
            <FinTrackMark className="h-8 w-8" />
            <div>
              <span className="block font-display text-lg font-bold leading-none">FinTrack</span>
              <span className="block text-[10px] tracking-wide text-[#A64F3C] dark:text-[#D49B4B]">
                Microloan Management System
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleTheme}
              aria-label={`Switch to ${settings.theme === 'light' ? 'dark' : 'light'} mode`}
            >
              {settings.theme === 'light' ? (
                <Moon className="h-4 w-4" />
              ) : (
                <Sun className="h-4 w-4 text-[#D49B4B]" />
              )}
            </Button>
            <Link
              to="/"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#B69A68]/45 bg-white px-3 text-xs font-medium text-[#173B35] transition-colors hover:bg-[#FBF8F1] dark:border-[#354C46] dark:bg-[#132824] dark:text-[#EAE4D7]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Overview
            </Link>
          </div>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-12">
        <Card className="w-full max-w-md border-[#B69A68]/45 shadow-md">
          <CardHeader className="space-y-1.5 text-center">
            <div className="mx-auto mb-2 flex h-11 w-11 items-center justify-center rounded-xl bg-[#173B35] text-[#F6F0E5] dark:bg-[#D49B4B] dark:text-[#0D1D1A]">
              <Lock className="h-5 w-5" />
            </div>
            <CardTitle className="font-display text-2xl">
              {mode === 'signin' ? 'Sign In to FinTrack' : 'Create Administrator Account'}
            </CardTitle>
            <CardDescription>
              Access your live Supabase PostgreSQL microloan workspace in INR.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-5">
            {!isConfigured && (
              <div className="flex items-start gap-2.5 rounded-xl border border-[#A64F3C]/40 bg-[#FBF1EE] p-3.5 text-xs text-[#A64F3C] dark:border-[#7A3B2E] dark:bg-[#2A1815] dark:text-[#E08772]">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <div>
                  <p className="font-semibold">Supabase environment variables missing</p>
                  <p className="mt-0.5">
                    Configure <span className="font-mono-num">VITE_SUPABASE_URL</span> and{' '}
                    <span className="font-mono-num">VITE_SUPABASE_PUBLISHABLE_KEY</span> to enable
                    authentication and live database access.
                  </p>
                </div>
              </div>
            )}

            <div className="flex rounded-lg border border-[#B69A68]/35 bg-[#F6F0E5] p-1 dark:border-[#354C46] dark:bg-[#0D1D1A]">
              <button
                type="button"
                onClick={() => {
                  setMode('signin');
                  setError('');
                  setNotice('');
                }}
                className={`flex-1 cursor-pointer rounded-md py-1.5 text-xs font-semibold transition-colors ${
                  mode === 'signin'
                    ? 'bg-[#173B35] text-white dark:bg-[#D49B4B] dark:text-[#0D1D1A]'
                    : 'text-[#5C5951] dark:text-[#B3ACA0]'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('signup');
                  setError('');
                  setNotice('');
                }}
                className={`flex-1 cursor-pointer rounded-md py-1.5 text-xs font-semibold transition-colors ${
                  mode === 'signup'
                    ? 'bg-[#173B35] text-white dark:bg-[#D49B4B] dark:text-[#0D1D1A]'
                    : 'text-[#5C5951] dark:text-[#B3ACA0]'
                }`}
              >
                Create Account
              </button>
            </div>

            {notice && (
              <div className="flex items-start gap-2.5 rounded-xl border border-[#173B35]/30 bg-[#EDF5F1] p-3 text-xs text-[#173B35] dark:border-[#2C453E] dark:bg-[#17312C] dark:text-[#6BCB9B]">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{notice}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'signup' && (
                <>
                  <div className="space-y-1.5">
                    <Label htmlFor="auth-fullname">Full Name</Label>
                    <div className="relative">
                      <User className="absolute left-3 top-3 h-4 w-4 text-[#8C887E]" />
                      <Input
                        id="auth-fullname"
                        placeholder="e.g. Vikramaditya Rao"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        className="pl-9"
                        required
                      />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="auth-org">Organization / Desk Name</Label>
                    <Input
                      id="auth-org"
                      placeholder="FinTrack Financial Desk"
                      value={organization}
                      onChange={(e) => setOrganization(e.target.value)}
                    />
                  </div>
                </>
              )}

              <div className="space-y-1.5">
                <Label htmlFor="auth-email">Email Address</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-3 h-4 w-4 text-[#8C887E]" />
                  <Input
                    id="auth-email"
                    type="email"
                    autoComplete="email"
                    placeholder="admin@company.in"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="pl-9"
                    required
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="auth-password">Password</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-3 h-4 w-4 text-[#8C887E]" />
                  <Input
                    id="auth-password"
                    type="password"
                    autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                    placeholder="Minimum 6 characters"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="pl-9"
                    required
                  />
                </div>
              </div>

              {error && (
                <p className="text-xs font-medium text-[#A64F3C] dark:text-[#E08772]">{error}</p>
              )}

              <Button
                type="submit"
                variant="primary"
                className="w-full"
                disabled={submitting || !isConfigured}
              >
                {submitting
                  ? mode === 'signin'
                    ? 'Signing In...'
                    : 'Creating Account...'
                  : mode === 'signin'
                  ? 'Sign In'
                  : 'Create Account'}
              </Button>
            </form>
          </CardContent>
        </Card>
      </main>
    </div>
  );
};
