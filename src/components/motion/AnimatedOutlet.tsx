import React from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';

/*
 * Drop-in for <Outlet/>: each route fades + rises in when the path changes.
 * Entrance only (no exit) so navigation never waits on an animation. Framer leaves
 * `transform: none` once settled, so fixed/sticky children inside pages behave normally.
 * Reduced-motion users get a plain fade (MotionConfig reducedMotion="user" in App).
 */
export const AnimatedOutlet: React.FC<{ className?: string }> = ({ className }) => {
  const { pathname } = useLocation();
  return (
    <motion.div
      key={pathname}
      className={className}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
    >
      <Outlet />
    </motion.div>
  );
};
