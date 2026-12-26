import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { motion } from 'framer-motion';
import { Compass, Eye, EyeOff, Mail, Lock, ArrowRight, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import AmbientBackdrop from '../../components/three/AmbientBackdrop';
import TiltCard3D from '../../components/three/TiltCard3D';
import useAuth from '../../hooks/useAuth';
import { getDashboardPathByRole } from '../../utils/formatters';

const Login = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    defaultValues: { email: '', password: '', rememberMe: true },
  });

  const onSubmit = async (data) => {
    setSubmitting(true);
    setFormError('');
    try {
      // Role always comes strictly from the verified backend response / MongoDB record
      const user = await login(data);
      toast.success(`Welcome back, ${user.name}!`);
      navigate(getDashboardPathByRole(user.role), { replace: true });
    } catch (err) {
      setFormError(err.message || 'Invalid email or password.');
      toast.error(err.message || 'Login failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid min-h-screen bg-[#070812] lg:grid-cols-12">
      {/* Left dark futuristic branding panel */}
      <div className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-[#070812] via-[#131130] to-[#0B2A4A] p-12 text-white lg:col-span-5 lg:flex">
        <AmbientBackdrop />

        <div className="relative flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#8B5CF6] via-[#3B82F6] to-[#22D3EE] shadow-glow">
            <Compass className="h-5 w-5 text-white" />
          </div>
          <span className="font-display text-xl font-extrabold text-[#F8FAFC]">
            Opportunity<span className="gradient-text">Hub</span>
          </span>
        </div>

        <div className="relative">
          <span className="inline-block rounded-full border border-[#22D3EE]/35 bg-[#22D3EE]/10 px-3.5 py-1 text-[11px] font-bold uppercase tracking-widest text-[#67E8F9]">
            Secure Portal
          </span>
          <h2 className="mt-4 font-display text-3xl font-extrabold leading-tight text-[#F8FAFC]">
            Discover Opportunities. Build Your Future.
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-[#CBD5E1]">
            Sign in once to enter your personalized workspace—Student, Organizer / Recruiter, or
            Administrator—automatically routed by your verified account role.
          </p>
          <ul className="mt-8 space-y-3 text-sm text-[#E2E8F0]">
            {[
              'Secure HttpOnly JWT cookie authentication',
              'Dedicated Student, Organizer & Admin dashboards',
              'Interactive 3D showcase & live application tracking',
            ].map((item) => (
              <li key={item} className="flex items-center gap-2.5">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#22D3EE]" />
                {item}
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-xs text-[#94A3B8]">
          © {new Date().getFullYear()} OpportunityHub · Discover Opportunities. Build Your Future.
        </p>
      </div>

      {/* Right form panel with ambient backdrop & 3D glass tilt card */}
      <div className="relative flex flex-col items-center justify-center overflow-hidden bg-[#070812] px-4 py-12 sm:px-8 lg:col-span-7">
        <AmbientBackdrop />

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="relative z-10 w-full max-w-md"
        >
          {/* Mobile brand header */}
          <div className="mb-8 flex flex-col items-center text-center lg:hidden">
            <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-[#8B5CF6] via-[#3B82F6] to-[#22D3EE] text-white shadow-glow">
              <Compass className="h-6 w-6" />
            </div>
            <span className="font-display text-xl font-extrabold text-[#F8FAFC]">
              Opportunity<span className="gradient-text">Hub</span>
            </span>
            <p className="mt-1 text-xs text-[#94A3B8]">
              Discover Opportunities. Build Your Future.
            </p>
          </div>

          <TiltCard3D intensity={3.5} depth={6} glare>
            <div className="gradient-border-card rounded-3xl p-7 depth-shadow sm:p-9">
              <h1 className="font-display text-2xl font-extrabold text-[#F8FAFC] sm:text-3xl">
                Welcome Back
              </h1>
              <p className="mt-1.5 text-sm text-[#94A3B8]">
                Discover Opportunities. Build Your Future.
              </p>

              {formError && (
                <div
                  role="alert"
                  className="mt-5 rounded-xl border border-red-400/35 bg-red-500/15 px-4 py-3 text-xs font-medium text-red-300"
                >
                  {formError}
                </div>
              )}

              <form onSubmit={handleSubmit(onSubmit)} autoComplete="off" className="mt-6 space-y-4">
                <Input
                  label="Email Address"
                  type="email"
                  icon={Mail}
                  required
                  placeholder="you@example.com"
                  autoComplete="off"
                  error={errors.email?.message}
                  {...register('email', {
                    required: 'Email is required',
                    pattern: { value: /^\S+@\S+\.\S+$/, message: 'Enter a valid email address' },
                  })}
                />

                <Input
                  label="Password"
                  type={showPassword ? 'text' : 'password'}
                  icon={Lock}
                  required
                  placeholder="Enter your password"
                  autoComplete="new-password"
                  error={errors.password?.message}
                  rightElement={
                    <button
                      type="button"
                      onClick={() => setShowPassword((s) => !s)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="text-[#64748B] transition-colors hover:text-[#22D3EE]"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  }
                  {...register('password', { required: 'Password is required' })}
                />

                <div className="flex items-center justify-between pt-1">
                  <label className="flex items-center gap-2 text-xs font-medium text-[#94A3B8]">
                    <input
                      type="checkbox"
                      className="h-4 w-4 rounded border-white/20 bg-[#070812] text-[#8B5CF6] focus:ring-[#8B5CF6]"
                      {...register('rememberMe')}
                    />
                    Remember me
                  </label>
                  <Link
                    to="/forgot-password"
                    className="text-xs font-semibold text-[#22D3EE] transition-colors hover:text-white hover:underline"
                  >
                    Forgot Password?
                  </Link>
                </div>

                <Button
                  type="submit"
                  loading={submitting}
                  iconRight={ArrowRight}
                  className="mt-2 w-full py-3"
                >
                  {submitting ? 'Signing In...' : 'Sign In'}
                </Button>
              </form>

              <div className="mt-6 border-t border-white/10 pt-5 text-center">
                <p className="text-xs text-[#94A3B8]">New to OpportunityHub?</p>
                <Link
                  to="/register"
                  className="btn-secondary mt-3 w-full py-2.5 text-xs"
                >
                  Create Account
                </Link>
                <p className="mt-3 text-[11px] text-[#64748B]">
                  Single sign-in for Student, Organizer &amp; Admin accounts.
                </p>
              </div>
            </div>
          </TiltCard3D>
        </motion.div>
      </div>
    </div>
  );
};

export default Login;
