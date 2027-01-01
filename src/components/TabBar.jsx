import { motion } from 'framer-motion';

/**
 * Reusable Neumorphism 2.0 pill tab bar with a sliding orange active indicator.
 */
const TabBar = ({ tabs = [], activeKey, onChange, layoutId = 'tab-bar-pill', style = {} }) => {
  return (
    <div
      role="tablist"
      style={{
        display: 'grid',
        gridTemplateColumns: `repeat(${Math.max(tabs.length, 1)}, 1fr)`,
        gap: '10px',
        padding: '6px',
        marginBottom: '20px',
        borderRadius: 'var(--radius-lg)',
        background: 'var(--neu-surface)',
        border: 'var(--neu-border)',
        boxShadow: 'var(--neu-shadow-sm)',
        ...style,
      }}
    >
      {tabs.map((tab) => {
        const active = activeKey === tab.key;
        return (
          <button
            key={tab.key}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(tab.key)}
            style={{
              position: 'relative',
              height: '42px',
              borderRadius: 'var(--radius-md)',
              border: 'none',
              outline: 'none',
              cursor: 'pointer',
              fontFamily: 'var(--font-family)',
              fontSize: '15px',
              fontWeight: 700,
              background: 'transparent',
              color: active ? '#ffffff' : 'var(--text-gray)',
              transition: 'color 0.2s ease',
            }}
          >
            {active && (
              <motion.div
                layoutId={layoutId}
                transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                style={{
                  position: 'absolute',
                  inset: 0,
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--gradient-orange)',
                  boxShadow: 'var(--neu-shadow-orange)',
                  zIndex: 0,
                }}
              />
            )}
            <span style={{ position: 'relative', zIndex: 1 }}>{tab.label}</span>
          </button>
        );
      })}
    </div>
  );
};

export default TabBar;
