import { Link } from 'react-router-dom';
import { ShieldCheck, Users, Target, ArrowRight, Compass } from 'lucide-react';
import Navbar from '../../components/layout/Navbar';
import Footer from '../../components/layout/Footer';
import AmbientBackdrop from '../../components/three/AmbientBackdrop';
import TiltCard3D from '../../components/three/TiltCard3D';

const About = () => {
  return (
    <div className="flex min-h-screen flex-col bg-[#070812]">
      <Navbar />

      <main className="relative flex-1 overflow-hidden">
        <AmbientBackdrop variant="light" className="opacity-65" />

        <div className="relative z-10 mx-auto w-full max-w-5xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[rgba(34,211,238,0.28)] bg-[rgba(59,130,246,0.16)] px-3.5 py-1 text-xs font-semibold text-[#C4B5FD]">
              <Compass className="h-3.5 w-3.5 text-[#8B5CF6]" /> About OpportunityHub
            </span>
            <h1 className="mt-5 font-display text-4xl font-extrabold tracking-tight text-[#F8FAFC]">
              Bridging Ambition and Opportunity
            </h1>
            <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-[#94A3B8]">
              OpportunityHub replaces scattered links, missed deadlines, and opaque email threads
              with a single, trustworthy 3D workspace for students, organizers, and campus
              administrators.
            </p>
          </div>

          <div className="mt-14 grid gap-6 md:grid-cols-3">
            {[
              {
                title: 'Our Mission',
                text: 'Help every student discover internships, hackathons, workshops, competitions, webinars, startups, and scholarships early and transparently.',
                icon: Target,
                bg: 'bg-[rgba(139,92,246,0.16)]',
                fg: 'text-[#8B5CF6]',
              },
              {
                title: 'Built for Trust',
                text: 'Role-based permissions, admin organizer verification, and secure document handling protect student profiles and resumes.',
                icon: ShieldCheck,
                bg: 'bg-[rgba(59,130,246,0.16)]',
                fg: 'text-[#22D3EE]',
              },
              {
                title: 'Three Unified Roles',
                text: 'Dedicated dashboards empower students to apply, organizers to hire and host, and admins to keep the ecosystem healthy.',
                icon: Users,
                bg: 'bg-[rgba(148,163,184,0.12)]',
                fg: 'text-[#E2E8F0]',
              },
            ].map((card) => {
              const Icon = card.icon;
              return (
                <TiltCard3D key={card.title} intensity={8} depth={14}>
                  <div className="gradient-border-card h-full rounded-2xl p-6 shadow-soft">
                    <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${card.bg} ${card.fg}`}>
                      <Icon className="h-5 w-5" />
                    </div>
                    <h2 className="mt-4 text-lg font-bold text-[#F8FAFC]">{card.title}</h2>
                    <p className="mt-2 text-sm leading-relaxed text-[#94A3B8]">{card.text}</p>
                  </div>
                </TiltCard3D>
              );
            })}
          </div>

          <div className="gradient-border-card mt-14 rounded-3xl p-8 depth-shadow sm:p-10">
            <h2 className="font-display text-2xl font-bold text-[#F8FAFC]">Technology Architecture</h2>
            <p className="mt-3 text-sm leading-relaxed text-[#94A3B8]">
              OpportunityHub combines a React + Vite + Tailwind CSS + Three.js + Framer Motion
              interactive frontend with an Express.js MVC REST API backed exclusively by MongoDB
              Atlas and Mongoose. Admin reports stream directly via Node.js Readable, Transform,
              Duplex, and Writable CSV pipelines.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link to="/explore" className="btn-primary">
                Explore Opportunities <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/home" className="btn-secondary">
                Back to 3D Home
              </Link>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default About;
