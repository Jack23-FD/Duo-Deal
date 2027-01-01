import { useState, useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import BottomNavbar from '../components/BottomNavbar';
import { Bell, Search, Mail } from 'lucide-react';
import { Badge } from 'antd';
import EmailSimulatorDrawer from '../components/EmailSimulatorDrawer';
import NotificationsDrawer from '../components/NotificationsDrawer';
import SearchDrawer from '../components/SearchDrawer';
import api from '../utils/api';
import { connectNotificationSocket, disconnectNotificationSocket } from '../utils/notificationSocket';

const MainLayout = () => {
  const [emailOpen, setEmailOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [pendingCount, setPendingCount] = useState(0);
  const [unreadCount, setUnreadCount] = useState(0);

  // Fetch pending duels count and unread notification alerts count
  const fetchCounts = async () => {
    const token = localStorage.getItem('token');
    if (!token) {
      setPendingCount(0);
      setUnreadCount(0);
      return;
    }
    
    // 1. Fetch pending invitations count
    try {
      const res = await api.get('/duels/pending');
      setPendingCount(res.data?.count ?? 0);
    } catch (err) {
      console.error('Failed to fetch pending count:', err);
      setPendingCount(0);
    }

    // 2. Fetch unread notification alerts count
    try {
      const res = await api.get('/notifications');
      const unreadList = (res.data || []).filter(n => !n.isRead);
      setUnreadCount(unreadList.length);
    } catch (err) {
      console.error('Failed to fetch unread notifications count:', err);
      setUnreadCount(0);
    }
  };

  useEffect(() => {
    let isMounted = true;
    
    const runFetch = () => {
      if (isMounted) {
        fetchCounts();
      }
    };

    runFetch();
    connectNotificationSocket();

    // Event listeners
    window.addEventListener('activity_saved', runFetch);
    const handleOpenEmail = () => setEmailOpen(true);
    window.addEventListener('open_email_simulator', handleOpenEmail);

    return () => {
      isMounted = false;
      disconnectNotificationSocket();
      window.removeEventListener('activity_saved', runFetch);
      window.removeEventListener('open_email_simulator', handleOpenEmail);
    };
  }, []);

  return (
    <div className="layout-wrapper" style={{ 
      position: 'relative',
      height: 'var(--app-full-height)',
      display: 'flex',
      flexDirection: 'column',
      overflow: 'hidden'
    }}>
      <header className="instagram-header" style={{ flexShrink: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', height: '100%' }}>
          <img
            src="/logo.webp"
            alt="Duo Deals logo"
            style={{
              width: '56px',
              height: '56px',
              objectFit: 'contain',
              display: 'block',
              mixBlendMode: 'multiply'
            }}
          />
          <div
            className="logo"
            style={{
              fontSize: '23px',
              fontWeight: 800,
              letterSpacing: '-0.4px',
              lineHeight: 1,
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              transform: 'translateY(2px)'
            }}
          >
            <span style={{ color: 'var(--primary-orange)' }}>Duo</span>
            <span style={{ color: 'var(--secondary-blue)' }}>Deals</span>
          </div>
        </div>
        <div className="header-actions" style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          <div className="neu-icon-btn" onClick={() => setSearchOpen(true)}>
            <Search size={19} color="var(--text-dark)" />
          </div>
          
          {/* Simulated Email Client Trigger in Header */}
          <Badge
            count={pendingCount}
            style={{
              backgroundColor: 'var(--primary-orange)',
              color: '#ffffff',
              fontFamily: 'system-ui, -apple-system, sans-serif',
              fontSize: '11px',
              fontWeight: 700,
              minWidth: '18px',
              height: '18px',
              lineHeight: '18px',
              padding: '0 5px',
              boxShadow: '0 0 0 1.5px #ffffff',
            }}
          >
            <div 
              className="neu-icon-btn"
              onClick={() => setEmailOpen(true)}
              style={{
                animation: pendingCount > 0 ? 'pulse 2.5s infinite' : 'none'
              }}
            >
              <Mail size={19} color={pendingCount > 0 ? 'var(--primary-orange)' : 'var(--text-dark)'} />
            </div>
          </Badge>

          {/* Active Battle Notifications Bell Trigger */}
          <Badge
            count={unreadCount}
            style={{
              backgroundColor: 'var(--primary-orange)',
              color: '#ffffff',
              fontFamily: 'system-ui, -apple-system, sans-serif',
              fontSize: '11px',
              fontWeight: 700,
              minWidth: '18px',
              height: '18px',
              lineHeight: '18px',
              padding: '0 5px',
              boxShadow: '0 0 0 1.5px #ffffff',
            }}
          >
            <div 
              className="neu-icon-btn"
              onClick={() => setNotificationsOpen(true)}
              style={{
                animation: unreadCount > 0 ? 'pulse 2.5s infinite' : 'none'
              }}
            >
              <Bell size={19} color={unreadCount > 0 ? 'var(--primary-orange)' : 'var(--text-dark)'} />
            </div>
          </Badge>
        </div>
      </header>
      
      <main className="page-container" style={{ 
        flex: 1, 
        overflowY: 'auto',
        position: 'relative',
        background: 'var(--bg-gray)',
        paddingBottom: '20px'
      }}>
        <Outlet />
      </main>

      <BottomNavbar />

      {/* Global search overlay */}
      <SearchDrawer open={searchOpen} onClose={() => setSearchOpen(false)} />

      {/* Global simulated email overlay client */}
      <EmailSimulatorDrawer open={emailOpen} onClose={() => setEmailOpen(false)} />

      {/* Global motivational battle notifications list client */}
      <NotificationsDrawer 
        open={notificationsOpen} 
        onClose={() => setNotificationsOpen(false)} 
        onRefreshCount={fetchCounts} 
      />

      {/* Inject basic custom animation for the bouncing badge */}
      <style dangerouslySetInnerHTML={{ __html: `
        @keyframes pulse {
          0% { transform: scale(1); }
          50% { transform: scale(1.15); }
          100% { transform: scale(1); }
        }
      `}} />
    </div>
  );
};

export default MainLayout;


