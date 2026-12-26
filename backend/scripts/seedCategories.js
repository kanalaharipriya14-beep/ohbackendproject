const dotenv = require('dotenv');
const path = require('path');
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const Category = require('../models/Category');

dotenv.config({ path: path.resolve(__dirname, '..', '.env') });

const DEFAULT_CATEGORIES = [
  {
    name: 'Internships',
    slug: 'internships',
    description: 'Gain real-world industry experience with curated technical, design, and business internships.',
    icon: 'Briefcase',
    color: '#6F4E37',
    isActive: true,
  },
  {
    name: 'Hackathons',
    slug: 'hackathons',
    description: 'Build bold prototypes, collaborate with peers, and win prizes in campus and global hackathons.',
    icon: 'Code2',
    color: '#5F4E7E',
    isActive: true,
  },
  {
    name: 'Workshops',
    slug: 'workshops',
    description: 'Hands-on training sessions led by mentors and practitioners to level up practical skills.',
    icon: 'Wrench',
    color: '#7A5B47',
    isActive: true,
  },
  {
    name: 'Competitions',
    slug: 'competitions',
    description: 'Test your problem-solving edge in coding contests, case challenges, and design battles.',
    icon: 'Trophy',
    color: '#9C6B3C',
    isActive: true,
  },
  {
    name: 'Seminars & Webinars',
    slug: 'seminars-and-webinars',
    description: 'Interactive talks, fireside chats, and expert panels on emerging tech and career trends.',
    icon: 'Presentation',
    color: '#6E5D87',
    isActive: true,
  },
  {
    name: 'Startup Opportunities',
    slug: 'startup-opportunities',
    description: 'Join fast-moving startups, fellowships, incubators, and founding-team student roles.',
    icon: 'Rocket',
    color: '#5C402C',
    isActive: true,
  },
  {
    name: 'Scholarships',
    slug: 'scholarships',
    description: 'Merit-based awards, research grants, and diversity fellowships supporting your education.',
    icon: 'GraduationCap',
    color: '#4F5E58',
    isActive: true,
  },
];

const seedCategories = async () => {
  await connectDB();

  let created = 0;
  let updated = 0;

  for (const cat of DEFAULT_CATEGORIES) {
    const existing = await Category.findOne({ $or: [{ slug: cat.slug }, { name: cat.name }] });
    if (existing) {
      await Category.updateOne({ _id: existing._id }, { $set: cat });
      updated += 1;
    } else {
      await Category.create(cat);
      created += 1;
    }
  }

  console.log(`Categories seeded safely: ${created} created, ${updated} updated.`);
  return { created, updated };
};

if (require.main === module) {
  seedCategories()
    .then(() => mongoose.connection.close())
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Category seed failed:', err.message);
      mongoose.connection.close().finally(() => process.exit(1));
    });
}

module.exports = { DEFAULT_CATEGORIES, seedCategories };
