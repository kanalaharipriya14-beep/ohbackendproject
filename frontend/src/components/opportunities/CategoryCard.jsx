import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { getCategoryIcon } from '../../utils/iconMap';
import TiltCard3D from '../three/TiltCard3D';

const CategoryCard = ({ category, index = 0 }) => {
  const Icon = getCategoryIcon(category.icon);
  const accent = category.color || '#8B5CF6';

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.36, delay: index * 0.05 }}
    >
      <TiltCard3D intensity={9} depth={16}>
        <Link
          to={`/explore?category=${encodeURIComponent(category.slug || category._id)}`}
          className="gradient-border-card group relative flex h-full flex-col overflow-hidden rounded-2xl p-6 shadow-soft transition-shadow duration-300 hover:shadow-card"
        >
          <div
            className="absolute -right-8 -top-8 h-28 w-28 rounded-full opacity-15 blur-lg transition-transform duration-500 group-hover:scale-150"
            style={{ backgroundColor: accent }}
          />
          <div className="flex items-center justify-between">
            <div
              className="flex h-12 w-12 items-center justify-center rounded-xl shadow-sm transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-3"
              style={{ backgroundColor: `${accent}1A`, color: accent }}
            >
              <Icon className="h-6 w-6" />
            </div>
            <span className="rounded-full border border-[rgba(148,163,184,0.16)] bg-[#0B1020] px-2.5 py-1 text-xs font-semibold text-[#A78BFA]">
              {category.opportunityCount ?? 0} open
            </span>
          </div>

          <h3 className="mt-5 text-lg font-bold text-[#F8FAFC] transition-colors group-hover:text-[#8B5CF6]">
            {category.name}
          </h3>
          <p className="mt-2 flex-1 text-sm leading-relaxed text-[#94A3B8]">{category.description}</p>

          <div className="mt-5 flex items-center gap-1.5 text-sm font-semibold text-[#8B5CF6]">
            Explore
            <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1.5" />
          </div>
        </Link>
      </TiltCard3D>
    </motion.div>
  );
};

export default CategoryCard;
