import { motion } from 'framer-motion';

const LoadingSpinner = ({ fullScreen = false, label = 'Loading...', size = 'md' }) => {
  const sizes = {
    sm: 'h-8 w-8',
    md: 'h-14 w-14',
    lg: 'h-20 w-20',
  };

  const content = (
    <div className="flex flex-col items-center justify-center gap-4 py-10">
      <div className={`relative flex items-center justify-center ${sizes[size] || sizes.md}`}>
        <div className="absolute inset-0 rounded-full bg-[#8B5CF6]/30 blur-xl" />
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1.7, repeat: Infinity, ease: 'linear' }}
          className="absolute inset-0 rounded-full border-2 border-white/10 border-t-[#22D3EE]"
        />
        <motion.div
          animate={{ rotate: -360 }}
          transition={{ duration: 2.4, repeat: Infinity, ease: 'linear' }}
          className="absolute inset-2 rounded-full border-2 border-white/10 border-b-[#8B5CF6]"
        />
        <motion.div
          animate={{ scale: [0.85, 1.15, 0.85] }}
          transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
          className="h-2.5 w-2.5 rounded-full bg-gradient-to-br from-[#8B5CF6] to-[#22D3EE] shadow-glow-cyan"
        />
      </div>
      {label && <p className="text-sm font-medium text-[#94A3B8]">{label}</p>}
    </div>
  );

  if (fullScreen) {
    return (
      <div className="flex min-h-screen w-full items-center justify-center bg-[#070812]">
        {content}
      </div>
    );
  }

  return content;
};

export default LoadingSpinner;
