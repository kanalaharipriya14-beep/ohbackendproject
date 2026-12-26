import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Compass, GraduationCap, Building2, ArrowRight, ArrowLeft, CheckCircle2 } from 'lucide-react';
import AmbientBackdrop from '../../components/three/AmbientBackdrop';
import TiltCard3D from '../../components/three/TiltCard3D';

const RegisterChoice = () => {
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-[#070812] px-4 py-12 text-[#F8FAFC] sm:px-6">
      <AmbientBackdrop />

      <div className="relative z-10 w-full max-w-4xl">
        <div className="mb-8 flex flex-col items-center text-center">
          <Link to="/login" className="group mb-5 flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#8B5CF6] via-[#3B82F6] to-[#22D3EE] text-white shadow-glow transition-transform group-hover:scale-105">
              <Compass className="h-5 w-5" />
            </div>
            <span className="font-display text-xl font-extrabold text-[#F8FAFC]">
              Opportunity<span className="gradient-text">Hub</span>
            </span>
          </Link>

          <span className="inline-block rounded-full border border-[#8B5CF6]/40 bg-[#8B5CF6]/15 px-3.5 py-1 text-[11px] font-bold uppercase tracking-widest text-[#C4B5FD]">
            Create Account
          </span>
          <h1 className="mt-4 font-display text-3xl font-extrabold tracking-tight text-[#F8FAFC] sm:text-4xl">
            Choose Your OpportunityHub Role
          </h1>
          <p className="mt-2 max-w-xl text-sm text-[#94A3B8]">
            Discover Opportunities. Build Your Future. Select the account type that matches how
            you will use the platform.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          {/* Student Card */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
          >
            <TiltCard3D intensity={7} depth={12}>
              <div className="gradient-border-card group flex h-full flex-col rounded-3xl p-7 depth-shadow sm:p-8">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#8B5CF6] to-[#3B82F6] text-white shadow-glow transition-transform duration-300 group-hover:scale-110">
                  <GraduationCap className="h-7 w-7" />
                </div>

                <h2 className="mt-5 font-display text-2xl font-extrabold text-[#F8FAFC]">
                  Register as Student
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-[#94A3B8]">
                  Discover internships, hackathons, workshops, competitions, scholarships, and
                  startup opportunities in one workspace.
                </p>

                <ul className="mt-5 flex-1 space-y-2.5 text-xs text-[#CBD5E1]">
                  {[
                    'Explore the interactive 3D Home & opportunity catalog',
                    'Upload resumes, certificates & profile photo',
                    'Save opportunities & track application statuses live',
                  ].map((item) => (
                    <li key={item} className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-[#22D3EE]" />
                      {item}
                    </li>
                  ))}
                </ul>

                <Link to="/register/student" className="btn-primary mt-7 w-full py-3">
                  Continue as Student
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </TiltCard3D>
          </motion.div>

          {/* Organizer / Recruiter Card */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: 0.08 }}
          >
            <TiltCard3D intensity={7} depth={12}>
              <div className="gradient-border-card group flex h-full flex-col rounded-3xl p-7 depth-shadow sm:p-8">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[#22D3EE]/40 bg-[#22D3EE]/15 text-[#22D3EE] shadow-glow-cyan transition-transform duration-300 group-hover:scale-110">
                  <Building2 className="h-7 w-7" />
                </div>

                <h2 className="mt-5 font-display text-2xl font-extrabold text-[#F8FAFC]">
                  Register as Organizer / Recruiter
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-[#94A3B8]">
                  Publish opportunities, manage draft and live listings, inspect student resumes,
                  and track applicant pipelines.
                </p>

                <ul className="mt-5 flex-1 space-y-2.5 text-xs text-[#CBD5E1]">
                  {[
                    'Publish internships, hackathons, webinars & more',
                    'Review applicants & update statuses with auto alerts',
                    'Verified organization badge after admin approval',
                  ].map((item) => (
                    <li key={item} className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-[#A78BFA]" />
                      {item}
                    </li>
                  ))}
                </ul>

                <Link to="/register/organizer" className="btn-secondary mt-7 w-full py-3">
                  Continue as Organizer
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </TiltCard3D>
          </motion.div>
        </div>

        <div className="mt-8 flex flex-col items-center gap-3 text-center">
          <p className="text-xs text-[#94A3B8]">
            Administrator accounts are provisioned securely by the system and are never publicly
            registrable.
          </p>
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#22D3EE] transition-colors hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            Already have an account? Back to Sign In
          </Link>
        </div>
      </div>
    </div>
  );
};

export default RegisterChoice;
