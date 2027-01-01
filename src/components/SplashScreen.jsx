import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';

/**
 * Minimal Neumorphism 2.0 percentage loading screen (no logo or title).
 */
const SplashScreen = ({ onFinish }) => {
  const [percent, setPercent] = useState(0);

  useEffect(() => {
    const duration = 900;
    const start = performance.now();
    let rafId;

    const tick = (now) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 2);
      setPercent(Math.round(eased * 100));
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        onFinish?.();
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [onFinish]);

  return (
    <motion.div
      initial={{ opacity: 1 }}
      exit={{
        opacity: 0,
        transition: { duration: 0.3, ease: [0.22, 1, 0.36, 1] },
      }}
      style={{
        position: 'fixed',
        inset: 0,
        maxWidth: '500px',
        margin: '0 auto',
        zIndex: 9999,
        background: 'var(--neu-bg)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px',
        fontFamily: 'var(--font-family)',
      }}
    >
      {/* Percentage Readout */}
      <div
        style={{
          fontSize: 32,
          fontWeight: 800,
          color: 'var(--secondary-blue)',
          marginBottom: 14,
          letterSpacing: '0.5px',
        }}
      >
        {percent}%
      </div>

      {/* Recessed Neumorphic Blue Progress Bar */}
      <div
        style={{
          width: 200,
          height: 10,
          borderRadius: 999,
          background: 'var(--neu-bg)',
          boxShadow: 'var(--neu-inset)',
          overflow: 'hidden',
          padding: 2,
        }}
      >
        <div
          style={{
            width: `${percent}%`,
            height: '100%',
            borderRadius: 999,
            background: 'var(--gradient-blue)',
            transition: 'width 0.05s linear',
          }}
        />
      </div>
    </motion.div>
  );
};

export default SplashScreen;
