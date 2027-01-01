import { useNavigate, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Home, ClipboardList, Plus, User, Award } from 'lucide-react';
import '../styles/BottomNavbar.css';

const BottomNavbar = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const navItems = [
    { icon: <Home size={24} strokeWidth={2.2} />, path: '/', label: 'Home' },
    { icon: <ClipboardList size={24} strokeWidth={2.2} />, path: '/activity', label: 'Activity' },
    { icon: <Plus size={26} strokeWidth={2.6} />, path: '/create', label: 'Create' },
    { icon: <Award size={24} strokeWidth={2.2} />, path: '/challenges', label: 'Deals' },
    { icon: <User size={24} strokeWidth={2.2} />, path: '/profile', label: 'Profile' },
  ];

  const activeIndex = Math.max(
    0,
    navItems.findIndex((item) => item.path === location.pathname)
  );

  const handleKeyDown = (e, path) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      navigate(path);
    }
  };

  return (
    <nav className="bottom-navbar" aria-label="Primary navigation">
      {/* Single rolling orange ball that moves around the active tab icon */}
      <motion.div
        aria-hidden="true"
        className="nav-active-ball"
        animate={{
          left: `${activeIndex * 20 + 10}%`,
          rotate: activeIndex * 360,
        }}
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      />

      {navItems.map((item) => {
        const isActive = location.pathname === item.path;
        return (
          <div
            key={item.path}
            role="button"
            tabIndex={0}
            aria-label={item.label}
            className={`nav-item ${isActive ? 'active' : ''}`}
            onClick={() => navigate(item.path)}
            onKeyDown={(e) => handleKeyDown(e, item.path)}
          >
            <motion.span
              className="nav-icon-wrap"
              animate={{
                y: isActive ? -15 : 0,
                scale: isActive ? 1.05 : 1,
              }}
              transition={{
                y: { duration: 0.28, ease: [0.22, 1, 0.36, 1] },
                scale: { duration: 0.2, delay: isActive ? 0.12 : 0 },
              }}
            >
              {item.icon}
            </motion.span>
            <span className="nav-label">{item.label}</span>
          </div>
        );
      })}
    </nav>
  );
};

export default BottomNavbar;
