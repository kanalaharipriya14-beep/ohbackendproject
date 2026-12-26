import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Menu,
  Bell,
  ExternalLink,
  Search,
  ChevronDown,
  LogOut,
  User,
} from 'lucide-react';
import { toast } from 'sonner';
import Sidebar from './Sidebar';
import useAuth from '../../hooks/useAuth';
import StatusBadge from '../common/StatusBadge';
import AmbientBackdrop from '../three/AmbientBackdrop';
import { resolveAssetUrl } from '../../utils/formatters';

const DashboardLayout = ({ children, title, subtitle, actions }) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [quickQuery, setQuickQuery] = useState('');
  const [profileOpen, setProfileOpen] = useState(false);
  const { user, unreadCount, logout } = useAuth();
  const navigate = useNavigate();

  const handleQuickSearch = (e) => {
    e.preventDefault();
    const q = quickQuery.trim();
    navigate(q ? `/explore?search=${encodeURIComponent(q)}` : '/explore');
  };

  const handleLogout = async () => {
    setProfileOpen(false);
    await logout();
    toast.success('Logged out successfully.');
    navigate('/login', { replace: true });
  };

  const profilePath =
    user?.role === 'organizer'
      ? '/organizer/profile'
      : user?.role === 'student'
      ? '/student/profile'
      : '/admin/dashboard';

  return (
    <div className="relative min-h-screen bg-[#070812] text-[#F8FAFC]">
      <Sidebar
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed((c) => !c)}
      />

      <div
        className={`relative flex min-h-screen flex-col transition-all duration-300 ${
          collapsed ? 'lg:pl-[76px]' : 'lg:pl-64'
        }`}
      >
        <AmbientBackdrop className="fixed inset-0 opacity-75" />

        {/* Glassmorphic Top Navigation */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-white/10 bg-[#0B1020]/70 px-4 backdrop-blur-2xl sm:px-6 lg:px-8">
          <div className="flex flex-1 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation sidebar"
              className="rounded-xl border border-white/10 bg-white/5 p-2 text-[#CBD5E1] hover:bg-white/10 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>

            <form onSubmit={handleQuickSearch} className="relative hidden max-w-sm flex-1 md:block">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
              <input
                type="text"
                value={quickQuery}
                onChange={(e) => setQuickQuery(e.target.value)}
                placeholder="Quick search opportunities..."
                aria-label="Quick search opportunities"
                className="w-full rounded-xl border border-white/10 bg-[#070812]/65 py-2 pl-10 pr-3 text-xs text-[#F8FAFC] placeholder-[#64748B] transition-all focus:border-[#22D3EE]/60 focus:outline-none focus:ring-2 focus:ring-[#8B5CF6]/25"
              />
            </form>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3">
            {user?.role === 'organizer' && (
              <StatusBadge status={user.verificationStatus || 'pending'} />
            )}

            <Link
              to={user?.role === 'student' ? '/home' : '/explore'}
              className="hidden items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-semibold text-[#CBD5E1] transition-all hover:border-[#22D3EE]/50 hover:text-[#22D3EE] sm:inline-flex"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              {user?.role === 'student' ? '3D Home' : 'Explore'}
            </Link>

            {(user?.role === 'student' || user?.role === 'organizer') && (
              <Link
                to={user.role === 'organizer' ? '/organizer/notifications' : '/student/notifications'}
                aria-label="View notifications"
                className="relative rounded-xl border border-white/10 bg-white/5 p-2 text-[#CBD5E1] transition-all hover:border-[#22D3EE]/50 hover:text-[#22D3EE]"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-gradient-to-r from-[#8B5CF6] to-[#22D3EE] px-1 text-[10px] font-bold text-white">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </Link>
            )}

            <div className="relative">
              <button
                type="button"
                onClick={() => setProfileOpen((o) => !o)}
                className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 py-1 pl-1 pr-2.5 text-xs font-semibold text-[#F8FAFC] transition-all hover:border-[#8B5CF6]/50"
              >
                {user?.profileImage || user?.organizationLogo ? (
                  <img
                    src={resolveAssetUrl(user.profileImage || user.organizationLogo)}
                    alt={user.name}
                    className="h-7 w-7 rounded-lg object-cover ring-1 ring-[#22D3EE]/40"
                  />
                ) : (
                  <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-[#8B5CF6] to-[#3B82F6] text-xs font-bold text-white">
                    {user?.name?.charAt(0)?.toUpperCase() || 'U'}
                  </div>
                )}
                <span className="hidden max-w-[110px] truncate sm:block">{user?.name}</span>
                <ChevronDown className="h-3.5 w-3.5 text-[#94A3B8]" />
              </button>

              <AnimatePresence>
                {profileOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 6, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 4, scale: 0.98 }}
                    transition={{ duration: 0.15 }}
                    onMouseLeave={() => setProfileOpen(false)}
                    className="absolute right-0 mt-2 w-52 overflow-hidden rounded-2xl border border-white/15 bg-[#0B1020]/95 p-1.5 shadow-2xl backdrop-blur-xl"
                  >
                    <div className="border-b border-white/10 px-3 py-2">
                      <p className="truncate text-xs font-bold text-[#F8FAFC]">{user?.name}</p>
                      <p className="truncate text-[11px] capitalize text-[#22D3EE]">{user?.role}</p>
                    </div>
                    <Link
                      to={profilePath}
                      onClick={() => setProfileOpen(false)}
                      className="mt-1 flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-[#CBD5E1] hover:bg-white/10 hover:text-white"
                    >
                      <User className="h-3.5 w-3.5 text-[#A78BFA]" />
                      Profile & Settings
                    </Link>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-red-400 hover:bg-red-500/15"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      Sign Out
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </header>

        <motion.main
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.32, ease: 'easeOut' }}
          className="relative z-10 mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8"
        >
          {(title || actions) && (
            <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                {title && (
                  <h1 className="font-display text-2xl font-extrabold tracking-tight text-[#F8FAFC] sm:text-3xl">
                    {title}
                  </h1>
                )}
                {subtitle && <p className="mt-1 text-sm text-[#94A3B8]">{subtitle}</p>}
              </div>
              {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
            </div>
          )}

          {children}
        </motion.main>
      </div>
    </div>
  );
};

export default DashboardLayout;
