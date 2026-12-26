import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Compass,
  Menu,
  X,
  Bell,
  LayoutDashboard,
  LogOut,
  ChevronDown,
  User,
} from 'lucide-react';
import { toast } from 'sonner';
import useAuth from '../../hooks/useAuth';
import { getDashboardPathByRole, resolveAssetUrl } from '../../utils/formatters';

const getNavLinksByRole = (role) => {
  if (role === 'organizer') {
    return [
      { to: '/organizer/dashboard', label: 'Dashboard' },
      { to: '/organizer/opportunities', label: 'Opportunities' },
      { to: '/organizer/applicants', label: 'Applicants' },
      { to: '/explore', label: 'Browse' },
      { to: '/about', label: 'About' },
    ];
  }
  if (role === 'admin') {
    return [
      { to: '/admin/dashboard', label: 'Dashboard' },
      { to: '/admin/users', label: 'Users' },
      { to: '/admin/organizers', label: 'Organizers' },
      { to: '/admin/opportunities', label: 'Opportunities' },
      { to: '/admin/analytics', label: 'Analytics' },
    ];
  }
  // Authenticated student navigation
  return [
    { to: '/home', label: 'Home' },
    { to: '/explore', label: 'Explore Opportunities' },
    { to: '/home#categories', label: 'Categories', isHash: true },
    { to: '/student/applications', label: 'My Applications' },
    { to: '/student/saved', label: 'Saved' },
  ];
};

const Navbar = () => {
  const { user, isAuthenticated, unreadCount, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleCategoriesClick = (e) => {
    e.preventDefault();
    setMobileOpen(false);
    if (location.pathname === '/home') {
      const el = document.getElementById('categories');
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    } else {
      navigate('/home');
      setTimeout(() => {
        const el = document.getElementById('categories');
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      }, 240);
    }
  };

  const handleLogout = async () => {
    setMenuOpen(false);
    setMobileOpen(false);
    await logout();
    toast.success('You have been logged out.');
    navigate('/login', { replace: true });
  };

  const dashboardPath = user ? getDashboardPathByRole(user.role) : '/login';
  const profilePath =
    user?.role === 'organizer'
      ? '/organizer/profile'
      : user?.role === 'student'
      ? '/student/profile'
      : '/admin/dashboard';
  const navLinks = user ? getNavLinksByRole(user.role) : [];

  return (
    <header
      className={`sticky top-0 z-40 w-full transition-all duration-300 ${
        scrolled
          ? 'border-b border-white/10 bg-[#070812]/80 shadow-soft backdrop-blur-xl'
          : 'border-b border-white/5 bg-[#070812]/55 backdrop-blur-lg'
      }`}
    >
      <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link to={dashboardPath} className="group flex items-center gap-2.5">
          <div className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#8B5CF6] via-[#3B82F6] to-[#22D3EE] text-white shadow-glow transition-transform duration-200 group-hover:scale-105">
            <Compass className="h-5 w-5" />
          </div>
          <span className="font-display text-lg font-extrabold tracking-tight text-[#F8FAFC]">
            Opportunity<span className="gradient-text">Hub</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Primary navigation">
          {navLinks.map((item) =>
            item.isHash ? (
              <button
                key={item.label}
                type="button"
                onClick={handleCategoriesClick}
                className="rounded-xl px-3.5 py-2 text-sm font-medium text-[#94A3B8] transition-all hover:bg-white/5 hover:text-[#F8FAFC]"
              >
                {item.label}
              </button>
            ) : (
              <NavLink
                key={item.label}
                to={item.to}
                className={({ isActive }) =>
                  `relative rounded-xl px-3.5 py-2 text-sm font-medium transition-all ${
                    isActive
                      ? 'bg-[#8B5CF6]/15 text-[#F8FAFC] ring-1 ring-[#8B5CF6]/40 shadow-sm'
                      : 'text-[#94A3B8] hover:bg-white/5 hover:text-[#F8FAFC]'
                  }`
                }
              >
                {item.label}
              </NavLink>
            )
          )}
        </nav>

        <div className="hidden items-center gap-3 lg:flex">
          {isAuthenticated && user && (
            <>
              <Link
                to={dashboardPath}
                className="hidden items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-semibold text-[#CBD5E1] transition-all hover:border-[#22D3EE]/50 hover:text-[#22D3EE] xl:inline-flex"
              >
                <LayoutDashboard className="h-3.5 w-3.5" />
                Dashboard
              </Link>

              {user.role === 'student' && (
                <Link
                  to="/student/notifications"
                  aria-label="Notifications"
                  className="relative rounded-xl border border-white/15 bg-white/5 p-2 text-[#CBD5E1] transition-all hover:border-[#22D3EE]/50 hover:text-[#22D3EE] hover:shadow-glow-cyan"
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
                  onClick={() => setMenuOpen((o) => !o)}
                  className="flex items-center gap-2.5 rounded-xl border border-white/15 bg-white/5 py-1.5 pl-1.5 pr-3 text-sm font-medium text-[#F8FAFC] backdrop-blur-md transition-all hover:border-[#8B5CF6]/60"
                >
                  {user.profileImage || user.organizationLogo ? (
                    <img
                      src={resolveAssetUrl(user.profileImage || user.organizationLogo)}
                      alt={user.name}
                      className="h-7 w-7 rounded-lg object-cover ring-1 ring-[#22D3EE]/40"
                    />
                  ) : (
                    <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-[#8B5CF6] to-[#3B82F6] text-xs font-bold text-white">
                      {user.name?.charAt(0)?.toUpperCase() || 'U'}
                    </div>
                  )}
                  <span className="max-w-[130px] truncate">{user.name}</span>
                  <ChevronDown className="h-3.5 w-3.5 text-[#94A3B8]" />
                </button>

                <AnimatePresence>
                  {menuOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 6, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 4, scale: 0.98 }}
                      transition={{ duration: 0.15 }}
                      onMouseLeave={() => setMenuOpen(false)}
                      className="absolute right-0 mt-2 w-56 overflow-hidden rounded-2xl border border-white/15 bg-[#0B1020]/95 p-1.5 shadow-2xl backdrop-blur-xl"
                    >
                      <div className="border-b border-white/10 px-3 py-2">
                        <p className="truncate text-sm font-semibold text-[#F8FAFC]">{user.name}</p>
                        <p className="truncate text-xs capitalize text-[#22D3EE]">{user.role} account</p>
                      </div>
                      <Link
                        to={dashboardPath}
                        onClick={() => setMenuOpen(false)}
                        className="mt-1 flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-[#CBD5E1] hover:bg-[#8B5CF6]/15 hover:text-white"
                      >
                        <LayoutDashboard className="h-4 w-4 text-[#22D3EE]" />
                        Dashboard
                      </Link>
                      <Link
                        to={profilePath}
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-[#CBD5E1] hover:bg-[#8B5CF6]/15 hover:text-white"
                      >
                        <User className="h-4 w-4 text-[#A78BFA]" />
                        Profile &amp; Settings
                      </Link>
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-red-400 hover:bg-red-500/15"
                      >
                        <LogOut className="h-4 w-4" />
                        Log out
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((o) => !o)}
          aria-label="Toggle navigation menu"
          className="rounded-xl border border-white/10 bg-white/5 p-2 text-[#CBD5E1] hover:bg-white/10 lg:hidden"
        >
          {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden border-t border-white/10 bg-[#0B1020]/95 backdrop-blur-xl lg:hidden"
          >
            <div className="space-y-1 px-4 py-4">
              {navLinks.map((item) =>
                item.isHash ? (
                  <button
                    key={item.label}
                    type="button"
                    onClick={handleCategoriesClick}
                    className="block w-full rounded-xl px-3 py-2.5 text-left text-sm font-medium text-[#CBD5E1] hover:bg-white/5"
                  >
                    {item.label}
                  </button>
                ) : (
                  <NavLink
                    key={item.label}
                    to={item.to}
                    onClick={() => setMobileOpen(false)}
                    className={({ isActive }) =>
                      `block rounded-xl px-3 py-2.5 text-sm font-medium ${
                        isActive
                          ? 'bg-[#8B5CF6]/20 text-white font-semibold'
                          : 'text-[#CBD5E1] hover:bg-white/5'
                      }`
                    }
                  >
                    {item.label}
                  </NavLink>
                )
              )}

              {isAuthenticated && user && (
                <div className="mt-3 space-y-2 border-t border-white/10 pt-3">
                  <Link
                    to={dashboardPath}
                    onClick={() => setMobileOpen(false)}
                    className="btn-primary w-full"
                  >
                    <LayoutDashboard className="h-4 w-4" />
                    Go to Dashboard
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="btn-secondary w-full text-red-400 hover:border-red-400/40 hover:bg-red-500/10"
                  >
                    <LogOut className="h-4 w-4" />
                    Log out
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
};

export default Navbar;
