import { Link } from 'react-router-dom';
import { Compass, ArrowUpRight, Mail, Info, Search } from 'lucide-react';
import useAuth from '../../hooks/useAuth';
import { getDashboardPathByRole } from '../../utils/formatters';

const Footer = () => {
  const { user } = useAuth();
  const dashboardPath = user ? getDashboardPathByRole(user.role) : '/login';

  return (
    <footer className="relative border-t border-white/10 bg-[#070812] text-[#94A3B8]">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#8B5CF6]/55 to-transparent" />
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          <div className="lg:col-span-1">
            <Link to="/" className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#8B5CF6] via-[#3B82F6] to-[#22D3EE] text-white shadow-glow">
                <Compass className="h-5 w-5" />
              </div>
              <span className="font-display text-lg font-extrabold text-[#F8FAFC]">
                Opportunity<span className="gradient-text">Hub</span>
              </span>
            </Link>
            <p className="mt-4 text-sm leading-relaxed text-[#94A3B8]">
              Discover Opportunities. Build Your Future. A futuristic platform connecting students
              with internships, hackathons, workshops, competitions, startups, and scholarships.
            </p>
            <div className="mt-5 flex items-center gap-2.5">
              {[
                { to: '/explore', icon: Search, label: 'Explore opportunities' },
                { to: '/about', icon: Info, label: 'About OpportunityHub' },
                { to: '/contact', icon: Mail, label: 'Contact OpportunityHub' },
              ].map(({ to, icon: Icon, label }) => (
                <Link
                  key={to}
                  to={to}
                  aria-label={label}
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-[#CBD5E1] transition-all hover:border-[#22D3EE]/50 hover:bg-[#8B5CF6]/20 hover:text-[#22D3EE]"
                >
                  <Icon className="h-4 w-4" />
                </Link>
              ))}
            </div>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-widest text-[#22D3EE]">Explore</h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li><Link to="/explore?category=internships" className="transition-colors hover:text-[#F8FAFC]">Internships</Link></li>
              <li><Link to="/explore?category=hackathons" className="transition-colors hover:text-[#F8FAFC]">Hackathons</Link></li>
              <li><Link to="/explore?category=workshops" className="transition-colors hover:text-[#F8FAFC]">Workshops</Link></li>
              <li><Link to="/explore?category=competitions" className="transition-colors hover:text-[#F8FAFC]">Competitions</Link></li>
              <li><Link to="/explore?category=scholarships" className="transition-colors hover:text-[#F8FAFC]">Scholarships</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-widest text-[#A78BFA]">Platform</h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li><Link to="/home" className="transition-colors hover:text-[#F8FAFC]">Home Showcase</Link></li>
              <li><Link to={dashboardPath} className="transition-colors hover:text-[#F8FAFC]">My Dashboard</Link></li>
              <li><Link to="/about" className="transition-colors hover:text-[#F8FAFC]">About OpportunityHub</Link></li>
              <li><Link to="/contact" className="transition-colors hover:text-[#F8FAFC]">Contact Us</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-widest text-[#3B82F6]">More Pathways</h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li><Link to="/explore?category=seminars-and-webinars" className="transition-colors hover:text-[#F8FAFC]">Seminars & Webinars</Link></li>
              <li><Link to="/explore?category=startup-opportunities" className="transition-colors hover:text-[#F8FAFC]">Startup Opportunities</Link></li>
              <li>
                <Link
                  to="/explore"
                  className="inline-flex items-center gap-1 font-semibold text-[#22D3EE] transition-colors hover:text-white"
                >
                  Browse All Listings <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-8 text-xs text-[#64748B] sm:flex-row">
          <p>© {new Date().getFullYear()} OpportunityHub. Built for students, organizers, and campus communities.</p>
          <p>Powered by React · Three.js · Node.js · MongoDB Atlas</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
