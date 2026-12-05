import { ReactNode } from 'react';
import { motion } from 'motion/react';

export const EASE_PREMIUM: [number, number, number, number] = [0.22, 1, 0.36, 1];

interface PopupRevealProps {
  children: ReactNode;
  delay?: number;
  duration?: number;
  className?: string;
  yOffset?: number;
  immediate?: boolean;
}

/**
 * Smooth, restrained fade-in + blur-to-clear + soft scale-up reveal.
 * Automatically respects user reduced-motion preferences via root MotionConfig.
 */
export function PopupReveal({
  children,
  delay = 0,
  duration = 0.45,
  className = '',
  yOffset = 12,
  immediate = false,
}: PopupRevealProps) {
  const target = { opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' };
  return (
    <motion.div
      initial={{ opacity: 0, y: yOffset, scale: 0.98, filter: 'blur(4px)' }}
      {...(immediate
        ? { animate: target }
        : { whileInView: target, viewport: { once: true, amount: 'some' } })}
      transition={{ duration, delay, ease: EASE_PREMIUM }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export const MODAL_BACKDROP_MOTION = {
  initial: { opacity: 0 },
  animate: { opacity: 1 },
  exit: { opacity: 0 },
  transition: { duration: 0.22, ease: EASE_PREMIUM },
};

export const MODAL_PANEL_MOTION = {
  initial: { opacity: 0, scale: 0.955, y: 12, filter: 'blur(5px)' },
  animate: { opacity: 1, scale: 1, y: 0, filter: 'blur(0px)' },
  exit: { opacity: 0, scale: 0.965, y: 8, filter: 'blur(4px)' },
  transition: { duration: 0.28, ease: EASE_PREMIUM },
};
