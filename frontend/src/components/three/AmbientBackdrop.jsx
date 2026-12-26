/**
 * Dark futuristic ambient backdrop:
 * - Subtle neon grid pattern
 * - Blurred Electric Purple (#8B5CF6), Neon Blue (#3B82F6), and Cyan (#22D3EE) orbs
 * - Soft radial vignette preserving text readability
 */
const AmbientBackdrop = ({ className = '' }) => {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}
    >
      {/* Subtle futuristic grid */}
      <div
        className="absolute inset-0 opacity-[0.14]"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(148, 163, 184, 0.22) 1px, transparent 1px), linear-gradient(to bottom, rgba(148, 163, 184, 0.22) 1px, transparent 1px)',
          backgroundSize: '56px 56px',
          maskImage: 'radial-gradient(ellipse 80% 70% at 50% 35%, #000 30%, transparent 100%)',
        }}
      />

      {/* Glowing aurora orbs */}
      <div className="ambient-orb-1 absolute -left-28 -top-32 h-[480px] w-[480px] rounded-full bg-[#8B5CF6]/20 blur-[110px]" />
      <div className="ambient-orb-2 absolute -right-24 top-16 h-[420px] w-[420px] rounded-full bg-[#3B82F6]/18 blur-[110px]" />
      <div className="ambient-orb-3 absolute -bottom-28 left-1/3 h-[380px] w-[520px] rounded-full bg-[#22D3EE]/12 blur-[120px]" />
    </div>
  );
};

export default AmbientBackdrop;
