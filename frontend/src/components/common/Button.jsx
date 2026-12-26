import { motion } from 'framer-motion';
import { Loader2 } from 'lucide-react';

const VARIANTS = {
  primary:
    'bg-gradient-to-r from-[#8B5CF6] via-[#6366F1] to-[#3B82F6] text-white shadow-lg hover:shadow-glow border border-transparent',
  secondary:
    'bg-white/5 text-[#F8FAFC] border border-white/15 hover:border-[#22D3EE]/50 hover:bg-[#8B5CF6]/15 hover:shadow-glow-cyan backdrop-blur-md',
  ghost: 'bg-transparent text-[#94A3B8] hover:bg-white/10 hover:text-white border border-transparent',
  danger: 'bg-red-500/85 text-white hover:bg-red-500 border border-red-400/40 shadow-sm',
  success: 'bg-emerald-500/85 text-white hover:bg-emerald-500 border border-emerald-400/40 shadow-sm',
  dark: 'bg-[#0B1020] text-[#F8FAFC] border border-[#8B5CF6]/40 hover:border-[#22D3EE]/60 shadow-glow',
};

const SIZES = {
  sm: 'px-3 py-1.5 text-xs rounded-lg',
  md: 'px-4 py-2.5 text-sm rounded-xl',
  lg: 'px-6 py-3 text-base rounded-xl',
};

const Button = ({
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  icon: Icon,
  iconRight: IconRight,
  className = '',
  type = 'button',
  onClick,
  ...rest
}) => {
  return (
    <motion.button
      whileHover={disabled || loading ? undefined : { y: -1 }}
      whileTap={disabled || loading ? undefined : { scale: 0.98 }}
      transition={{ duration: 0.15 }}
      type={type}
      disabled={disabled || loading}
      onClick={onClick}
      className={`inline-flex items-center justify-center gap-2 font-semibold transition-all duration-150 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#22D3EE] disabled:cursor-not-allowed disabled:opacity-50 ${VARIANTS[variant] || VARIANTS.primary} ${SIZES[size] || SIZES.md} ${className}`}
      {...rest}
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : Icon ? <Icon className="h-4 w-4 shrink-0" /> : null}
      {children}
      {!loading && IconRight ? <IconRight className="h-4 w-4 shrink-0" /> : null}
    </motion.button>
  );
};

export default Button;
