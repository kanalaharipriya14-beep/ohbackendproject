import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Search,
  ArrowRight,
  Sparkles,
  ShieldCheck,
  Layers,
  TrendingUp,
  BellRing,
  Compass,
  UserPlus,
  Send,
  Briefcase,
  Code2,
  Award,
  CheckCircle2,
  Quote,
  Wrench,
  Trophy,
  Presentation,
  Rocket,
  GraduationCap,
  RefreshCw,
  ServerCrash,
  ArrowUpRight,
  Orbit,
} from 'lucide-react';
import Navbar from '../../components/layout/Navbar';
import Footer from '../../components/layout/Footer';
import CategoryCard from '../../components/opportunities/CategoryCard';
import OpportunityGrid from '../../components/opportunities/OpportunityGrid';
import TiltCard3D from '../../components/three/TiltCard3D';
import AnimatedCounter from '../../components/three/AnimatedCounter';
import AmbientBackdrop from '../../components/three/AmbientBackdrop';
import ParallaxSection from '../../components/three/ParallaxSection';
import { categoryService, opportunityService, savedService } from '../../services';
import useAuth from '../../hooks/useAuth';
import { toast } from 'sonner';

const HeroOrbScene = lazy(() => import('../../components/three/HeroOrbScene'));

const QUICK_CHIPS = [
  { label: 'Internships', slug: 'internships', icon: Briefcase },
  { label: 'Hackathons', slug: 'hackathons', icon: Code2 },
  { label: 'Workshops', slug: 'workshops', icon: Wrench },
  { label: 'Competitions', slug: 'competitions', icon: Trophy },
  { label: 'Webinars', slug: 'seminars-and-webinars', icon: Presentation },
  { label: 'Startups', slug: 'startup-opportunities', icon: Rocket },
  { label: 'Scholarships', slug: 'scholarships', icon: GraduationCap },
];

const PLATFORM_PILLARS = [
  { value: 7, suffix: '', label: 'Curated Categories', detail: 'Internships to scholarships' },
  { value: 3, suffix: '', label: 'Role Dashboards', detail: 'Student, Organizer & Admin' },
  { value: 6, suffix: '', label: 'Application Stages', detail: 'Pending through Accepted' },
  { value: 100, suffix: '%', label: 'API-Driven Data', detail: 'MongoDB Atlas powered' },
];

const SAMPLE_TESTIMONIALS = [
  {
    name: 'Ananya Deshmukh (Sample)',
    role: 'CS Undergraduate · Final Year',
    quote:
      'Having internships, hackathons, and scholarships organized inside one futuristic 3D workspace saved me hours of chasing scattered links across group chats.',
  },
  {
    name: 'Siddharth Rao (Sample)',
    role: 'Campus Hackathon Organizer',
    quote:
      'Publishing an event takes two minutes, and reviewing student resumes with one-click status notifications keeps our entire judging team aligned.',
  },
  {
    name: 'Meera Nair (Sample)',
    role: 'Product Design Student',
    quote:
      'The transparent application status tracker gave me clarity at every stage—from Under Review to Shortlisted—without ever guessing.',
  },
];

import { getDashboardPathByRole } from '../../utils/formatters';

const HOW_IT_WORKS = [
  {
    step: '01',
    title: 'Complete Your Profile',
    description:
      'Add your skills, academic background, and upload your resume once for rapid applications.',
    icon: UserPlus,
    cta: 'Open Profile',
    to: '/student/profile',
  },
  {
    step: '02',
    title: 'Discover Opportunities',
    description:
      'Search and filter live internships, hackathons, workshops, competitions, webinars, startups, and scholarships tailored to you.',
    icon: Compass,
    cta: 'Start Exploring',
    to: '/explore',
  },
  {
    step: '03',
    title: 'Apply and Grow',
    description:
      'Submit applications in seconds, receive real-time status notifications, and keep every milestone tracked in one workspace.',
    icon: Send,
    cta: 'View Dashboard',
    to: '/student/dashboard',
  },
];

const BENEFITS = [
  {
    title: 'All Opportunities in One Place',
    description: 'Seven curated categories covering every stage of a student career journey.',
    icon: Layers,
    cls: 'bg-[#8B5CF6]/15 text-[#A78BFA] border-[#8B5CF6]/30',
  },
  {
    title: 'Verified Organizers',
    description: 'Every organization account is reviewed by administrators for authenticity and trust.',
    icon: ShieldCheck,
    cls: 'bg-[#22D3EE]/15 text-[#22D3EE] border-[#22D3EE]/30',
  },
  {
    title: 'Effortless Application Tracking',
    description: 'Follow each submission from Pending and Under Review through Shortlisted and Accepted.',
    icon: CheckCircle2,
    cls: 'bg-[#3B82F6]/15 text-[#60A5FA] border-[#3B82F6]/30',
  },
  {
    title: 'Smart Notifications',
    description: 'Instant alerts when organizers review your application or post important updates.',
    icon: BellRing,
    cls: 'bg-[#8B5CF6]/15 text-[#C4B5FD] border-[#8B5CF6]/30',
  },
  {
    title: 'Career-Focused Discovery',
    description: 'Filter by skills, work mode, compensation, location, and upcoming deadlines.',
    icon: TrendingUp,
    cls: 'bg-[#22D3EE]/15 text-[#67E8F9] border-[#22D3EE]/30',
  },
  {
    title: 'Immersive 3D Craft',
    description: 'Futuristic glassmorphism, neon depth, smooth parallax, and responsive Three.js graphics.',
    icon: Orbit,
    cls: 'bg-[#3B82F6]/15 text-[#93C5FD] border-[#3B82F6]/30',
  },
];

const HeroSceneSkeleton = () => (
  <div className="flex h-[320px] w-full items-center justify-center sm:h-[430px] lg:h-[490px]">
    <div className="relative h-48 w-48 rounded-full border-2 border-[#22D3EE]/30 bg-gradient-to-br from-[#8B5CF6]/25 to-[#3B82F6]/20 blur-sm animate-pulse" />
  </div>
);

const Home = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [categories, setCategories] = useState([]);
  const [featured, setFeatured] = useState([]);
  const [latest, setLatest] = useState([]);
  const [loading, setLoading] = useState(true);
  const [apiOffline, setApiOffline] = useState(false);
  const [savingId, setSavingId] = useState(null);

  const loadHomeData = useCallback(async () => {
    setLoading(true);
    setApiOffline(false);
    try {
      const [catRes, featRes, latRes] = await Promise.all([
        categoryService.getAll(),
        opportunityService.getAll({ featured: 'true', limit: 6 }),
        opportunityService.getAll({ sort: 'newest', limit: 6 }),
      ]);
      setCategories(catRes.data?.categories || []);
      setFeatured(featRes.data?.opportunities || []);
      setLatest(latRes.data?.opportunities || []);
    } catch (err) {
      if (err.isServerOffline) setApiOffline(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadHomeData();
  }, [loadHomeData, user?._id]);

  const handleHeroSearch = (e) => {
    e.preventDefault();
    const q = searchQuery.trim();
    navigate(q ? `/explore?search=${encodeURIComponent(q)}` : '/explore');
  };

  const handleToggleSave = async (opp) => {
    if (!user) {
      toast.info('Please log in as a student to save opportunities.');
      navigate('/login');
      return;
    }
    if (user.role !== 'student') {
      toast.error('Only student accounts can save opportunities.');
      return;
    }
    setSavingId(opp._id);
    try {
      if (opp.isSaved) {
        await savedService.remove(opp._id);
        toast.success('Removed from saved opportunities.');
      } else {
        await savedService.save(opp._id);
        toast.success('Opportunity saved!');
      }
      const patch = (list) =>
        list.map((item) => (item._id === opp._id ? { ...item, isSaved: !opp.isSaved } : item));
      setFeatured(patch);
      setLatest(patch);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#070812] text-[#F8FAFC]">
      <Navbar />

      <main className="flex-1">
        {/* IMMERSIVE 3D HERO */}
        <section className="relative overflow-hidden border-b border-white/10 bg-gradient-to-b from-[#070812] via-[#0B1020] to-[#070812] pb-20 pt-10 lg:pb-28 lg:pt-16">
          <AmbientBackdrop />

          <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
            <div className="lg:col-span-6">
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4 }}
                className="inline-flex items-center gap-2 rounded-full border border-[#8B5CF6]/40 bg-[#8B5CF6]/15 px-4 py-1.5 text-xs font-semibold text-[#C4B5FD] backdrop-blur-md shadow-glow"
              >
                <Sparkles className="h-3.5 w-3.5 text-[#22D3EE]" />
                Next-Gen 3D Career Hub · Move Cursor to Interact
              </motion.div>

              <motion.h1
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, delay: 0.08 }}
                className="mt-6 font-display text-4xl font-extrabold leading-[1.06] tracking-tight text-[#F8FAFC] sm:text-5xl lg:text-6xl"
              >
                Discover Opportunities.{' '}
                <span className="gradient-text">Build Your Future.</span>
              </motion.h1>

              <motion.p
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, delay: 0.16 }}
                className="mt-5 max-w-xl text-base leading-relaxed text-[#94A3B8] sm:text-lg"
              >
                Find internships, hackathons, workshops, competitions, scholarships, and startup
                fellowships—inside one futuristic, verified 3D workspace engineered for career
                growth.
              </motion.p>

              {/* Futuristic Glass Search Bar */}
              <motion.form
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, delay: 0.24 }}
                onSubmit={handleHeroSearch}
                className="gradient-border-card mt-8 flex max-w-xl flex-col gap-2.5 rounded-2xl p-2 depth-shadow sm:flex-row sm:items-center"
              >
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-[#22D3EE]" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search internships, hackathons, skills..."
                    aria-label="Search opportunities"
                    className="w-full rounded-xl bg-transparent py-2.5 pl-10 pr-3 text-sm text-[#F8FAFC] placeholder-[#64748B] focus:outline-none"
                  />
                </div>
                <button type="submit" className="btn-primary whitespace-nowrap py-2.5 px-6">
                  Search
                  <ArrowRight className="h-4 w-4" />
                </button>
              </motion.form>

              {/* Quick Category Chips */}
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, delay: 0.3 }}
                className="mt-4 flex flex-wrap items-center gap-2"
              >
                {QUICK_CHIPS.map((chip) => {
                  const Icon = chip.icon;
                  return (
                    <Link
                      key={chip.slug}
                      to={`/explore?category=${chip.slug}`}
                      className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-medium text-[#CBD5E1] backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 hover:border-[#22D3EE]/50 hover:bg-[#8B5CF6]/15 hover:text-white"
                    >
                      <Icon className="h-3 w-3 text-[#22D3EE]" />
                      {chip.label}
                    </Link>
                  );
                })}
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, delay: 0.36 }}
                className="mt-8 flex flex-wrap items-center gap-3"
              >
                <Link to="/explore" className="btn-primary px-6 py-3">
                  Explore Opportunities
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link to={user ? getDashboardPathByRole(user.role) : '/login'} className="btn-secondary px-6 py-3">
                  Go to Dashboard
                </Link>
                {user?.role === 'student' && (
                  <Link
                    to="/student/applications"
                    className="inline-flex items-center gap-1 rounded-xl px-3 py-2 text-sm font-semibold text-[#22D3EE] transition-colors hover:text-white"
                  >
                    My Applications <ArrowUpRight className="h-4 w-4" />
                  </Link>
                )}
                {user?.role === 'organizer' && (
                  <Link
                    to="/organizer/opportunities/create"
                    className="inline-flex items-center gap-1 rounded-xl px-3 py-2 text-sm font-semibold text-[#22D3EE] transition-colors hover:text-white"
                  >
                    Create Opportunity <ArrowUpRight className="h-4 w-4" />
                  </Link>
                )}
              </motion.div>
            </div>

            {/* Live Three.js 3D Orbital Core */}
            <div className="relative lg:col-span-6">
              <div className="relative mx-auto max-w-lg">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute left-1/2 top-1/2 h-80 w-80 -translate-x-1/2 -translate-y-1/2 rounded-full bg-gradient-to-tr from-[#8B5CF6]/30 via-[#3B82F6]/25 to-[#22D3EE]/25 blur-[90px]"
                />

                <Suspense fallback={<HeroSceneSkeleton />}>
                  <HeroOrbScene />
                </Suspense>

                {/* Floating Glass HUD Card Top-Left */}
                <motion.div
                  initial={{ opacity: 0, x: -20, y: -10 }}
                  animate={{ opacity: 1, x: 0, y: 0 }}
                  transition={{ duration: 0.6, delay: 0.45 }}
                  className="animate-float gradient-border-card absolute left-0 top-6 hidden items-center gap-3 rounded-2xl px-4 py-3 depth-shadow sm:flex"
                >
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#8B5CF6] to-[#3B82F6] text-white shadow-glow">
                    <Briefcase className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-[#F8FAFC]">7 Live Categories</p>
                    <p className="text-[11px] text-[#94A3B8]">Orbiting in sync</p>
                  </div>
                </motion.div>

                {/* Floating Glass HUD Card Top-Right */}
                <motion.div
                  initial={{ opacity: 0, x: 20, y: -6 }}
                  animate={{ opacity: 1, x: 0, y: 0 }}
                  transition={{ duration: 0.6, delay: 0.55 }}
                  className="animate-float-delayed gradient-border-card absolute right-0 top-14 hidden items-center gap-3 rounded-2xl px-4 py-3 depth-shadow sm:flex"
                >
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#22D3EE]/15 text-[#22D3EE] ring-1 ring-[#22D3EE]/40">
                    <Code2 className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-[#F8FAFC]">Hackathons</p>
                    <p className="text-[11px] text-[#94A3B8]">Build, pitch & win</p>
                  </div>
                </motion.div>

                {/* Floating Glass HUD Card Bottom */}
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.6, delay: 0.65 }}
                  className="animate-float gradient-border-card absolute bottom-6 left-4 hidden items-center gap-3 rounded-2xl px-4 py-3 depth-shadow sm:flex"
                >
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#3B82F6]/20 text-[#60A5FA] ring-1 ring-[#3B82F6]/40">
                    <Award className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-[#F8FAFC]">Verified Organizers</p>
                    <p className="text-[11px] text-[#94A3B8]">Real-time tracking</p>
                  </div>
                </motion.div>
              </div>
            </div>
          </div>
        </section>

        {/* ANIMATED PLATFORM PILLARS */}
        <section className="relative z-10 mx-auto -mt-10 max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="gradient-border-card grid grid-cols-2 gap-3 rounded-3xl p-4 depth-shadow sm:gap-5 sm:p-6 lg:grid-cols-4">
            {PLATFORM_PILLARS.map((item, idx) => (
              <motion.div
                key={item.label}
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.3 }}
                transition={{ duration: 0.35, delay: idx * 0.06 }}
                className="flex flex-col items-center rounded-2xl px-3 py-3 text-center transition-all hover:bg-white/5"
              >
                <p className="gradient-text font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
                  <AnimatedCounter value={item.value} suffix={item.suffix} />
                </p>
                <p className="mt-1 text-xs font-bold text-[#F8FAFC] sm:text-sm">{item.label}</p>
                <p className="mt-0.5 text-[11px] text-[#94A3B8]">{item.detail}</p>
              </motion.div>
            ))}
          </div>
        </section>

        {/* API OFFLINE NOTICE */}
        {apiOffline && (
          <div className="mx-auto max-w-7xl px-4 pt-10 sm:px-6 lg:px-8">
            <div className="gradient-border-card flex flex-col justify-between gap-4 rounded-2xl p-5 sm:flex-row sm:items-center">
              <div className="flex items-start gap-3.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#8B5CF6] to-[#3B82F6] text-white shadow-glow">
                  <ServerCrash className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-bold text-[#F8FAFC]">
                    Backend API is waiting to connect to MongoDB Atlas
                  </p>
                  <p className="mt-0.5 text-xs leading-relaxed text-[#94A3B8]">
                    Add your MongoDB Atlas <code className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[#22D3EE]">MONGO_URI</code> inside <code className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[#22D3EE]">backend/.env</code>, run the seed scripts, and start the backend on port <code className="rounded bg-white/10 px-1.5 py-0.5 font-mono">5000</code> to load live data.
                  </p>
                </div>
              </div>
              <button type="button" onClick={loadHomeData} className="btn-secondary shrink-0 py-2 text-xs">
                <RefreshCw className="h-3.5 w-3.5" /> Retry Connection
              </button>
            </div>
          </div>
        )}

        {/* CATEGORIES SECTION */}
        <section id="categories" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <span className="inline-block rounded-full border border-[#8B5CF6]/40 bg-[#8B5CF6]/15 px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-[#C4B5FD]">
                Interactive 3D Directory
              </span>
              <h2 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-[#F8FAFC]">
                Seven Pathways to Level Up
              </h2>
              <p className="mt-2 max-w-2xl text-sm text-[#94A3B8]">
                Hover any glass card for responsive 3D tilt and cyan sheen. Counts sync live from
                MongoDB Atlas.
              </p>
            </div>
            <Link
              to="/explore"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#22D3EE] hover:text-white"
            >
              View all opportunities <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {loading ? (
              Array.from({ length: 7 }).map((_, i) => (
                <div
                  key={i}
                  className="h-52 animate-pulse rounded-2xl border border-white/10 bg-[#0B1020]/60 p-6"
                />
              ))
            ) : categories.length > 0 ? (
              categories.map((cat, idx) => <CategoryCard key={cat._id} category={cat} index={idx} />)
            ) : (
              QUICK_CHIPS.map((chip, idx) => {
                const Icon = chip.icon;
                const styles = [
                  'bg-[#8B5CF6]/15 text-[#A78BFA] ring-[#8B5CF6]/35',
                  'bg-[#22D3EE]/15 text-[#22D3EE] ring-[#22D3EE]/35',
                  'bg-[#3B82F6]/15 text-[#60A5FA] ring-[#3B82F6]/35',
                ];
                return (
                  <TiltCard3D key={chip.slug} intensity={9} depth={14}>
                    <Link
                      to={`/explore?category=${chip.slug}`}
                      className="gradient-border-card group flex h-full flex-col rounded-2xl p-6 shadow-card"
                    >
                      <div
                        className={`flex h-12 w-12 items-center justify-center rounded-xl ring-1 transition-transform duration-300 group-hover:scale-110 ${
                          styles[idx % styles.length]
                        }`}
                      >
                        <Icon className="h-6 w-6" />
                      </div>
                      <h3 className="mt-5 text-lg font-bold text-[#F8FAFC] transition-colors group-hover:text-[#22D3EE]">
                        {chip.label}
                      </h3>
                      <p className="mt-1.5 flex-1 text-xs text-[#94A3B8]">
                        Connect MongoDB Atlas to display live listing counts.
                      </p>
                      <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#A78BFA]">
                        Explore <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                      </span>
                    </Link>
                  </TiltCard3D>
                );
              })
            )}
          </div>
        </section>

        {/* FEATURED OPPORTUNITIES */}
        <section className="border-y border-white/10 bg-[#0B1020]/55 py-20 backdrop-blur-sm">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <span className="inline-block rounded-full border border-[#22D3EE]/40 bg-[#22D3EE]/15 px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-[#22D3EE]">
                  Spotlight
                </span>
                <h2 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-[#F8FAFC]">
                  Featured Opportunities
                </h2>
                <p className="mt-2 text-sm text-[#94A3B8]">
                  Curated listings loaded directly from your MongoDB Atlas database.
                </p>
              </div>
              <Link to="/explore?featured=true" className="btn-secondary">
                See Featured <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="mt-10">
              <OpportunityGrid
                opportunities={featured}
                loading={loading}
                onToggleSave={handleToggleSave}
                savingId={savingId}
                emptyTitle={
                  apiOffline
                    ? 'Start the backend to load featured opportunities'
                    : 'No featured opportunities published yet'
                }
                emptyDescription={
                  apiOffline
                    ? 'Once backend/.env is configured with MongoDB Atlas and the backend is running on port 5000, featured listings appear here automatically.'
                    : 'Organizers can publish opportunities and admins can highlight featured listings from the dashboard.'
                }
              />
            </div>
          </div>
        </section>

        {/* LATEST OPPORTUNITIES */}
        {latest.length > 0 && (
          <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <span className="inline-block rounded-full border border-[#3B82F6]/40 bg-[#3B82F6]/15 px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-[#60A5FA]">
                  Just Added
                </span>
                <h2 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-[#F8FAFC]">
                  Latest Opportunities
                </h2>
              </div>
              <Link
                to="/explore?sort=newest"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#22D3EE] hover:text-white"
              >
                Explore newest <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
            <div className="mt-10">
              <OpportunityGrid
                opportunities={latest}
                loading={loading}
                onToggleSave={handleToggleSave}
                savingId={savingId}
              />
            </div>
          </section>
        )}

        {/* HOW IT WORKS WITH PARALLAX */}
        <section className="relative overflow-hidden border-y border-white/10 bg-[#070812] py-20">
          <AmbientBackdrop className="opacity-55" />
          <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-2xl text-center">
              <span className="inline-block rounded-full border border-[#8B5CF6]/40 bg-[#8B5CF6]/15 px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-[#C4B5FD]">
                Simple Workflow
              </span>
              <h2 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-[#F8FAFC]">
                How OpportunityHub Works
              </h2>
              <p className="mt-2 text-sm text-[#94A3B8]">
                From profile setup to acceptance notifications in three sleek steps.
              </p>
            </div>

            <ParallaxSection offset={18} className="mt-12">
              <div className="grid gap-8 md:grid-cols-3">
                {HOW_IT_WORKS.map((item, idx) => {
                  const Icon = item.icon;
                  return (
                    <motion.div
                      key={item.step}
                      initial={{ opacity: 0, y: 18 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, amount: 0.2 }}
                      transition={{ duration: 0.35, delay: idx * 0.1 }}
                    >
                      <TiltCard3D intensity={8} depth={16}>
                        <div className="gradient-border-card group relative flex h-full flex-col rounded-3xl p-7 shadow-card">
                          <div className="flex items-center justify-between">
                            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[#8B5CF6] to-[#3B82F6] text-white shadow-glow transition-transform duration-300 group-hover:scale-110">
                              <Icon className="h-5 w-5" />
                            </div>
                            <span className="font-display text-4xl font-extrabold text-white/10 transition-colors group-hover:text-[#22D3EE]/35">
                              {item.step}
                            </span>
                          </div>
                          <h3 className="mt-6 text-lg font-bold text-[#F8FAFC]">{item.title}</h3>
                          <p className="mt-2 flex-1 text-sm leading-relaxed text-[#94A3B8]">
                            {item.description}
                          </p>
                          <Link
                            to={
                              item.step === '01'
                                ? user?.role === 'organizer'
                                  ? '/organizer/profile'
                                  : user?.role === 'admin'
                                  ? '/admin/dashboard'
                                  : '/student/profile'
                                : item.step === '03'
                                ? user
                                  ? getDashboardPathByRole(user.role)
                                  : '/login'
                                : item.to
                            }
                            className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-[#22D3EE] hover:text-white"
                          >
                            {item.cta}
                            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1.5" />
                          </Link>
                        </div>
                      </TiltCard3D>
                    </motion.div>
                  );
                })}
              </div>
            </ParallaxSection>
          </div>
        </section>

        {/* WHY OPPORTUNITYHUB */}
        <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <span className="inline-block rounded-full border border-[#3B82F6]/40 bg-[#3B82F6]/15 px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-[#60A5FA]">
              Platform Capabilities
            </span>
            <h2 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-[#F8FAFC]">
              Why OpportunityHub?
            </h2>
          </div>

          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {BENEFITS.map((b, idx) => {
              const Icon = b.icon;
              return (
                <motion.div
                  key={b.title}
                  initial={{ opacity: 0, y: 14 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.3, delay: idx * 0.05 }}
                >
                  <TiltCard3D intensity={7} depth={12}>
                    <div className="gradient-border-card group h-full rounded-2xl p-6 shadow-card">
                      <div className={`flex h-11 w-11 items-center justify-center rounded-xl border ${b.cls} transition-transform duration-200 group-hover:scale-110`}>
                        <Icon className="h-5 w-5" />
                      </div>
                      <h3 className="mt-4 text-base font-bold text-[#F8FAFC]">{b.title}</h3>
                      <p className="mt-1.5 text-sm leading-relaxed text-[#94A3B8]">{b.description}</p>
                    </div>
                  </TiltCard3D>
                </motion.div>
              );
            })}
          </div>
        </section>

        {/* SAMPLE TESTIMONIALS */}
        <section className="border-t border-white/10 bg-[#0B1020]/50 py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-2xl text-center">
              <span className="inline-block rounded-full border border-[#22D3EE]/35 bg-[#22D3EE]/10 px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-[#22D3EE]">
                Sample Feedback
              </span>
              <h2 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-[#F8FAFC]">
                Built for Real Campus Workflows
              </h2>
              <p className="mt-2 text-xs text-[#94A3B8]">
                Representative sample quotes illustrating the student and organizer experience.
              </p>
            </div>

            <div className="mt-12 grid gap-6 md:grid-cols-3">
              {SAMPLE_TESTIMONIALS.map((t, i) => (
                <TiltCard3D key={i} intensity={6} depth={10}>
                  <div className="gradient-border-card flex h-full flex-col rounded-2xl p-6 shadow-card">
                    <Quote className="h-6 w-6 text-[#22D3EE]/60" />
                    <p className="mt-4 flex-1 text-sm leading-relaxed text-[#CBD5E1]">“{t.quote}”</p>
                    <div className="mt-5 border-t border-white/10 pt-4">
                      <p className="text-sm font-bold text-[#F8FAFC]">{t.name}</p>
                      <p className="text-xs text-[#94A3B8]">{t.role}</p>
                    </div>
                  </div>
                </TiltCard3D>
              ))}
            </div>
          </div>
        </section>

        {/* FUTURISTIC CTA BANNER */}
        <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <div className="relative overflow-hidden rounded-[32px] border border-[#8B5CF6]/40 bg-gradient-to-br from-[#0B1020] via-[#1E1B4B] to-[#0E3A5F] px-6 py-14 text-center text-white depth-shadow sm:px-12 lg:py-20">
            <AmbientBackdrop />
            <div className="relative mx-auto max-w-2xl">
              <span className="inline-block rounded-full border border-[#22D3EE]/40 bg-[#22D3EE]/15 px-3.5 py-1 text-xs font-semibold text-[#67E8F9] backdrop-blur-sm">
                Start Your Next Chapter
              </span>
              <h2 className="mt-5 font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                Ready to Take the Next Step in Your Career?
              </h2>
              <p className="mt-4 text-sm text-[#CBD5E1] sm:text-base">
                Join as a student to discover verified opportunities, or register as an organizer to
                reach ambitious campus talent.
              </p>
              <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                <Link
                  to={user ? getDashboardPathByRole(user.role) : '/login'}
                  className="btn-primary px-6 py-3"
                >
                  Open My Dashboard
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to={user?.role === 'organizer' ? '/organizer/opportunities/create' : '/explore'}
                  className="btn-secondary px-6 py-3"
                >
                  {user?.role === 'organizer' ? 'Create Opportunity' : 'Explore Listings'}
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default Home;
