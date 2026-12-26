import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { motion } from 'framer-motion';
import { Compass, Eye, EyeOff, Building2, ArrowRight } from 'lucide-react';
import { toast } from 'sonner';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import useAuth from '../../hooks/useAuth';

const OrganizerRegister = () => {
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
      await registerUser({ ...payload, role: 'organizer' });
      toast.success('Organizer account created! Verification is pending admin review.');
      navigate('/organizer/dashboard', { replace: true });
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
              <Building2 className="h-3.5 w-3.5" /> Organizer / Recruiter Registration
            </span>
            <h1 className="mt-3 font-display text-2xl font-extrabold text-[#F8FAFC]">
              Publish Opportunities on OpportunityHub
            </h1>
            <p className="mt-1 text-sm text-[#94A3B8]">
              New organizer accounts are reviewed by admins to keep the platform verified and safe.
            </p>
          </div>
          <Link
            to="/register/student"
            className="text-xs font-semibold text-[#A78BFA] hover:underline"
          >
            Looking for opportunities? Register as Student →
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
            placeholder="e.g. Priya Sharma"
            error={errors.name?.message}
            {...register('name', { required: 'Full name is required' })}
          />
          <Input
            label="Work Email"
            type="email"
            required
            placeholder="you@company.com"
            error={errors.email?.message}
            {...register('email', {
              required: 'Work email is required',
              pattern: { value: /^\S+@\S+\.\S+$/, message: 'Enter a valid email address' },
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

          <Input label="Phone Number" placeholder="+91 9811122233" {...register('phone')} />
          <Input
            label="Organization Name"
            required
            placeholder="e.g. NovaTech Labs"
            error={errors.organizationName?.message}
            {...register('organizationName', { required: 'Organization name is required' })}
          />

          <div>
            <label htmlFor="organizationType" className="label-text">
              Organization Type <span className="text-red-500">*</span>
            </label>
            <select
              id="organizationType"
              className="input-field"
              {...register('organizationType', { required: 'Select an organization type' })}
            >
              <option value="">Select type...</option>
              <option value="Technology Company">Technology Company</option>
              <option value="Startup">Startup</option>
              <option value="University / College Club">University / College Club</option>
              <option value="Startup Incubator">Startup Incubator</option>
              <option value="Non-Profit / Foundation">Non-Profit / Foundation</option>
              <option value="Other">Other</option>
            </select>
            {errors.organizationType && (
              <p className="mt-1.5 text-xs font-medium text-red-400">
                {errors.organizationType.message}
              </p>
            )}
          </div>

          <Input
            label="Organization Website"
            placeholder="https://yourcompany.com"
            {...register('organizationWebsite')}
          />

          <div className="sm:col-span-2">
            <label htmlFor="organizationDescription" className="label-text">
              Organization Description <span className="text-red-500">*</span>
            </label>
            <textarea
              id="organizationDescription"
              rows={3}
              className="input-field resize-y"
              placeholder="Briefly describe your organization and the opportunities you plan to publish..."
              {...register('organizationDescription', {
                required: 'Organization description is required',
              })}
            />
            {errors.organizationDescription && (
              <p className="mt-1.5 text-xs font-medium text-red-400">
                {errors.organizationDescription.message}
              </p>
            )}
          </div>

          <div className="pt-2 sm:col-span-2">
            <Button type="submit" loading={submitting} iconRight={ArrowRight} className="w-full py-3">
              Create Organizer Account
            </Button>
          </div>
        </form>

        <p className="mt-6 text-center text-xs text-[#94A3B8]">
          Already registered?{' '}
          <Link to="/login" className="font-semibold text-[#A78BFA] hover:underline">
            Sign in here
          </Link>
        </p>
      </motion.div>
    </div>
  );
};

export default OrganizerRegister;
