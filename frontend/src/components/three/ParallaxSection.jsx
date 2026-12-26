import { useRef } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';

/**
 * Subtle scroll-linked parallax wrapper adding natural Z-depth between page bands.
 */
const ParallaxSection = ({ children, offset = 28, className = '' }) => {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'end start'],
  });
  const y = useTransform(scrollYProgress, [0, 1], [offset, -offset]);

  return (
    <div ref={ref} className={className}>
      <motion.div style={{ y }} className="will-change-transform">
        {children}
      </motion.div>
    </div>
  );
};

export default ParallaxSection;
