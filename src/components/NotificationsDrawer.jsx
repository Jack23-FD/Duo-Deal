import { useState, useEffect } from 'react';
import { Drawer, Button, Typography, Space, message } from 'antd';
import { Bell, Check, Clock } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../utils/api';
import dayjs from 'dayjs';

const { Title, Text } = Typography;

const NotificationsDrawer = ({ open, onClose, onRefreshCount }) => {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(false);

  const fetchNotifications = async () => {
    setLoading(true);
    try {
      const res = await api.get('/notifications');
      setNotifications(res.data || []);
      if (onRefreshCount) {
        onRefreshCount();
      }
    } catch (err) {
      console.error('Failed to fetch notifications:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open) {
      fetchNotifications();
    }
  }, [open]);

  // Hook into custom events to update notifications automatically
  useEffect(() => {
    window.addEventListener('activity_saved', fetchNotifications);
    return () => window.removeEventListener('activity_saved', fetchNotifications);
  }, []);

  const handleMarkAllRead = async () => {
    try {
      await api.post('/notifications/mark-read');
      message.success('All notifications marked as read! 🔔');
      fetchNotifications();
    } catch (err) {
      console.error('Failed to mark notifications as read:', err);
    }
  };

  const getNotificationEmoji = (msg) => {
    if (msg.includes('completed')) return '🔥';
    if (msg.includes('streak')) return '⚡';
    if (msg.includes('XP')) return '⭐';
    return '⚔️';
  };

  return (
    <Drawer
      title={
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#1e293b' }}>
          <Bell size={20} color="var(--primary-orange)" />
          <span style={{ fontWeight: 800, fontSize: 'var(--font-size-heading)' }}>Battle Alerts</span>
        </div>
      }
      placement="right"
      onClose={onClose}
      open={open}
      size={360}
      styles={{
        wrapper: { maxWidth: '100%' },
        header: { borderBottom: '1px solid #f1f5f9', padding: '16px' },
        body: { padding: '16px', background: '#f8fafc' }
      }}
    >
      <div style={{ display: 'flex', flexDirection: 'column', height: '100%', gap: '12px' }}>
        {notifications.some(n => !n.isRead) && (
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <Button
              type="text"
              onClick={handleMarkAllRead}
              icon={<Check size={16} />}
              style={{
                color: 'var(--primary-orange)',
                fontWeight: 700,
                fontSize: '13px',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                padding: '4px 10px',
              }}
            >
              Mark all read
            </Button>
          </div>
        )}
        
        {/* Notifications List */}
        <div style={{ flex: 1, overflowY: 'auto', direction: 'rtl', paddingLeft: '6px', display: 'flex', flexDirection: 'column', gap: '10px', paddingBottom: '20px' }}>
          {notifications.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '60px 20px', direction: 'ltr' }}>
              <img
                src="/no-battle-alerts.webp"
                alt="No Battle Alerts Yet"
                style={{
                  width: '170px',
                  maxWidth: '100%',
                  height: 'auto',
                  display: 'block',
                  margin: '0 auto 14px',
                  mixBlendMode: 'multiply',
                }}
              />
              <Text strong style={{ fontSize: 'var(--font-size-heading)', color: '#334155', display: 'block', marginBottom: '6px' }}>
                No Battle Alerts Yet
              </Text>
              <Text type="secondary" style={{ fontSize: 'var(--font-size-description)', display: 'block', lineHeight: 1.45 }}>
                When your opponents complete their habits in active Duo Deals, you'll receive motivation alerts here to push you!
              </Text>
            </div>
          ) : (
            <AnimatePresence>
              {notifications.map((n, idx) => {
                const relativeTime = dayjs(n.createdAt).format('h:mm A');
                
                return (
                  <motion.div
                    key={n.id || idx}
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    transition={{ duration: 0.2 }}
                    style={{ direction: 'ltr' }}
                  >
                    <div style={{
                      background: n.isRead ? 'white' : 'linear-gradient(135deg, #ffffff 0%, #fffbf0 100%)',
                      border: n.isRead ? '1px solid #e2e8f0' : '1px solid rgba(255, 140, 0, 0.2)',
                      borderRadius: '16px',
                      padding: '14px',
                      boxShadow: n.isRead ? 'none' : '0 4px 12px rgba(255, 140, 0, 0.05)',
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: '12px',
                      position: 'relative',
                      overflow: 'hidden',
                      transition: 'all 0.2s ease-in-out'
                    }}>
                      
                      {/* Content Details */}
                      <div style={{ flex: 1, paddingRight: '12px' }}>
                        <Text style={{ 
                          fontSize: 'var(--font-size-description)', 
                          color: '#1e293b', 
                          fontWeight: n.isRead ? 500 : 600,
                          lineHeight: 1.45,
                          display: 'block'
                        }}>
                          {((n.message || '').replace(/[\u{1F300}-\u{1FAFF}\u2600-\u27BF\uFE0F]/gu, '').replace(/\s+/g, ' ').trim())
                            .split(/("[^"]+")/g)
                            .map((part, i) =>
                              part.startsWith('"') && part.endsWith('"') ? (
                                <span
                                  key={i}
                                  style={{
                                    color: 'var(--primary-orange)',
                                    fontWeight: 800,
                                    background: 'rgba(255, 140, 0, 0.12)',
                                    padding: '1px 6px',
                                    borderRadius: '6px',
                                  }}
                                >
                                  {part}
                                </span>
                              ) : (
                                part
                              )
                            )}
                        </Text>
                        <Text type="secondary" style={{ fontSize: '11px', fontWeight: 600, marginTop: '6px', display: 'inline-flex', alignItems: 'center', gap: '4px', color: 'var(--text-gray)' }}>
                          <Clock size={12} />
                          <span>{relativeTime}</span>
                        </Text>
                      </div>

                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          )}
        </div>
      </div>
    </Drawer>
  );
};

export default NotificationsDrawer;
