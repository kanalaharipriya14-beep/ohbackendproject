/**
 * Development/Demo Data Seed Script
 * Creates clearly labeled DEMO accounts and DEMO opportunities so the platform
 * can be explored immediately in local development.
 * Safe to run multiple times without creating duplicates.
 */
const dotenv = require('dotenv');
const path = require('path');
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');
const Category = require('../models/Category');
const Opportunity = require('../models/Opportunity');
const { seedCategories } = require('./seedCategories');

dotenv.config({ path: path.resolve(__dirname, '..', '.env') });

const futureDate = (daysAhead) => {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  return d;
};

const seedDemo = async () => {
  await connectDB();
  await seedCategories();

  const categories = await Category.find({});
  const catMap = Object.fromEntries(categories.map((c) => [c.slug, c._id]));

  const demoStudentEmail = 'demo.student@opportunityhub.local';
  const demoOrganizerEmail = 'demo.organizer@opportunityhub.local';
  const pendingOrganizerEmail = 'demo.pending@opportunityhub.local';
  const demoPass = process.env.DEMO_SEED_PASSWORD || 'DemoPass@2026!';

  let student = await User.findOne({ email: demoStudentEmail });
  if (!student) {
    student = await User.create({
      name: 'Aarav Mehta (Demo Student)',
      email: demoStudentEmail,
      password: demoPass,
      role: 'student',
      phone: '+91 9876543210',
      bio: 'Final-year Computer Science student passionate about full-stack engineering, AI tools, and open-source hackathons. (Demo account)',
      college: 'National Institute of Technology (Demo)',
      degree: 'B.Tech',
      branch: 'Computer Science & Engineering',
      academicYear: '4th Year',
      skills: ['JavaScript', 'React', 'Node.js', 'MongoDB', 'Python', 'Tailwind CSS'],
      careerInterests: ['Internships', 'Hackathons', 'Startup Opportunities'],
      isVerified: true,
      verificationStatus: 'verified',
      isActive: true,
      isDemo: true,
    });
    console.log(`Created demo student: ${demoStudentEmail}`);
  }

  let organizer = await User.findOne({ email: demoOrganizerEmail });
  if (!organizer) {
    organizer = await User.create({
      name: 'Priya Sharma (Demo Organizer)',
      email: demoOrganizerEmail,
      password: demoPass,
      role: 'organizer',
      phone: '+91 9811122233',
      organizationName: 'NovaTech Labs (Demo)',
      organizationType: 'Technology Company',
      organizationWebsite: 'https://novatech.example.com',
      organizationDescription:
        'Demo organization publishing sample internships, hackathons, and workshops for OpportunityHub local testing.',
      isVerified: true,
      verificationStatus: 'verified',
      isActive: true,
      isDemo: true,
    });
    console.log(`Created verified demo organizer: ${demoOrganizerEmail}`);
  }

  let pendingOrg = await User.findOne({ email: pendingOrganizerEmail });
  if (!pendingOrg) {
    pendingOrg = await User.create({
      name: 'Rohan Verma (Demo Pending Organizer)',
      email: pendingOrganizerEmail,
      password: demoPass,
      role: 'organizer',
      phone: '+91 9822233344',
      organizationName: 'SparkVentures Studio (Demo)',
      organizationType: 'Startup Incubator',
      organizationWebsite: 'https://sparkventures.example.com',
      organizationDescription: 'Sample unverified organizer account awaiting admin approval.',
      isVerified: false,
      verificationStatus: 'pending',
      isActive: true,
      isDemo: true,
    });
    console.log(`Created pending demo organizer: ${pendingOrganizerEmail}`);
  }

  const demoOpportunities = [
    {
      title: '[DEMO] Full-Stack Engineering Intern',
      category: catMap['internships'],
      organization: 'NovaTech Labs (Demo)',
      description:
        'Sample demo internship listing: Work alongside product engineers on React, Node.js, and MongoDB Atlas APIs. You will ship customer-facing features, write clean REST endpoints, and participate in weekly code reviews.',
      requiredSkills: ['React', 'Node.js', 'MongoDB', 'JavaScript', 'Git'],
      eligibility: 'Undergraduate or postgraduate students in CS, IT, or related fields graduating in 2026–2028.',
      location: 'Bengaluru / Remote',
      mode: 'Hybrid',
      paymentType: 'Paid',
      stipend: '₹25,000 / month',
      prize: '',
      duration: '3 Months',
      openings: 4,
      deadline: futureDate(35),
      instructions: 'Attach your latest resume and share links to 1–2 projects in your cover letter.',
      status: 'Published',
      isFeatured: true,
      isDemo: true,
    },
    {
      title: '[DEMO] BuildFest Global AI Hackathon 2027',
      category: catMap['hackathons'],
      organization: 'NovaTech Labs (Demo)',
      description:
        'Sample demo hackathon listing: A 36-hour online hackathon challenging student teams of 2–4 to design practical AI workflows for education, sustainability, and developer productivity.',
      requiredSkills: ['Python', 'JavaScript', 'APIs', 'UI/UX', 'Problem Solving'],
      eligibility: 'Open to all college and university students worldwide.',
      location: 'Online',
      mode: 'Remote',
      paymentType: 'Paid',
      stipend: '',
      prize: '$10,000 Prize Pool',
      duration: '36 Hours',
      openings: 50,
      deadline: futureDate(28),
      instructions: 'Submit a brief concept pitch in your cover letter along with your GitHub profile.',
      status: 'Published',
      isFeatured: true,
      isDemo: true,
    },
    {
      title: '[DEMO] Cloud Native & Docker Hands-On Workshop',
      category: catMap['workshops'],
      organization: 'NovaTech Labs (Demo)',
      description:
        'Sample demo workshop listing: Learn containerization, CI/CD basics, and scalable API deployment in a guided 2-day live workshop with downloadable lab guides and mentor Q&A.',
      requiredSkills: ['Linux', 'Git', 'Docker', 'Backend Basics'],
      eligibility: 'Beginners and intermediate students interested in DevOps and backend engineering.',
      location: 'Pune, India',
      mode: 'Onsite',
      paymentType: 'Unpaid',
      stipend: '',
      prize: 'Verified Certificate',
      duration: '2 Days',
      openings: 120,
      deadline: futureDate(21),
      instructions: 'Bring a laptop with Docker Desktop installed.',
      status: 'Published',
      isFeatured: true,
      isDemo: true,
    },
    {
      title: '[DEMO] National Product Case Competition',
      category: catMap['competitions'],
      organization: 'NovaTech Labs (Demo)',
      description:
        'Sample demo competition listing: Tackle a real-world SaaS growth problem, craft a crisp product strategy deck, and pitch to a panel of founders and product leaders.',
      requiredSkills: ['Product Thinking', 'Analytics', 'Storytelling', 'Figma'],
      eligibility: 'Open to undergraduate and MBA students across all disciplines.',
      location: 'Mumbai / Online',
      mode: 'Hybrid',
      paymentType: 'Paid',
      stipend: '',
      prize: '₹1,50,000 Total Prizes',
      duration: '3 Weeks',
      openings: 30,
      deadline: futureDate(42),
      instructions: 'Mention your domain interest and previous case competition experience.',
      status: 'Published',
      isFeatured: false,
      isDemo: true,
    },
    {
      title: '[DEMO] Future of Web Engineering Webinar',
      category: catMap['seminars-and-webinars'],
      organization: 'NovaTech Labs (Demo)',
      description:
        'Sample demo webinar listing: An interactive session exploring React performance patterns, edge rendering, and building resilient distributed APIs.',
      requiredSkills: ['Web Development', 'React', 'System Design'],
      eligibility: 'Open to all students and early-career developers.',
      location: 'Online',
      mode: 'Remote',
      paymentType: 'Unpaid',
      stipend: '',
      prize: '',
      duration: '90 Minutes',
      openings: 500,
      deadline: futureDate(14),
      instructions: 'No resume required; add questions you would like answered during the live Q&A.',
      status: 'Published',
      isFeatured: false,
      isDemo: true,
    },
    {
      title: '[DEMO] Founding Frontend Fellow — Early Stage Startup',
      category: catMap['startup-opportunities'],
      organization: 'NovaTech Labs (Demo)',
      description:
        'Sample demo startup opportunity listing: Collaborate directly with founders to shape the design system, interactive dashboards, and growth experiments of a student-focused SaaS platform.',
      requiredSkills: ['React', 'Tailwind CSS', 'TypeScript', 'Framer Motion'],
      eligibility: 'Students with strong frontend portfolios or open-source contributions.',
      location: 'Hyderabad / Remote',
      mode: 'Remote',
      paymentType: 'Paid',
      stipend: '₹30,000 / month + equity options',
      prize: '',
      duration: '6 Months',
      openings: 2,
      deadline: futureDate(45),
      instructions: 'Include links to live deployed projects you built from scratch.',
      status: 'Published',
      isFeatured: true,
      isDemo: true,
    },
    {
      title: '[DEMO] Women in STEM Merit Scholarship 2027',
      category: catMap['scholarships'],
      organization: 'NovaTech Labs (Demo)',
      description:
        'Sample demo scholarship listing: Annual merit scholarship supporting promising students pursuing degrees in Computer Science, Data Science, Electronics, or Applied Mathematics.',
      requiredSkills: ['Academic Excellence', 'Leadership', 'Community Impact'],
      eligibility: 'Currently enrolled STEM students in 2nd year or above with strong academic standing.',
      location: 'Pan-India',
      mode: 'Remote',
      paymentType: 'Paid',
      stipend: '₹1,00,000 Grant',
      prize: '',
      duration: '1 Academic Year',
      openings: 10,
      deadline: futureDate(60),
      instructions: 'Write a 250-word personal statement describing your goals and projects.',
      status: 'Published',
      isFeatured: true,
      isDemo: true,
    },
  ];

  let oppCreated = 0;
  for (const opp of demoOpportunities) {
    if (!opp.category) continue;
    const exists = await Opportunity.findOne({ title: opp.title, createdBy: organizer._id });
    if (!exists) {
      await Opportunity.create({ ...opp, createdBy: organizer._id });
      oppCreated += 1;
    }
  }

  console.log(`Demo seed completed safely: ${oppCreated} new demo opportunities added.`);
  console.log('NOTE: All demo accounts and listings are clearly marked [DEMO] for development only.');
};

if (require.main === module) {
  seedDemo()
    .then(() => mongoose.connection.close())
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Demo seed failed:', err.message);
      mongoose.connection.close().finally(() => process.exit(1));
    });
}

module.exports = { seedDemo };
