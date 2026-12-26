import { motion } from 'framer-motion';
import TiltCard3D from '../three/TiltCard3D';
import AnimatedCounter from '../three/AnimatedCounter';

const COLOR_MAP = {
  brand: { bg: 'bg-[#8B5CF6]/15', text: 'text-[#A78BFA]', ring: 'border-[#8B5CF6]/40', glow: 'shadow-glow' },
  violet: { bg: 'bg-[#8B5CF6]/20', text: 'text-[#C4B5FD]', ring: 'border-[#8B5CF6]/45', glow: 'shadow-glow' },
  emerald: { bg: 'bg-emerald-500/15', text: 'text-emerald-300', ring: 'border-emerald-400/35', glow: '' },
  amber: { bg: 'bg-amber-500/15', text: 'text-amber-300', ring: 'border-amber-400/35', glow: '' },
  sky: { bg: 'bg-[#22D3EE]/15', text: 'text-[#22D3EE]', ring: 'border-[#22D3EE]/40', glow: 'shadow-glow-cyan' },
  red: { bg: 'bg-red-500/15', text: 'text-red-300', ring: 'border-red-400/35', glow: '' },
  navy: { bg: 'bg-[#3B82F6]/15', text: 'text-[#60A5FA]', ring: 'border-[#3B82F6]/40', glow: 'shadow-glow-blue' },
};

const StatCard = ({ title, value, subtitle, icon: Icon, color = 'brand', index = 0 }) => {
  const palette = COLOR_MAP[color] || COLOR_MAP.brand;

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.32, delay: index * 0.05 }}
    >
      <TiltCard3D intensity={7} depth={12}>
        <div className="gradient-border-card group h-full rounded-2xl p-5 shadow-card">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#94A3B8]">
                {title}
              </p>
              <p className="mt-2 font-display text-3xl font-extrabold tracking-tight text-[#F8FAFC]">
                <AnimatedCounter value={value} />
              </p>
              {subtitle && <p className="mt-1 text-xs text-[#94A3B8]">{subtitle}</p>}
            </div>
            {Icon && (
              <div
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${palette.bg} ${palette.text} ${palette.ring} transition-all duration-200 group-hover:scale-110 group-hover:${palette.glow}`}
              >
                <Icon className="h-5 w-5" />
              </div>
            )}
          </div>
        </div>
      </TiltCard3D>
    </motion.div>
  );
};

export default StatCard;
