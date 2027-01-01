import { useEffect } from 'react';
import { motion } from 'framer-motion';

/**
 * Splash screen playing the Duo Deals hand animation GIF,
 * then closing inward to the center to reveal the main page.
 */
const SplashScreen = ({ onFinish }) => {
  useEffect(() => {
    const timer = setTimeout(() => {
      onFinish?.();
    }, 3000);
    return () => clearTimeout(timer);
  }, [onFinish]);

  return (
    <motion.div
      initial={{ opacity: 1 }}
      exit={{
        opacity: 0,
        transition: { duration: 0.35, ease: [0.22, 1, 0.36, 1] },
      }}
      style={{
        position: 'fixed',
        inset: 0,
        maxWidth: '500px',
        margin: '0 auto',
        zIndex: 9999,
        background: '#ffffff',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
        padding: 0,
      }}
    >
      <img
        src="/Hand_logo_animation_request_8b15bfa3.gif"
        alt="Duo Deals"
        style={{
          width: '100%',
          maxWidth: 'none',
          height: 'auto',
          objectFit: 'contain',
          transform: 'scale(1.06)',
          display: 'block',
        }}
      />
    </motion.div>
  );
};

export default SplashScreen;
