import { Link, NavLink, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Compass,
  Home,
  LayoutDashboard,
  User,
  Search,
  FileText,
  Bookmark,
  Bell,
  Building2,
  Briefcase,
  PlusCircle,
  Users,
  ShieldCheck,
  Tags,
  BarChart3,
  LogOut,
  X,
  ClipboardList,
  PanelLeftClose,
  PanelLeftOpen,
  Globe2,
  Send,
  ExternalLink,
} from 'lucide-react';
import { toast } from 'sonner';
import useAuth from '../../hooks/useAuth';
import { resolveAssetUrl } from '../../utils/formatters';

const MENU_BY_ROLE = {
  student: [
    { to: '/student/dashboard', label: 'Overview', icon: LayoutDashboard },
    { to: '/home', label: 'Home Showcase', icon: Home },
    { to: '/explore', label: 'Explore', icon: Search },
    { to: '/student/applications', label: 'My Applications', icon: FileText },
    { to: '/student/external-tracker', label: 'External Tracker', icon: ExternalLink },
    { to: '/student/saved', label: 'Saved Opportunities', icon: Bookmark },
    { to: '/student/suggest', label: 'Suggest Opportunity', icon: Send },
    { to: '/student/notifications', label: 'Notifications', icon: Bell, showBadge: true },
    { to: '/student/profile', label: 'Profile & Settings', icon: User },
  ],
  organizer: [
    { to: '/organizer/dashboard', label: 'Overview', icon: LayoutDashboard },
    { to: '/organizer/opportunities', label: 'Manage Opportunities', icon: Briefcase },
    { to: '/organizer/opportunities/create', label: 'Create Opportunity', icon: PlusCircle },
    { to: '/organizer/applicants', label: 'Applicants', icon: Users },
    { to: '/organizer/notifications', label: 'Notifications', icon: Bell, showBadge: true },
    { to: '/organizer/profile', label: 'Organization Profile', icon: Building2 },
  ],
  admin: [
    { to: '/admin/dashboard', label: 'Overview', icon: LayoutDashboard },
    { to: '/admin/users', label: 'Manage Users', icon: Users },
    { to: '/admin/organizers', label: 'Verify Organizers', icon: ShieldCheck },
    { to: '/admin/opportunities', label: 'Opportunities', icon: Briefcase },
    { to: '/admin/import-centre', label: 'Import Centre', icon: Globe2 },
    { to: '/admin/applications', label: 'Applications', icon: ClipboardList },
    { to: '/admin/categories', label: 'Categories', icon: Tags },
    { to: '/admin/analytics', label: 'Analytics & Exports', icon: BarChart3 },
  ],
};

const SidebarContent = ({ onNavigate, collapsed = false, onToggleCollapse }) => {
  const { user, unreadCount, logout } = useAuth();
  const navigate = useNavigate();
  const items = MENU_BY_ROLE[user?.role] || [];

  const handleLogout = async () => {
    await logout();
    toast.success('Logged out successfully.');
    navigate('/login', { replace: true });
  };

  return (
    <div className="relative flex h-full flex-col border-r border-white/10 bg-[#0B1020]/85 text-[#CBD5E1] backdrop-blur-2xl">
      {/* Vertical neon edge line */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 right-0 w-px bg-gradient-to-b from-[#8B5CF6]/45 via-[#3B82F6]/25 to-[#22D3EE]/35"
      />

      {/* Brand */}
      <div className="flex h-16 items-center justify-between border-b border-white/10 px-4">
        <Link
          to={user?.role === 'admin' ? '/admin/dashboard' : user?.role === 'organizer' ? '/organizer/dashboard' : '/student/dashboard'}
          onClick={onNavigate}
          className="group flex items-center gap-2.5 overflow-hidden"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#8B5CF6] via-[#3B82F6] to-[#22D3EE] text-white shadow-glow transition-transform group-hover:scale-105">
            <Compass className="h-[18px] w-[18px]" />
          </div>
          {!collapsed && (
            <span className="whitespace-nowrap font-display text-base font-extrabold text-[#F8FAFC]">
              Opportunity<span className="gradient-text">Hub</span>
            </span>
          )}
        </Link>

        {onNavigate ? (
          <button
            type="button"
            onClick={onNavigate}
            aria-label="Close sidebar"
            className="rounded-lg p-1 text-[#94A3B8] hover:bg-white/10 hover:text-white lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        ) : (
          onToggleCollapse && (
            <button
              type="button"
              onClick={onToggleCollapse}
              title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="hidden rounded-lg p-1.5 text-[#94A3B8] transition-colors hover:bg-white/10 hover:text-[#22D3EE] lg:inline-flex"
            >
              {collapsed ? (
                <PanelLeftOpen className="h-4 w-4" />
              ) : (
                <PanelLeftClose className="h-4 w-4" />
              )}
            </button>
          )
        )}
      </div>

      {/* Role label */}
      {!collapsed && (
        <div className="px-5 pb-2 pt-5">
          <p className="text-[10px] font-bold uppercase tracking-widest text-[#22D3EE]/80">
            {user?.role === 'admin'
              ? 'Admin Console'
              : user?.role === 'organizer'
              ? 'Organizer Portal'
              : 'Student Workspace'}
          </p>
        </div>
      )}

      {/* Navigation */}
      <nav
        className={`flex-1 space-y-1.5 overflow-y-auto px-3 ${collapsed ? 'pt-4' : 'py-2'}`}
        aria-label="Dashboard navigation"
      >
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={onNavigate}
              title={collapsed ? item.label : undefined}
              end={item.to.endsWith('/dashboard') || item.to === '/organizer/opportunities'}
              className="relative block"
            >
              {({ isActive }) => (
                <div
                  className={`group relative flex items-center ${
                    collapsed ? 'justify-center px-2.5' : 'justify-between px-3.5'
                  } rounded-xl py-2.5 text-sm font-medium transition-all duration-150 ${
                    isActive
                      ? 'text-white'
                      : 'text-[#94A3B8] hover:bg-white/5 hover:text-[#F8FAFC]'
                  }`}
                >
                  {isActive && (
                    <motion.div
                      layoutId="sidebarActivePill"
                      transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                      className="absolute inset-0 rounded-xl bg-gradient-to-r from-[#8B5CF6]/35 via-[#3B82F6]/25 to-[#22D3EE]/15 ring-1 ring-[#8B5CF6]/55 shadow-glow"
                    />
                  )}
                  <span className="relative z-10 flex items-center gap-3">
                    <Icon
                      className={`h-4 w-4 shrink-0 ${
                        isActive ? 'text-[#22D3EE]' : 'group-hover:text-[#A78BFA]'
                      }`}
                    />
                    {!collapsed && <span className="whitespace-nowrap">{item.label}</span>}
                  </span>
                  {!collapsed && item.showBadge && unreadCount > 0 && (
                    <span className="relative z-10 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-gradient-to-r from-[#8B5CF6] to-[#22D3EE] px-1.5 text-[10px] font-bold text-white">
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  )}
                </div>
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* Profile footer */}
      <div className="border-t border-white/10 p-3">
        <div
          className={`mb-2 flex items-center ${
            collapsed ? 'justify-center' : 'gap-3'
          } rounded-xl border border-white/10 bg-white/5 p-2.5 backdrop-blur-md`}
        >
          {user?.profileImage || user?.organizationLogo ? (
            <img
              src={resolveAssetUrl(user.profileImage || user.organizationLogo)}
              alt={user.name}
              className="h-9 w-9 shrink-0 rounded-lg object-cover ring-1 ring-[#22D3EE]/40"
            />
          ) : (
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-[#8B5CF6] to-[#3B82F6] text-sm font-bold text-white">
              {user?.name?.charAt(0)?.toUpperCase() || 'U'}
            </div>
          )}
          {!collapsed && (
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-[#F8FAFC]">{user?.name}</p>
              <p className="truncate text-xs text-[#94A3B8]">{user?.email}</p>
            </div>
          )}
        </div>
        <button
          type="button"
          onClick={handleLogout}
          title={collapsed ? 'Sign Out' : undefined}
          className="flex w-full items-center justify-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-[#94A3B8] transition-colors hover:bg-red-500/15 hover:text-red-300"
        >
          <LogOut className="h-4 w-4 shrink-0" />
          {!collapsed && <span>Sign Out</span>}
        </button>
      </div>
    </div>
  );
};

const Sidebar = ({ mobileOpen, onCloseMobile, collapsed, onToggleCollapse }) => {
  return (
    <>
      <aside
        className={`fixed inset-y-0 left-0 z-30 hidden transition-all duration-300 lg:block ${
          collapsed ? 'w-[76px]' : 'w-64'
        }`}
      >
        <SidebarContent collapsed={collapsed} onToggleCollapse={onToggleCollapse} />
      </aside>

      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={onCloseMobile}
              className="absolute inset-0 bg-black/70 backdrop-blur-sm"
            />
            <motion.aside
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ duration: 0.22, ease: 'easeOut' }}
              className="absolute inset-y-0 left-0 w-64 shadow-2xl"
            >
              <SidebarContent onNavigate={onCloseMobile} />
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
};

export default Sidebar;
