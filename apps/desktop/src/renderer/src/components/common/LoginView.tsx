import React, { useState, useRef, useEffect } from 'react';
import {
  AlertCircle,
  LockKeyhole,
  UserRound,
  ShieldCheck,
  ChevronDown,
  Crown,
  Calculator,
  Printer,
  Package,
  Eye,
  EyeOff,
  Loader2
} from 'lucide-react';
import { RoleName } from '@quarrybooks/shared';
import { useAuth } from '../../context/AuthContext';
import { AppLogo } from './AppLogo';
import quarryPhotoBg from '../../assets/images/quarry-crusher-sidebar.jpg';
import './LoginView.css';

interface RoleOption {
  value: RoleName;
  label: string;
  buttonLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}

const ROLE_OPTIONS: RoleOption[] = [
  {
    value: RoleName.SUPER_ADMIN,
    label: 'Super Admin',
    buttonLabel: 'Sign in as Super Admin',
    icon: Crown
  },
  {
    value: RoleName.ACCOUNTANT,
    label: 'Accountant',
    buttonLabel: 'Sign in as Accountant',
    icon: Calculator
  },
  {
    value: RoleName.BILLING_OPERATOR,
    label: 'Billing Operator',
    buttonLabel: 'Sign in as Billing Operator',
    icon: Printer
  },
  {
    value: RoleName.STORE_KEEPER,
    label: 'Store / Inventory Keeper',
    buttonLabel: 'Sign in as Store Keeper',
    icon: Package
  },
  {
    value: RoleName.AUDITOR,
    label: 'Auditor (View Only)',
    buttonLabel: 'Sign in as Auditor',
    icon: Eye
  }
];

const IS_DEMO_LOGIN_ENABLED =
  import.meta.env.DEV && import.meta.env.VITE_ENABLE_DEMO_LOGIN === 'true';

/**
 * Isolated development-only synthetic demonstration credentials.
 * Dead-code eliminated in production builds when import.meta.env.DEV is false.
 */
const DEMO_CREDENTIALS: Record<RoleName, { username: string; password: string }> | null =
  IS_DEMO_LOGIN_ENABLED
    ? {
        [RoleName.SUPER_ADMIN]: {
          username: 'admin',
          password: 'Quarry@Admin2026!'
        },
        [RoleName.ACCOUNTANT]: {
          username: 'accountant',
          password: 'Accountant@2026'
        },
        [RoleName.BILLING_OPERATOR]: {
          username: 'billing',
          password: 'Billing@2026'
        },
        [RoleName.STORE_KEEPER]: {
          username: 'storekeeper',
          password: 'Store@2026'
        },
        [RoleName.AUDITOR]: {
          username: 'auditor',
          password: 'Auditor@2026'
        }
      }
    : null;

export const LoginView: React.FC = () => {
  const { login } = useAuth();
  const [selectedRole, setSelectedRole] = useState<RoleOption | null>(null);
  const [isRoleMenuOpen, setIsRoleMenuOpen] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const roleDropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (roleDropdownRef.current && !roleDropdownRef.current.contains(event.target as Node)) {
        setIsRoleMenuOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsRoleMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const handleSelectRole = (option: RoleOption) => {
    setSelectedRole(option);
    setIsRoleMenuOpen(false);
    setError(null);

    if (DEMO_CREDENTIALS) {
      const creds = DEMO_CREDENTIALS[option.value];
      setUsername(creds.username);
      setPassword(creds.password);
    } else {
      setUsername('');
      setPassword('');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;

    const cleanUser = username.trim();
    if (!cleanUser || !password) {
      setError('Please enter both your username and password.');
      return;
    }

    setError(null);
    setLoading(true);

    try {
      await login(cleanUser, password);
    } catch (err: unknown) {
      const rawMsg = err instanceof Error ? err.message : '';
      if (rawMsg.toLowerCase().includes('connection failed')) {
        setError('Unable to reach the QuarryBooks server. Please ensure the local server is running.');
      } else if (rawMsg.toLowerCase().includes('locked')) {
        setError(rawMsg);
      } else {
        setError('Invalid username or password. Please check your credentials and try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const submitButtonText = selectedRole ? selectedRole.buttonLabel : 'Sign in';

  return (
    <div
      className="qb-login-page relative min-h-screen w-full overflow-y-auto overflow-x-hidden flex flex-col items-center justify-center px-4 py-6 sm:py-8 select-none"
      style={{ backgroundImage: `url(${quarryPhotoBg})` }}
    >
      {/* Subtle daylight readability scrim */}
      <div className="pointer-events-none absolute inset-0 bg-slate-900/15" />

      {/* Centered White Login Card */}
      <div className="qb-login-card relative z-10 px-7 py-7 sm:px-9 sm:py-8">
        {/* 1. Original JS green logo, 2. QuarryBooks, 3. Jetty Satyanarayana */}
        <div className="flex flex-col items-center text-center">
          <div className="hidden lg:block">
            <AppLogo size={84} />
          </div>
          <div className="block lg:hidden">
            <AppLogo size={72} />
          </div>

          <h1 className="qb-login-brand-title mt-3">QuarryBooks</h1>
          <p className="qb-login-company mt-1">Jetty Satyanarayana</p>
        </div>

        {/* 4. Thin horizontal divider */}
        <hr className="my-4 sm:my-5 border-[#E5E7EB]" />

        {/* 5. Sign in */}
        <h2 className="qb-login-heading mb-4">Sign in</h2>

        {error && (
          <div
            role="alert"
            className="mb-4 p-3 bg-[#FEF2F2] border border-[#FECACA] text-[#B91C1C] rounded-[9px] text-[13.5px] flex items-start gap-2"
          >
            <AlertCircle className="w-4 h-4 shrink-0 text-[#DC2626] mt-0.5" />
            <span className="leading-snug">{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* 6. Role selection dropdown */}
          <div ref={roleDropdownRef} className="relative">
            <label htmlFor="login-role-btn" className="qb-login-label block mb-1.5">
              Role
            </label>
            <button
              id="login-role-btn"
              type="button"
              data-open={isRoleMenuOpen ? 'true' : 'false'}
              onClick={() => setIsRoleMenuOpen((o) => !o)}
              aria-haspopup="listbox"
              aria-expanded={isRoleMenuOpen}
              className="qb-login-field w-full px-3.5 flex items-center justify-between text-left"
            >
              <span className="flex items-center gap-2.5 truncate">
                <ShieldCheck
                  className={`w-[19px] h-[19px] shrink-0 ${
                    selectedRole ? 'text-[#087A40]' : 'text-[#667085]'
                  }`}
                />
                <span className={selectedRole ? 'text-[#101828]' : 'text-[#667085]'}>
                  {selectedRole ? selectedRole.label : 'Select your role'}
                </span>
              </span>
              <ChevronDown
                className={`w-4 h-4 text-[#667085] shrink-0 transition-transform duration-150 ${
                  isRoleMenuOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {isRoleMenuOpen && (
              <div
                role="listbox"
                aria-label="Role options"
                className="qb-login-dropdown absolute left-0 right-0 mt-1.5 bg-white border border-[#DDE3E8] rounded-[10px] shadow-lg py-1.5 z-30"
              >
                {ROLE_OPTIONS.map((option) => {
                  const Icon = option.icon;
                  const isActive = selectedRole?.value === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      role="option"
                      aria-selected={isActive}
                      onClick={() => handleSelectRole(option)}
                      className={`w-full px-3.5 py-2.5 text-left text-[15px] flex items-center gap-2.5 transition ${
                        isActive
                          ? 'bg-[#E8F7EE] text-[#064E2B] font-semibold'
                          : 'text-[#101828] hover:bg-[#F5F7F8]'
                      }`}
                    >
                      <Icon
                        className={`w-[18px] h-[18px] shrink-0 ${
                          isActive ? 'text-[#087A40]' : 'text-[#667085]'
                        }`}
                      />
                      <span>{option.label}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* 7. Username */}
          <div>
            <label htmlFor="login-username" className="qb-login-label block mb-1.5">
              Username
            </label>
            <div className="relative">
              <UserRound className="w-[19px] h-[19px] text-[#667085] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="login-username"
                type="text"
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Enter your username"
                required
                className="qb-login-field w-full pl-11 pr-3.5"
              />
            </div>
          </div>

          {/* 8. Password with visibility toggle */}
          <div>
            <label htmlFor="login-password" className="qb-login-label block mb-1.5">
              Password
            </label>
            <div className="relative">
              <LockKeyhole className="w-[19px] h-[19px] text-[#667085] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                required
                className="qb-login-field w-full pl-11 pr-11"
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#667085] hover:text-[#101828] p-1 transition"
              >
                {showPassword ? (
                  <EyeOff className="w-[19px] h-[19px]" />
                ) : (
                  <Eye className="w-[19px] h-[19px]" />
                )}
              </button>
            </div>
          </div>

          {/* 9. Sign-in button */}
          <button
            type="submit"
            disabled={loading}
            className="qb-login-btn w-full mt-2 disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>Signing in...</span>
              </>
            ) : (
              <span>{submitButtonText}</span>
            )}
          </button>
        </form>

        {/* 10. Powered by Nova5 */}
        <p className="qb-login-powered mt-5 text-center">Powered by Nova5</p>
      </div>
    </div>
  );
};

export default LoginView;
