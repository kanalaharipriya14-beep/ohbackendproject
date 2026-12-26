import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { motion } from 'framer-motion';
import { Compass, Eye, EyeOff, GraduationCap, ArrowRight } from 'lucide-react';
import { toast } from 'sonner';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import useAuth from '../../hooks/useAuth';

const StudentRegister = () => {
  const { register: registerUser } = useAuth();
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm();

  const passwordVal = watch('password');

  const onSubmit = async (data) => {
    setSubmitting(true);
    setFormError('');
    try {
      const { confirmPassword: _cp, ...payload } = data;
      await registerUser({ ...payload, role: 'student' });
      toast.success('Student account created! Welcome to OpportunityHub.');
      navigate('/student/dashboard', { replace: true });
    } catch (err) {
      setFormError(err.message || 'Registration failed.');
      toast.error(err.message || 'Registration failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#070812] px-4 py-10 sm:px-6">
      <Link to="/login" className="mb-6 flex items-center gap-2.5">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#8B5CF6] to-[#3B82F6] text-white">
          <Compass className="h-5 w-5" />
        </div>
        <span className="font-display text-xl font-extrabold text-[#F8FAFC]">
          Opportunity<span className="text-[#8B5CF6]">Hub</span>
        </span>
      </Link>

      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="w-full max-w-2xl rounded-3xl border border-[rgba(148,163,184,0.16)] bg-[#0B1020]/70 backdrop-blur-xl p-6 shadow-card sm:p-10"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#8B5CF6]/15 px-3 py-1 text-xs font-semibold text-[#C4B5FD]">
              <GraduationCap className="h-3.5 w-3.5" /> Student Registration
            </span>
            <h1 className="mt-3 font-display text-2xl font-extrabold text-[#F8FAFC]">
              Create Your Student Account
            </h1>
            <p className="mt-1 text-sm text-[#94A3B8]">
              Discover opportunities, upload your resume, and track applications effortlessly.
            </p>
          </div>
          <Link
            to="/register/organizer"
            className="text-xs font-semibold text-[#A78BFA] hover:underline"
          >
            Hiring or hosting? Register as Organizer →
          </Link>
        </div>

        {formError && (
          <div
            role="alert"
            className="mt-5 rounded-xl border border-red-400/30 bg-red-500/15 px-4 py-3 text-xs font-medium text-red-300"
          >
            {formError}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 grid gap-4 sm:grid-cols-2">
          <Input
            label="Full Name"
            required
            placeholder="e.g. Aarav Mehta"
            error={errors.name?.message}
            {...register('name', { required: 'Full name is required' })}
          />
          <Input
            label="Email Address"
            type="email"
            required
            placeholder="you@college.edu"
            error={errors.email?.message}
            {...register('email', {
              required: 'Email is required',
              pattern: { value: /^\S+@\S+\.\S+$/, message: 'Enter a valid email' },
            })}
          />

          <Input
            label="Password"
            type={showPassword ? 'text' : 'password'}
            required
            placeholder="Min 8 chars, letters + numbers"
            error={errors.password?.message}
            rightElement={
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                aria-label="Toggle password visibility"
                className="text-[#64748B] hover:text-[#E2E8F0]"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            }
            {...register('password', {
              required: 'Password is required',
              minLength: { value: 8, message: 'At least 8 characters' },
              validate: (v) =>
                (/[A-Za-z]/.test(v) && /\d/.test(v)) || 'Must include letters and numbers',
            })}
          />
          <Input
            label="Confirm Password"
            type={showPassword ? 'text' : 'password'}
            required
            placeholder="Re-enter password"
            error={errors.confirmPassword?.message}
            {...register('confirmPassword', {
              required: 'Please confirm your password',
              validate: (v) => v === passwordVal || 'Passwords do not match',
            })}
          />

          <Input
            label="Phone Number"
            placeholder="+91 9876543210"
            error={errors.phone?.message}
            {...register('phone')}
          />
          <Input
            label="College / University"
            required
            placeholder="e.g. NIT Surathkal"
            error={errors.college?.message}
            {...register('college', { required: 'College/university is required' })}
          />

          <Input
            label="Degree"
            required
            placeholder="e.g. B.Tech, BCA, M.Sc"
            error={errors.degree?.message}
            {...register('degree', { required: 'Degree is required' })}
          />
          <Input
            label="Branch / Major"
            required
            placeholder="e.g. Computer Science"
            error={errors.branch?.message}
            {...register('branch', { required: 'Branch is required' })}
          />

          <div className="sm:col-span-2">
            <label htmlFor="academicYear" className="label-text">
              Current Academic Year <span className="text-red-500">*</span>
            </label>
            <select
              id="academicYear"
              className="input-field"
              {...register('academicYear', { required: 'Please select your academic year' })}
            >
              <option value="">Select academic year...</option>
              <option value="1st Year">1st Year</option>
              <option value="2nd Year">2nd Year</option>
              <option value="3rd Year">3rd Year</option>
              <option value="4th Year">4th Year</option>
              <option value="Postgraduate">Postgraduate</option>
              <option value="Recent Graduate">Recent Graduate</option>
            </select>
            {errors.academicYear && (
              <p className="mt-1.5 text-xs font-medium text-red-400">
                {errors.academicYear.message}
              </p>
            )}
          </div>

          <div className="pt-2 sm:col-span-2">
            <Button type="submit" loading={submitting} iconRight={ArrowRight} className="w-full py-3">
              Create Student Account
            </Button>
          </div>
        </form>

        <p className="mt-6 text-center text-xs text-[#94A3B8]">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-[#A78BFA] hover:underline">
            Sign in here
          </Link>
        </p>
      </motion.div>
    </div>
  );
};

export default StudentRegister;
