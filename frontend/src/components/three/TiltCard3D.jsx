import { useRef, useState } from 'react';
import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion';

/**
 * Interactive dark futuristic 3D tilt card with cursor-tracking Electric Purple / Cyan glow sheen.
 */
const TiltCard3D = ({
  children,
  className = '',
  intensity = 8,
  glare = true,
  depth = 14,
}) => {
  const ref = useRef(null);
  const [hovered, setHovered] = useState(false);

  const mouseX = useMotionValue(0.5);
  const mouseY = useMotionValue(0.5);

  const smoothX = useSpring(mouseX, { stiffness: 260, damping: 24, mass: 0.4 });
  const smoothY = useSpring(mouseY, { stiffness: 260, damping: 24, mass: 0.4 });

  const rotateY = useTransform(smoothX, [0, 1], [-intensity, intensity]);
  const rotateX = useTransform(smoothY, [0, 1], [intensity, -intensity]);
  const glareX = useTransform(smoothX, [0, 1], ['0%', '100%']);
  const glareY = useTransform(smoothY, [0, 1], ['0%', '100%']);

  const handleMove = (e) => {
    if (!ref.current) return;
    if (window.matchMedia('(pointer: coarse)').matches) return;
    const rect = ref.current.getBoundingClientRect();
    mouseX.set(Math.min(Math.max((e.clientX - rect.left) / rect.width, 0), 1));
    mouseY.set(Math.min(Math.max((e.clientY - rect.top) / rect.height, 0), 1));
  };

  const glareBg = useTransform(
    [glareX, glareY],
    ([x, y]) =>
      `radial-gradient(300px circle at ${x} ${y}, rgba(34, 211, 238, 0.16), rgba(139, 92, 246, 0.12) 40%, transparent 72%)`
  );

  return (
    <div style={{ perspective: '1100px' }} className="h-full">
      <motion.div
        ref={ref}
        onMouseMove={handleMove}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => {
          setHovered(false);
          mouseX.set(0.5);
          mouseY.set(0.5);
        }}
        style={{
          rotateX,
          rotateY,
          transformStyle: 'preserve-3d',
        }}
        className={`relative h-full will-change-transform ${className}`}
      >
        {glare && (
          <motion.div
            aria-hidden="true"
            style={{ background: glareBg, opacity: hovered ? 1 : 0 }}
            className="pointer-events-none absolute inset-0 z-10 rounded-[inherit] transition-opacity duration-300"
          />
        )}
        <div
          style={{
            transform: hovered ? `translateZ(${depth}px)` : 'translateZ(0px)',
            transformStyle: 'preserve-3d',
          }}
          className="relative z-20 h-full transition-transform duration-300 ease-out"
        >
          {children}
        </div>
      </motion.div>
    </div>
  );
};

export default TiltCard3D;
