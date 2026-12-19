'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  Building2,
  ChevronDown,
  Droplets,
  Eye,
  EyeOff,
  Lock,
  Mail,
  MapPin,
  Phone,
  Shield,
  ShieldCheck,
  User,
  Wrench,
} from 'lucide-react';
import { getUserErrorMessage } from '../../lib/apiError.js';
import { authSession } from '../../lib/authSession.js';
import { authService } from './authService.js';

export const ROLE_DASHBOARD_ROUTES = {
  CITIZEN: '/citizen',
  GROUND_TEAM: '/ground-team',
  LOCALITY_HEAD: '/locality-head',
  ADMIN: '/admin',
};

const DASHBOARD_SIGNIN_OPTIONS = [
  {
    role: 'CITIZEN',
    label: 'Citizen Dashboard',
    subtitle: 'Track leaks, water quality & tankers',
    email: 'citizen.ananya@aquanex.io',
    badgeClass: 'bg-[#DCEAF7] text-[#134074]',
    icon: Droplets,
  },
  {
    role: 'GROUND_TEAM',
    label: 'Ground Team Dashboard',
    subtitle: 'Inspect tasks & submit repair proof',
    email: 'team.indiranagar@aquanex.io',
    badgeClass: 'bg-emerald-100 text-emerald-800',
    icon: Wrench,
  },
  {
    role: 'LOCALITY_HEAD',
    label: 'Locality Head Dashboard',
    subtitle: 'Assign teams, verify & manage zone',
    email: 'head.indiranagar@aquanex.io',
    badgeClass: 'bg-amber-100 text-amber-800',
    icon: Building2,
  },
  {
    role: 'ADMIN',
    label: 'Admin Dashboard',
    subtitle: 'Global analytics, users & sensors',
    email: 'admin@aquanex.io',
    badgeClass: 'bg-[#0B2545] text-white',
    icon: Shield,
  },
];

/**
 * Single unified AQUANEX authentication form used for all roles.
 * Automatically resolves user role from the backend session and redirects to
 * Citizen, Ground Team, Locality Head, or Admin dashboards without manual portal selection.
 */
export function UnifiedLoginForm({ initialError = '' }) {
  const router = useRouter();
  const emailBoxRef = useRef(null);
  const passwordInputRef = useRef(null);

  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [phone, setPhone] = useState('');
  const [localityId, setLocalityId] = useState('1');
  const [localError, setLocalError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [showDashboardMenu, setShowDashboardMenu] = useState(false);
  const [selectedDashboardRole, setSelectedDashboardRole] = useState('');

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (emailBoxRef.current && !emailBoxRef.current.contains(event.target)) {
        setShowDashboardMenu(false);
      }
    };
    const handleEscape = (event) => {
      if (event.key === 'Escape') {
        setShowDashboardMenu(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  const handleSelectDashboard = (option) => {
    setSelectedDashboardRole(option.role);
    setEmail(option.email);
    setLocalError('');
    setShowDashboardMenu(false);
    if (passwordInputRef.current) {
      passwordInputRef.current.removeAttribute('readOnly');
      passwordInputRef.current.focus();
    }
  };

  const selectedDashboard = DASHBOARD_SIGNIN_OPTIONS.find(
    (opt) => opt.role === selectedDashboardRole
  );

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLocalError('');

    if (!email.trim()) {
      setLocalError('Email address is required.');
      return;
    }
    if (!password) {
      setLocalError('Password is required.');
      return;
    }

    if (mode === 'register') {
      if (name.trim().length < 2) {
        setLocalError('Full name must be at least 2 characters.');
        return;
      }
      if (password.length < 8) {
        setLocalError('Password must be at least 8 characters with uppercase, lowercase, and a digit.');
        return;
      }
    }

    setSubmitting(true);
    try {
      if (mode === 'login') {
        const res = await authService.login(
          { email: email.trim(), password },
          { sessionStore: authSession }
        );
        const signedInRole = String(res?.data?.user?.role || '').toUpperCase();
        const targetRoute = ROLE_DASHBOARD_ROUTES[signedInRole];
        if (!targetRoute) {
          await authService.logout({}, { sessionStore: authSession }).catch(() => {});
          setLocalError('Your account role is not mapped to an active AQUANEX dashboard.');
          return;
        }
        router.replace(targetRoute);
      } else {
        await authService.registerCitizen(
          {
            name: name.trim(),
            email: email.trim(),
            password,
            ...(phone.trim() ? { phone: phone.trim() } : {}),
            ...(localityId ? { localityId: Number(localityId) } : {}),
          },
          { sessionStore: authSession }
        );
        router.replace('/citizen');
      }
    } catch (err) {
      setLocalError(getUserErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const displayError = localError || initialError;

  return (
    <div className="w-full text-center">
      <h1 className="font-display text-3xl font-bold tracking-tight text-[#0B1C30]">
        {mode === 'login' ? 'Welcome back' : 'Create account'}
      </h1>
      <p className="mt-1.5 text-xs font-medium text-[#38485D]">
        {mode === 'login'
          ? 'Sign in with your AQUANEX credentials to open your dashboard'
          : 'Register your public Citizen account on AQUANEX'}
      </p>

      <form onSubmit={handleSubmit} autoComplete="off" className="mt-6 space-y-3.5 text-left">
        {displayError && (
          <div className="rounded-2xl border border-rose-200 bg-rose-50/90 px-4 py-2.5 text-center text-xs font-medium text-rose-800 backdrop-blur-sm">
            {displayError}
          </div>
        )}

        {mode === 'register' && (
          <div className="relative flex items-center rounded-full border border-white/95 bg-white/85 px-3.5 py-2 shadow-[0_10px_24px_-10px_rgba(11,37,69,0.16),inset_0_1px_2px_rgba(255,255,255,0.9)] backdrop-blur-md transition focus-within:border-[#5B9BD5] focus-within:bg-white">
            <User className="h-3.5 w-3.5 shrink-0 text-[#38485D]" />
            <span aria-hidden="true" className="mx-2.5 h-4 w-px bg-[#B7C8E1]/80" />
            <input
              type="text"
              aria-label="Full Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Full Name"
              className="w-full bg-transparent text-[13px] text-[#0B1C30] placeholder:text-[#64748B] focus:outline-none"
            />
          </div>
        )}

        <div ref={emailBoxRef} className="relative">
          <div className="relative flex items-center rounded-full border border-white/95 bg-white/85 px-3.5 py-2 shadow-[0_10px_24px_-10px_rgba(11,37,69,0.16),inset_0_1px_2px_rgba(255,255,255,0.9)] backdrop-blur-md transition focus-within:border-[#5B9BD5] focus-within:bg-white">
            <Mail className="h-3.5 w-3.5 shrink-0 text-[#38485D]" />
            <span aria-hidden="true" className="mx-2.5 h-4 w-px bg-[#B7C8E1]/80" />
            <input
              id="aquanex-unified-email"
              name="aquanex_unified_email"
              type="email"
              aria-label="Email"
              aria-expanded={mode === 'login' ? showDashboardMenu : undefined}
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (selectedDashboardRole) {
                  setSelectedDashboardRole('');
                }
              }}
              onClick={() => {
                if (mode === 'login') {
                  setShowDashboardMenu(true);
                }
              }}
              onFocus={(e) => {
                e.currentTarget.removeAttribute('readOnly');
                if (mode === 'login') {
                  setShowDashboardMenu(true);
                }
              }}
              readOnly
              placeholder={mode === 'login' ? 'Click to select dashboard or enter email' : 'Email'}
              autoComplete="off"
              required
              className="w-full bg-transparent pr-7 text-[13px] text-[#0B1C30] placeholder:text-[#64748B] focus:outline-none"
            />
            {mode === 'login' && (
              <button
                type="button"
                aria-label="Choose dashboard to sign in"
                onClick={() => setShowDashboardMenu((prev) => !prev)}
                className="absolute right-3 rounded-full p-1 text-[#38485D] transition hover:bg-[#EAF1FF] hover:text-[#0B2545]"
              >
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform duration-200 ${
                    showDashboardMenu ? 'rotate-180' : ''
                  }`}
                />
              </button>
            )}
          </div>

          {mode === 'login' && selectedDashboard && !showDashboardMenu && (
            <div className="mt-1.5 flex items-center justify-between px-3 text-[11px] font-medium text-[#134074]">
              <span>Selected portal: {selectedDashboard.label}</span>
              <button
                type="button"
                onClick={() => setShowDashboardMenu(true)}
                className="underline hover:text-[#0B2545]"
              >
                Switch
              </button>
            </div>
          )}

          {mode === 'login' && showDashboardMenu && (
            <div
              role="listbox"
              aria-label="Select AQUANEX Dashboard"
              className="absolute left-0 right-0 top-full z-40 mt-2 overflow-hidden rounded-2xl border border-[#B7C8E1]/90 bg-white/95 p-1.5 shadow-[0_22px_48px_-12px_rgba(11,37,69,0.28)] backdrop-blur-xl"
            >
              <p className="px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#38485D]/80">
                Choose Dashboard to Login
              </p>
              <div className="space-y-1">
                {DASHBOARD_SIGNIN_OPTIONS.map((option) => {
                  const Icon = option.icon;
                  const isSelected = selectedDashboardRole === option.role;
                  return (
                    <button
                      key={option.role}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onClick={() => handleSelectDashboard(option)}
                      className={`flex w-full items-center justify-between gap-2.5 rounded-xl px-2.5 py-2 text-left transition ${
                        isSelected
                          ? 'bg-[#EAF1FF] ring-1 ring-[#5B9BD5]'
                          : 'hover:bg-[#F4F8FC]'
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span
                          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${option.badgeClass}`}
                        >
                          <Icon className="h-3.5 w-3.5" />
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-[#0B1C30]">
                            {option.label}
                          </p>
                          <p className="truncate text-[10.5px] text-[#38485D]">
                            {option.email}
                          </p>
                        </div>
                      </div>
                      <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[#5B9BD5]" />
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        <div className="relative flex items-center rounded-full border border-white/95 bg-white/85 px-3.5 py-2 shadow-[0_10px_24px_-10px_rgba(11,37,69,0.16),inset_0_1px_2px_rgba(255,255,255,0.9)] backdrop-blur-md transition focus-within:border-[#5B9BD5] focus-within:bg-white">
          <Lock className="h-3.5 w-3.5 shrink-0 text-[#38485D]" />
          <span aria-hidden="true" className="mx-2.5 h-4 w-px bg-[#B7C8E1]/80" />
          <input
            ref={passwordInputRef}
            id="aquanex-unified-password"
            name="aquanex_unified_password"
            type={showPassword ? 'text' : 'password'}
            aria-label="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onFocus={(e) => e.currentTarget.removeAttribute('readOnly')}
            readOnly
            placeholder="Password"
            autoComplete="new-password"
            required
            className="w-full bg-transparent pr-7 text-[13px] text-[#0B1C30] placeholder:text-[#64748B] focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setShowPassword((p) => !p)}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            className="absolute right-3 rounded-full p-1 text-[#38485D] transition hover:text-[#0B2545]"
          >
            {showPassword ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
          </button>
        </div>

        {mode === 'register' && (
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="relative flex items-center rounded-full border border-white/95 bg-white/85 px-3.5 py-2 shadow-[0_8px_20px_-10px_rgba(11,37,69,0.16)] backdrop-blur-md">
              <Phone className="h-3.5 w-3.5 shrink-0 text-[#38485D]" />
              <span aria-hidden="true" className="mx-2 h-4 w-px bg-[#B7C8E1]/80" />
              <input
                type="tel"
                aria-label="Phone"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Phone (opt)"
                className="w-full bg-transparent text-xs text-[#0B1C30] placeholder:text-[#64748B] focus:outline-none"
              />
            </div>

            <div className="relative flex items-center rounded-full border border-white/95 bg-white/85 px-3.5 py-2 shadow-[0_8px_20px_-10px_rgba(11,37,69,0.16)] backdrop-blur-md">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-[#38485D]" />
              <span aria-hidden="true" className="mx-2 h-4 w-px bg-[#B7C8E1]/80" />
              <select
                aria-label="Locality Zone"
                value={localityId}
                onChange={(e) => setLocalityId(e.target.value)}
                className="w-full bg-transparent text-xs text-[#0B1C30] focus:outline-none"
              >
                <option value="1">Indiranagar Zone 4</option>
                <option value="2">Koramangala Block 3</option>
                <option value="3">Whitefield Sector 2</option>
              </select>
            </div>
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="relative mt-2 flex w-full items-center justify-center rounded-full bg-gradient-to-r from-[#0B2545] via-[#134074] to-[#5B9BD5] py-2.5 text-[13px] font-semibold text-white shadow-[0_14px_30px_-8px_rgba(19,64,116,0.55)] transition hover:opacity-95 disabled:opacity-60"
        >
          <span>
            {submitting
              ? mode === 'login'
                ? 'Signing in...'
                : 'Creating account...'
              : mode === 'login'
                ? 'Sign in'
                : 'Create account'}
          </span>
          <span className="absolute right-2 flex h-7 w-7 items-center justify-center rounded-full border border-white/45 bg-white/15">
            <ArrowRight className="h-3.5 w-3.5 text-white" />
          </span>
        </button>
      </form>

      <div className="my-5 flex items-center gap-3">
        <span className="h-px flex-1 bg-[#B7C8E1]/70" />
        <span className="text-[11px] font-semibold uppercase tracking-wider text-[#38485D]/75">
          or
        </span>
        <span className="h-px flex-1 bg-[#B7C8E1]/70" />
      </div>

      <button
        type="button"
        onClick={() => {
          setMode(mode === 'login' ? 'register' : 'login');
          setLocalError('');
          setShowDashboardMenu(false);
        }}
        className="w-full text-center text-sm font-semibold text-[#134074] transition hover:text-[#0B2545]"
      >
        {mode === 'login' ? 'Create Citizen account' : 'Sign in instead'}
      </button>

      <div className="mt-4 flex items-center justify-center gap-2 rounded-2xl border border-white/80 bg-white/60 px-4 py-2 text-[11px] text-[#38485D] backdrop-blur-sm">
        <ShieldCheck className="h-4 w-4 shrink-0 text-[#134074]" />
        <span>Unified AQUANEX sign-in · Routes automatically by account role</span>
      </div>
    </div>
  );
}
