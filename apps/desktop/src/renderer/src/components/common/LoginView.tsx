import React, { useState, useRef, useEffect } from 'react';
import {
  Pickaxe,
  AlertCircle,
  Lock,
  User,
  ArrowRight,
  Users,
  ShieldCheck,
  ChevronDown,
  Crown,
  Calculator,
  Printer,
  Package,
  Eye,
  EyeOff,
  Monitor
} from 'lucide-react';
import { RoleName } from '@quarrybooks/shared';
import { useAuth } from '../../context/AuthContext';
import quarryHeroBg from '../../assets/images/quarry-login-hero.jpg';

interface RoleOption {
  value: RoleName;
  label: string;
  defaultUsername: string;
  icon: React.ComponentType<{ className?: string }>;
}

const ROLE_OPTIONS: RoleOption[] = [
  {
    value: RoleName.SUPER_ADMIN,
    label: 'Super Admin',
    defaultUsername: 'admin',
    icon: Crown
  },
  {
    value: RoleName.ACCOUNTANT,
    label: 'Accountant',
    defaultUsername: 'accountant',
    icon: Calculator
  },
  {
    value: RoleName.BILLING_OPERATOR,
    label: 'Billing Operator',
    defaultUsername: 'billing',
    icon: Printer
  },
  {
    value: RoleName.STORE_KEEPER,
    label: 'Store / Inventory Keeper',
    defaultUsername: 'storekeeper',
    icon: Package
  },
  {
    value: RoleName.AUDITOR,
    label: 'Auditor (View-Only)',
    defaultUsername: 'auditor',
    icon: Eye
  }
];

const DEFAULT_USERNAMES = new Set(ROLE_OPTIONS.map((r) => r.defaultUsername));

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
      if (
        roleDropdownRef.current &&
        !roleDropdownRef.current.contains(event.target as Node)
      ) {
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
    if (!username.trim() || DEFAULT_USERNAMES.has(username.trim().toLowerCase())) {
      setUsername(option.defaultUsername);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      await login(username.trim(), password);
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Authentication failed. Please verify credentials.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const SelectedRoleIcon = selectedRole?.icon || ShieldCheck;

  return (
    <div className="relative min-h-screen w-screen overflow-hidden bg-[#0E0E0E] text-white select-none flex items-center justify-center">
      {/* Quarry Sunset Hero Background */}
      <div
        className="absolute inset-0 bg-cover bg-left-bottom bg-no-repeat pointer-events-none"
        style={{ backgroundImage: `url(${quarryHeroBg})` }}
      />
      {/* Seamless Dark Gradient Overlay */}
      <div className="absolute inset-0 bg-gradient-to-r from-[#0E0E0E]/45 via-[#0E0E0E]/65 to-[#0E0E0E]/95 pointer-events-none" />
      <div className="absolute inset-0 bg-gradient-to-b from-[#0E0E0E]/65 via-transparent to-[#0E0E0E]/75 pointer-events-none" />

      {/* Main Split Content */}
      <div className="relative z-10 w-full max-w-6xl mx-auto px-6 lg:px-12 py-8 flex flex-col lg:flex-row items-center lg:items-stretch justify-between gap-10">
        {/* Left Hero Brand & Title */}
        <div className="hidden lg:flex flex-col justify-start pt-8 max-w-md">
          <div className="flex items-center gap-3 mb-7">
            <div className="p-2.5 bg-gold rounded-xl shadow-lg shadow-amber-500/20">
              <Pickaxe className="w-6 h-6 text-charcoal-950 stroke-[2.5]" />
            </div>
            <span className="text-3xl font-extrabold tracking-tight font-sans">
              Quarry<span className="text-gold">Books</span>
            </span>
          </div>

          <div className="w-8 h-0.5 bg-gold mb-6" />

          <h2 className="text-4xl font-extrabold tracking-tight text-white leading-[1.15] mb-4">
            Official Accounting &amp;
            <br />
            Inventory System
          </h2>

          <p className="text-sm text-gray-300/90 leading-relaxed">
            Jetty Satyanarayana &amp; Others
            <br />
            (Stone Crushing Unit)
          </p>
        </div>

        {/* Right Login Card */}
        <div className="w-full max-w-[420px] p-7 sm:p-8 bg-[#151515]/92 backdrop-blur-md rounded-2xl border border-amber-400/30 shadow-[0_20px_60px_rgba(0,0,0,0.85),0_0_40px_rgba(245,184,0,0.07)]">
          {/* Card Header */}
          <div className="text-center mb-6">
            <div className="inline-flex items-center justify-center p-3 bg-gold rounded-xl shadow-lg shadow-amber-500/20 mb-2.5">
              <Pickaxe className="w-7 h-7 text-charcoal-950 stroke-[2.5]" />
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight text-white font-sans">
              Quarry<span className="text-gold">Books</span>
            </h1>
            <p className="text-[11px] text-white mt-1 uppercase tracking-wider font-bold">
              OFFICIAL ACCOUNTING &amp; INVENTORY SYSTEM
            </p>
            <p className="text-[11px] text-gray-400 mt-0.5">
              Jetty Satyanarayana &amp; Others (Stone Crushing Unit)
            </p>
          </div>

          {error && (
            <div className="mb-4 p-3 bg-red-950/70 border border-red-500/60 text-red-200 rounded-lg text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-red-400 mt-0.5" />
              <span className="leading-relaxed">{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Login As (Role) Dropdown */}
            <div ref={roleDropdownRef} className="relative">
              <label className="flex items-center gap-1.5 text-xs font-semibold text-gray-200 mb-1.5">
                <Users className="w-3.5 h-3.5 text-gray-400" />
                <span>Login As (Role)</span>
              </label>

              <button
                type="button"
                onClick={() => setIsRoleMenuOpen((prev) => !prev)}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg bg-[#111111] border text-sm transition text-left ${
                  isRoleMenuOpen
                    ? 'border-gold ring-1 ring-gold/50 text-white'
                    : 'border-amber-500/40 hover:border-gold/70 text-gray-200'
                }`}
              >
                <span className="flex items-center gap-2.5 truncate">
                  <SelectedRoleIcon
                    className={`w-4 h-4 shrink-0 ${
                      selectedRole?.value === RoleName.SUPER_ADMIN
                        ? 'text-gold'
                        : 'text-gray-400'
                    }`}
                  />
                  <span className={selectedRole ? 'text-white font-medium' : 'text-gray-400'}>
                    {selectedRole ? selectedRole.label : 'Select Role'}
                  </span>
                </span>
                <ChevronDown
                  className={`w-4 h-4 text-gray-400 transition-transform ${
                    isRoleMenuOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {isRoleMenuOpen && (
                <div className="absolute left-0 right-0 mt-1.5 bg-[#191919] border border-amber-500/35 rounded-lg shadow-2xl overflow-hidden z-50 py-1">
                  {ROLE_OPTIONS.map((option) => {
                    const Icon = option.icon;
                    const isActive = selectedRole?.value === option.value;
                    return (
                      <button
                        key={option.value}
                        type="button"
                        onClick={() => handleSelectRole(option)}
                        className={`w-full flex items-center gap-2.5 px-3.5 py-2 text-xs text-left transition ${
                          isActive
                            ? 'bg-gradient-to-r from-amber-500/25 to-amber-500/10 text-white font-semibold'
                            : 'text-gray-300 hover:bg-[#242424] hover:text-white'
                        }`}
                      >
                        <Icon
                          className={`w-4 h-4 shrink-0 ${
                            option.value === RoleName.SUPER_ADMIN
                              ? 'text-gold'
                              : isActive
                              ? 'text-amber-300'
                              : 'text-gray-400'
                          }`}
                        />
                        <span>{option.label}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Operator Username */}
            <div>
              <label className="flex items-center gap-1.5 text-xs font-semibold text-gray-200 mb-1.5">
                <User className="w-3.5 h-3.5 text-gray-400" />
                <span>Operator Username</span>
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-gray-500 absolute left-3 top-3 pointer-events-none" />
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                  className="w-full pl-9 pr-3.5 py-2.5 bg-[#111111] border border-[#333333] rounded-lg text-sm text-white placeholder-gray-500 focus:outline-none focus:border-gold focus:ring-1 focus:ring-gold/50 transition font-medium"
                  placeholder="Enter username"
                />
              </div>
            </div>

            {/* Secure Password */}
            <div>
              <label className="flex items-center gap-1.5 text-xs font-semibold text-gray-200 mb-1.5">
                <Lock className="w-3.5 h-3.5 text-gray-400" />
                <span>Secure Password</span>
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-gray-500 absolute left-3 top-3 pointer-events-none" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="w-full pl-9 pr-10 py-2.5 bg-[#111111] border border-[#333333] rounded-lg text-sm text-white placeholder-gray-500 focus:outline-none focus:border-gold focus:ring-1 focus:ring-gold/50 transition font-medium"
                  placeholder="••••••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-2.5 text-gray-400 hover:text-gray-200 transition p-0.5"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            {/* Sign In Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 px-4 bg-gradient-to-r from-[#F5B800] via-[#F0AE00] to-[#E59E00] hover:from-[#FFC61A] hover:to-[#F0AA00] active:brightness-95 text-charcoal-950 text-sm font-bold rounded-lg shadow-lg shadow-amber-500/20 transition flex items-center justify-center gap-2 mt-2 disabled:opacity-50"
            >
              {loading ? (
                <span>Authenticating...</span>
              ) : (
                <>
                  <span>Sign In to Official Books</span>
                  <ArrowRight className="w-4 h-4 stroke-[2.5]" />
                </>
              )}
            </button>
          </form>

          {/* Footer */}
          <div className="mt-6 pt-4 border-t border-[#2A2A2A] flex items-center justify-center gap-2 text-[11px] text-gray-400 font-medium">
            <Monitor className="w-3.5 h-3.5 text-gray-500" />
            <span>Authorized Desktop Workstation Access Only</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginView;
