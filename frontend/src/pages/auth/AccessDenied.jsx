import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ShieldAlert, ArrowLeft, LogOut, LayoutDashboard } from 'lucide-react';
import { toast } from 'sonner';
import AmbientBackdrop from '../../components/three/AmbientBackdrop';
import TiltCard3D from '../../components/three/TiltCard3D';
import Button from '../../components/common/Button';
import useAuth from '../../hooks/useAuth';
import { getDashboardPathByRole } from '../../utils/formatters';

const AccessDenied = ({ requiredRoles = [] }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const dashboardPath = user ? getDashboardPathByRole(user.role) : '/login';

  const handleLogout = async () => {
    await logout();
    toast.success('Signed out. Please log in with an authorized account.');
    navigate('/login', { replace: true });
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#070812] px-4 py-12 text-[#F8FAFC]">
      <AmbientBackdrop />
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="relative z-10 w-full max-w-lg"
      >
        <TiltCard3D intensity={4} depth={8}>
          <div className="gradient-border-card rounded-3xl p-8 text-center depth-shadow sm:p-10">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-red-400/35 bg-red-500/15 text-red-300 shadow-lg">
              <ShieldAlert className="h-8 w-8" />
            </div>

            <span className="mt-5 inline-block rounded-full border border-red-400/30 bg-red-500/10 px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-red-300">
              403 · Access Denied
            </span>

            <h1 className="mt-4 font-display text-2xl font-extrabold text-[#F8FAFC] sm:text-3xl">
              Unauthorized Resource
            </h1>

            <p className="mt-3 text-sm leading-relaxed text-[#94A3B8]">
              Your current account role (
              <strong className="capitalize text-[#22D3EE]">{user?.role || 'guest'}</strong>) does
              not have permission to open this page.
              {requiredRoles.length > 0 && (
                <>
                  {' '}
                  Required role:{' '}
                  <strong className="capitalize text-[#C4B5FD]">
                    {requiredRoles.join(' / ')}
                  </strong>
                  .
                </>
              )}
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link to={dashboardPath} className="btn-primary">
                <LayoutDashboard className="h-4 w-4" />
                Go to My Dashboard
              </Link>
              <Button variant="secondary" icon={ArrowLeft} onClick={() => navigate(-1)}>
                Go Back
              </Button>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#94A3B8] transition-colors hover:text-red-300"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign out & switch account
            </button>
          </div>
        </TiltCard3D>
      </motion.div>
    </div>
  );
};

export default AccessDenied;
