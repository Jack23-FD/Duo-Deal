import { useCallback, useEffect, useState } from 'react';
import api from '../utils/api';
import { Typography, Avatar, Badge, Space, Modal, message } from 'antd';
import { Flame, Target, Bell, Search, TrendingUp, MoreHorizontal, Swords } from 'lucide-react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import dayjs from 'dayjs';
import PageSkeleton from '../components/PageSkeleton';
import StatusBadge from '../components/StatusBadge';
import { resolveAvatarUrl } from '../utils/avatar';
import { registerPushNotifications } from '../utils/pushNotifications';

const { Title, Text } = Typography;

/* ─────────────────────────────────────────────
   Home Task Row Component
   ───────────────────────────────────────────── */
// Case-insensitive progress lookup helper to avoid username casing mismatches
const getUserProgress = (dailyProgress, dateStr, username, taskId) => {
  if (!dailyProgress || !dailyProgress[dateStr]) return false;
  const dayData = dailyProgress[dateStr];
  const matchedKey = Object.keys(dayData).find(k => k.toLowerCase() === username.toLowerCase());
  if (!matchedKey) return false;
  return !!dayData[matchedKey]?.[taskId];
};

const HomeTaskRow = ({ title, time, completed, onToggle }) => (
  <div
    onClick={onToggle}
    style={{
      display: 'flex',
      alignItems: 'center',
      gap: 14,
      background: completed ? '#e5ffe5' : '#ffffff',
      border: completed ? '1px solid #52c41a' : '1px solid var(--border-gray)',
      borderRadius: 16,
      padding: '14px 16px',
      marginBottom: 10,
      boxShadow: '0 2px 12px rgba(0,0,0,0.04)',
      transition: 'all 0.2s',
      cursor: onToggle ? 'pointer' : 'default',
    }}
  >
    <div style={{ flex: 1, minWidth: 0 }}>
      <span style={{
        margin: 0, fontSize: 15, fontWeight: 700,
        color: completed ? '#1e7e34' : 'var(--text-dark)',
        wordBreak: 'break-word',
        lineHeight: '1.4',
        padding: '2px 0',
        display: 'block'
      }}>{title}</span>
      <p style={{ margin: 0, fontSize: 12, color: 'var(--text-gray)', marginTop: 2 }}>{time}</p>
    </div>
    <div style={{ flexShrink: 0 }}>
      <StatusBadge completed={completed} />
    </div>
  </div>
);

const getDuelCompletions = (duel) => {
  const start = dayjs(duel.startDate);
  const end = dayjs(duel.endDate);
  const totalDays = end.diff(start, 'day') + 1;

  let challengerTotal = 0;
  let challengerDone = 0;
  let opponentTotal = 0;
  let opponentDone = 0;

  // Use the seed/stored date range keys to verify progress
  for (let i = 0; i < totalDays; i++) {
    const dStr = start.add(i, 'day').format('YYYY-MM-DD');
    duel.tasks.forEach(t => {
      const taskName = t.name || t;
      
      challengerTotal++;
      const challengerCompleted = !!(duel.progress[dStr] &&
                                     duel.progress[dStr][duel.challenger] &&
                                     duel.progress[dStr][duel.challenger][taskName]);
      if (challengerCompleted) challengerDone++;

      opponentTotal++;
      const opponentCompleted = !!(duel.progress[dStr] &&
                                   duel.progress[dStr][duel.opponent] &&
                                   duel.progress[dStr][duel.opponent][taskName]);
      if (opponentCompleted) opponentDone++;
    });
  }

  return {
    challengerRate: challengerTotal === 0 ? 0 : Math.round((challengerDone / challengerTotal) * 100),
    opponentRate: opponentTotal === 0 ? 0 : Math.round((opponentDone / opponentTotal) * 100)
  };
};

const VSBattleCard = ({ dealName, challenger, opponent, challengerRate, opponentRate }) => (
  <div style={{
    width: '100%',
    minWidth: '280px',
    height: '140px',
    borderRadius: '20px',
    overflow: 'hidden',
    boxShadow: '0 6px 18px rgba(0,0,0,0.05)',
    border: '1px solid rgba(0,0,0,0.04)',
    position: 'relative',
    flexShrink: 0,
    scrollSnapAlign: 'start'
  }}>
    {/* Left Half - Challenger (Blue diagonal) */}
    <div style={{
      position: 'absolute',
      inset: 0,
      background: 'linear-gradient(135deg, #007bff 0%, #00c6ff 100%)',
      clipPath: 'polygon(0 0, 56% 0, 44% 100%, 0 100%)',
      display: 'flex',
      alignItems: 'center',
      color: 'white'
    }}>
      <div style={{
        width: '44%',
        padding: '16px 6px 16px 14px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        textAlign: 'center'
      }}>
        <div style={{ fontSize: '15px', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
          {challenger}
        </div>
        <div style={{ fontSize: '24px', fontWeight: 900, marginTop: '6px', color: '#fff', textShadow: '0 2px 4px rgba(0,0,0,0.15)' }}>
          {challengerRate}<span style={{ fontFamily: 'system-ui, -apple-system, sans-serif' }}>%</span>
        </div>
      </div>
    </div>

    {/* Right Half - Opponent (Orange diagonal) */}
    <div style={{
      position: 'absolute',
      inset: 0,
      background: 'linear-gradient(135deg, #ff8c00 0%, #ffb347 100%)',
      clipPath: 'polygon(56% 0, 100% 0, 100% 100%, 44% 100%)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'flex-end',
      color: 'white'
    }}>
      <div style={{
        width: '44%',
        padding: '16px 14px 16px 6px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        textAlign: 'center'
      }}>
        <div style={{ fontSize: '15px', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
          {opponent}
        </div>
        <div style={{ fontSize: '24px', fontWeight: 900, marginTop: '6px', color: '#fff', textShadow: '0 2px 4px rgba(0,0,0,0.15)' }}>
          {opponentRate}<span style={{ fontFamily: 'system-ui, -apple-system, sans-serif' }}>%</span>
        </div>
      </div>
    </div>

    {/* Center Pixel-Glitch VS (swapped orange V on blue, blue S on orange) */}
    <svg
      viewBox="0 0 140 140"
      aria-hidden="true"
      style={{
        position: 'absolute',
        left: '50%',
        top: 0,
        height: '100%',
        width: '140px',
        transform: 'translateX(-50%)',
        pointerEvents: 'none',
        zIndex: 10,
        filter: 'drop-shadow(0 2px 6px rgba(0, 0, 0, 0.18))'
      }}
    >
      {/* Left orange V + speed/pixel glitch */}
      <g fill="#ff8c00">
        <rect x="20" y="34" width="16" height="3" rx="1" />
        <rect x="12" y="34" width="5" height="3" rx="1" />
        <rect x="26" y="42" width="14" height="2.5" rx="1" />
        <rect x="16" y="42" width="6" height="2.5" rx="1" />
        <rect x="22" y="51" width="6" height="6" rx="1" />
        <rect x="33" y="51" width="10" height="5" rx="1" />
        <rect x="29" y="64" width="5" height="5" rx="1" />
        <rect x="36" y="75" width="10" height="2.5" rx="1" />
        <text
          x="36"
          y="78"
          fontSize="54"
          fontWeight="900"
          fontStyle="italic"
          fontFamily="system-ui, -apple-system, sans-serif"
        >
          V
        </text>
      </g>

      {/* Right blue S + speed/pixel glitch */}
      <g fill="#007bff">
        <text
          x="64"
          y="102"
          fontSize="54"
          fontWeight="900"
          fontStyle="italic"
          fontFamily="system-ui, -apple-system, sans-serif"
        >
          S
        </text>
        <rect x="102" y="66" width="5" height="5" rx="1" />
        <rect x="110" y="66" width="3" height="3" rx="1" />
        <rect x="98" y="80" width="10" height="5" rx="1" />
        <rect x="112" y="80" width="5" height="5" rx="1" />
        <rect x="92" y="92" width="14" height="2.5" rx="1" />
        <rect x="109" y="92" width="6" height="2.5" rx="1" />
        <rect x="96" y="102" width="7" height="7" rx="1" />
        <rect x="106" y="104" width="4" height="4" rx="1" />
      </g>
    </svg>
  </div>
);

/* ─────────────────────────────────────────────
   Main Home Component
   ───────────────────────────────────────────── */
const Home = () => {
  const navigate = useNavigate();
  const todayStr = dayjs().format('YYYY-MM-DD');
  const [streakDays, setStreakDays] = useState(0);
  const [userName, setUserName] = useState('Felix');
  const [userAvatar, setUserAvatar] = useState(null);

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const res = await api.get('/users/me');
        console.log('User API response:', res.data); // check streakDays here
        setStreakDays(res.data.streakDays ?? res.data.streak_days ?? 0);
        setUserName(res.data.username || 'Felix');
        setUserAvatar(res.data.profilePhotoUrl || null);
        const alreadyPrompted = localStorage.getItem('push_prompted') === '1';
        registerPushNotifications(!alreadyPrompted).then((ok) => {
          if (ok || (typeof Notification !== 'undefined' && Notification.permission !== 'default')) {
            localStorage.setItem('push_prompted', '1');
          }
        });
      } catch (err) {
        console.error('Failed to fetch user:', err);
      }
    };
    fetchUser();
    window.addEventListener('activity_saved', fetchUser);
    return () => window.removeEventListener('activity_saved', fetchUser);
  }, []);

  const [activeDuels, setActiveDuels] = useState([]);
  const [duoProgressMap, setDuoProgressMap] = useState({});
  const [confirmDuoTask, setConfirmDuoTask] = useState(null);
  const [confirmingDuo, setConfirmingDuo] = useState(false);

  const fetchActiveDuels = useCallback(async () => {
    try {
      const res = await api.get('/duels/my');
      const activeFromApi = res.data.filter(d => {
        if (d.status !== 'ACTIVE') return false;
        const startStr = dayjs(d.startDate).format('YYYY-MM-DD');
        const endStr = dayjs(d.endDate).format('YYYY-MM-DD');
        return todayStr >= startStr && todayStr <= endStr;
      });
      setActiveDuels(activeFromApi);
      
      const progressPromises = activeFromApi.map(d => api.get(`/duels/${d.id}/progress`));
      const progressResponses = await Promise.all(progressPromises);
      const newProgressMap = {};
      progressResponses.forEach((pRes, idx) => {
        const d = activeFromApi[idx];
        newProgressMap[d.id] = pRes.data;
      });
      setDuoProgressMap(newProgressMap);
    } catch (err) {
      console.error('Failed to load active duels/progress from database:', err);
    }
  }, [todayStr]);

  const [soloToday, setSoloToday] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchSoloToday = useCallback(async () => {
    try {
      const res = await api.get('/solo-tasks', { params: { date: todayStr } });
      setSoloToday(res.data);
    } catch (err) {
      console.error("Failed to load today's solo tasks:", err);
    }
  }, [todayStr]);

  useEffect(() => {
    Promise.all([fetchSoloToday(), fetchActiveDuels()]).finally(() => setLoading(false));
    window.addEventListener('activity_saved', fetchSoloToday);
    window.addEventListener('activity_saved', fetchActiveDuels);
    return () => {
      window.removeEventListener('activity_saved', fetchSoloToday);
      window.removeEventListener('activity_saved', fetchActiveDuels);
    };
  }, [fetchSoloToday, fetchActiveDuels]);

  const getLoggedInUser = () => {
    try {
      const data = localStorage.getItem('user_profile');
      if (data) return JSON.parse(data);
    } catch (e) {}
    return null;
  };
  const loggedIn = getLoggedInUser();
  const currentUsername = loggedIn && loggedIn.username ? loggedIn.username : 'Felix';

  const duoToday = activeDuels.flatMap((active) => {
    const progressData = duoProgressMap[active.id];
    const opponentName = active.challengerName === currentUsername ? active.opponentName : active.challengerName;
    return (active.tasks || []).map((task) => {
      const taskName = task.taskName || task.name || task;
      const taskTime = task.taskTime || task.time || '';
      const completed = getUserProgress(progressData?.dailyProgress, todayStr, currentUsername, task.id);
      return {
        id: task.id,
        title: taskName,
        time: `Duel vs ${opponentName} ⚔️` + (taskTime ? ` (${taskTime})` : ''),
        completed: completed,
        isDuelTask: true,
        challengeId: active.id
      };
    });
  });

  const totalCount = soloToday.length + duoToday.length;
  const dailyGoalPercent = totalCount === 0 ? 0 : Math.round((soloToday.filter(t => t.isCompleted).length + duoToday.filter(t => t.completed).length) / totalCount * 100);

  const toggleLocalDuoProgress = (duelId, taskId, completedState) => {
    setDuoProgressMap(prev => {
      const duelProgress = prev[duelId] ? { ...prev[duelId] } : {};
      const dailyProgress = duelProgress.dailyProgress ? { ...duelProgress.dailyProgress } : {};
      const dayProgress = dailyProgress[todayStr] ? { ...dailyProgress[todayStr] } : {};
      const userProgress = dayProgress[currentUsername] ? { ...dayProgress[currentUsername] } : {};
      
      userProgress[taskId] = completedState;
      dayProgress[currentUsername] = userProgress;
      dailyProgress[todayStr] = dayProgress;
      duelProgress.dailyProgress = dailyProgress;
      
      return {
        ...prev,
        [duelId]: duelProgress
      };
    });
  };

  const toggleTask = async (task) => {
    if (task.isDuelTask) {
      const currentlyCompleted = task.completed;
      const newCompletedState = !currentlyCompleted;
      
      // Optimistic update
      toggleLocalDuoProgress(task.challengeId, task.id, newCompletedState);
      
      try {
        await api.patch(`/duels/tasks/${task.id}/complete`, null, { params: { date: todayStr } });
        window.dispatchEvent(new Event('activity_saved'));
      } catch (err) {
        console.error('Failed to toggle duel task:', err);
        // Revert back on failure
        toggleLocalDuoProgress(task.challengeId, task.id, currentlyCompleted);
      }
    } else {
      try {
        const res = await api.patch(`/solo-tasks/${task.id}/complete`);
        setSoloToday(prev => prev.map(t => t.id === task.id ? { ...t, isCompleted: res.data.isCompleted } : t));
        window.dispatchEvent(new Event('activity_saved'));
      } catch (err) {
        console.error('Failed to toggle task:', err);
      }
    }
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1
      }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0 }
  };

  if (loading) {
    return (
      <div className="page-container" style={{ background: 'var(--bg-gray)' }}>
        <PageSkeleton variant="home" />
      </div>
    );
  }

  return (
    <motion.div 
      initial="hidden"
      animate="visible"
      variants={containerVariants}
      className="page-container"
      style={{ background: 'var(--bg-gray)' }}
    >
      {/* Premium Header */}
      <motion.div variants={itemVariants} style={{ 
        display: 'flex', 
        justifyContent: 'space-between', 
        alignItems: 'center', 
        marginBottom: '28px',
        padding: '8px 0'
      }}>
        <Space size={16}>
          <div style={{ position: 'relative' }}>
            <Avatar size={64} src={resolveAvatarUrl(userAvatar)} style={{ border: '2px solid white', boxShadow: '0 4px 10px rgba(0,0,0,0.1)' }} />
          </div>
          <div>
            <Title level={3} style={{ margin: 0, letterSpacing: '-0.5px' }}>
              {(() => {
                const hour = new Date().getHours();
                if (hour >= 5 && hour < 12) return 'Good Morning';
                if (hour >= 12 && hour < 17) return 'Good Afternoon';
                if (hour >= 17 && hour < 21) return 'Good Evening';
                return 'Good Night';
              })()}
            </Title>
            <Text style={{ fontSize: 'var(--font-size-description)', color: 'var(--text-gray)', fontWeight: 500, display: 'block', marginTop: '2px' }}>
              {userName}!
            </Text>
          </div>
        </Space>
      </motion.div>

      {/* Stats Board */}
      <motion.div variants={itemVariants} style={{ 
        display: 'grid', 
        gridTemplateColumns: '1fr 1fr', 
        gap: '16px', 
        marginBottom: '28px' 
      }}>
        <div style={{ 
          background: 'var(--gradient-orange)', 
          borderRadius: 'var(--radius-lg)',
          boxShadow: 'var(--neu-shadow)',
          border: '1px solid rgba(255, 255, 255, 0.35)',
          padding: '22px 20px', 
          color: 'white',
          position: 'relative',
          overflow: 'hidden'
        }}>
          <div style={{ position: 'absolute', right: '10px', top: '65%', transform: 'translateY(-50%)', opacity: 0.2 }}>
            <Flame size={48} color="white" />
          </div>
          <div style={{ fontSize: '15px', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.5px', position: 'relative', zIndex: 1 }}>CURRENT STREAK</div>
          <div style={{ fontSize: '26px', fontWeight: 400, marginTop: '6px', position: 'relative', zIndex: 1 }}>{streakDays} Days</div>
        </div>
        <div style={{ 
          background: 'linear-gradient(135deg, #007bff 0%, #00c6ff 100%)', 
          borderRadius: 'var(--radius-lg)',
          boxShadow: 'var(--neu-shadow)',
          border: '1px solid rgba(255, 255, 255, 0.35)',
          padding: '22px 20px', 
          color: 'white', 
          position: 'relative', 
          overflow: 'hidden'
        }}>
          <div style={{ position: 'absolute', right: '10px', top: '65%', transform: 'translateY(-50%)', opacity: 0.2 }}>
            <Target size={48} color="white" />
          </div>
          <div style={{ fontSize: '15px', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.5px', position: 'relative', zIndex: 1 }}>DAILY GOAL</div>
          <div style={{ fontSize: '26px', fontWeight: 400, marginTop: '6px', position: 'relative', zIndex: 1 }}>
            {dailyGoalPercent}<span style={{ fontFamily: 'system-ui, -apple-system, sans-serif' }}>%</span>
          </div>
        </div>
      </motion.div>

      {/* ── Ongoing Deals Section ── */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.25 }}
        style={{ marginBottom: 28 }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <Title level={4} style={{ margin: 0, fontWeight: 700 }}>Ongoing Deals</Title>
          <Text strong onClick={() => navigate('/challenges')} style={{ color: 'var(--primary-orange)', fontSize: '14px', cursor: 'pointer' }}>View All</Text>
        </div>
        {activeDuels.length === 0 ? (
          <div
            onClick={() => navigate('/challenges')}
            style={{
              textAlign: 'center',
              padding: '16px',
              background: 'var(--neu-surface)',
              borderRadius: '18px',
              border: 'var(--neu-border)',
              boxShadow: 'var(--neu-shadow-sm)',
              cursor: 'pointer',
              marginBottom: '8px',
            }}
            className="empty-deal-card"
          >
            <Text type="secondary" style={{ fontSize: 'var(--font-size-description)' }}>
              No active duels for today.
            </Text>
          </div>
        ) : (
          <div className="ongoing-deals-track" style={{
            display: 'flex',
            overflowX: 'auto',
            scrollSnapType: 'x mandatory',
            gap: '12px',
            paddingBottom: '8px',
            WebkitOverflowScrolling: 'touch'
          }}>
            {activeDuels.map((duel) => {
              const rates = duoProgressMap[duel.id] || {};
              const challengerName = duel.challengerName;
              const opponentName = duel.opponentName;
              const challengerRate = rates.challengerCompletionRate ?? duel.challengerCompletionRate ?? 0;
              const opponentRate = rates.opponentCompletionRate ?? duel.opponentCompletionRate ?? 0;
              return (
                <VSBattleCard
                  key={duel.id}
                  dealName={duel.dealName}
                  challenger={challengerName}
                  opponent={opponentName}
                  challengerRate={challengerRate}
                  opponentRate={opponentRate}
                />
              );
            })}
          </div>
        )}
      </motion.section>

      <Modal
        title="Confirm Task Completion"
        open={Boolean(confirmDuoTask)}
        centered
        confirmLoading={confirmingDuo}
        okText="Yes, Complete"
        cancelText="Cancel"
        okButtonProps={{ style: { background: 'var(--gradient-orange)', border: 'none' } }}
        onCancel={() => !confirmingDuo && setConfirmDuoTask(null)}
        onOk={async () => {
          if (!confirmDuoTask) return;
          setConfirmingDuo(true);
          try {
            await api.patch(`/duels/tasks/${confirmDuoTask.taskId}/complete`, null, { params: { date: todayStr } });
            await fetchActiveDuels();
            window.dispatchEvent(new Event('activity_saved'));
            setConfirmDuoTask(null);
          } catch {
            message.error('Failed to complete duel task');
          } finally {
            setConfirmingDuo(false);
          }
        }}
      >
        <Text style={{ fontSize: 'var(--font-size-description)' }}>
          Are you sure you completed <strong>"{confirmDuoTask?.taskName}"</strong>? Once confirmed, it cannot be undone today.
        </Text>
      </Modal>

      {/* Today's Tasks (View-Only habits) */}
      <motion.section variants={itemVariants}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <Title level={4} style={{ margin: 0, fontWeight: 700 }}>Today's Tasks</Title>
          <div onClick={() => navigate('/activity')} style={{ cursor: 'pointer' }}>
            <MoreHorizontal size={20} color="var(--text-gray)" />
          </div>
        </div>

        {/* 📋 Solo Deal */}
        <div style={{ marginBottom: '24px' }}>
          <h5 style={{ margin: '0 0 12px', fontSize: 'var(--font-size-subheading)', fontWeight: 800, color: 'var(--text-dark)' }}>
            Solo Deal
          </h5>
          {soloToday.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '16px', background: 'var(--neu-surface)', borderRadius: '18px', border: 'var(--neu-border)', boxShadow: 'var(--neu-shadow-sm)', marginBottom: '8px' }}>
              <Text type="secondary" style={{ fontSize: 'var(--font-size-description)' }}>No personal habits planned.</Text>
            </div>
          ) : (
            <div>
              {soloToday.map(task => (
                <HomeTaskRow
                  key={task.id}
                  title={task.taskName}
                  time={task.taskTime}
                  completed={task.isCompleted}
                  onToggle={async () => {
                    const prev = task.isCompleted;
                    setSoloToday(list => list.map(t => t.id === task.id ? { ...t, isCompleted: !prev } : t));
                    try {
                      await api.patch(`/solo-tasks/${task.id}/complete`);
                      window.dispatchEvent(new Event('activity_saved'));
                    } catch {
                      setSoloToday(list => list.map(t => t.id === task.id ? { ...t, isCompleted: prev } : t));
                      message.error('Failed to toggle habit');
                    }
                  }}
                />
              ))}
            </div>
          )}
        </div>

        {/* ⚔️ Duo Deal */}
        <div>
          <h5 style={{ margin: '0 0 12px', fontSize: 'var(--font-size-subheading)', fontWeight: 800, color: 'var(--text-dark)' }}>
            Duo Deal
          </h5>
          {activeDuels.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '16px', background: 'var(--neu-surface)', borderRadius: '18px', border: 'var(--neu-border)', boxShadow: 'var(--neu-shadow-sm)' }}>
              <Text type="secondary" style={{ fontSize: 'var(--font-size-description)' }}>No active duel habits.</Text>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {activeDuels.map(duel => (
                <div key={duel.id} style={{
                  background: 'var(--neu-surface)',
                  borderRadius: 20,
                  padding: '16px 20px',
                  boxShadow: 'var(--neu-shadow-sm)',
                  border: 'var(--neu-border)',
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                    <div style={{ fontSize: '14px', fontWeight: 800, color: 'var(--text-dark)', display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
                      <span>{currentUsername}</span>
                      <Swords size={16} color="var(--primary-orange)" style={{ flexShrink: 0 }} />
                      <span>{duel.opponentName === currentUsername ? duel.challengerName : duel.opponentName}</span>
                    </div>
                    {duel.dealName && (
                      <span style={{
                        fontSize: '13px',
                        fontWeight: 800,
                        color: 'var(--primary-orange)',
                        background: 'var(--neu-surface)',
                        border: 'var(--neu-border)',
                        boxShadow: 'var(--neu-shadow-sm)',
                        padding: '5px 10px 3px',
                        borderRadius: '10px',
                        lineHeight: 1,
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        maxWidth: '48%',
                      }}>
                        {duel.dealName}
                      </span>
                    )}
                  </div>
                  <div>
                    {(duel.tasks || []).map((task, idx) => {
                      const taskName = task.taskName || task.name || task;
                      const taskTime = task.taskTime || task.time || '';
                      const progressData = duoProgressMap[duel.id];
                      const isCompleted = getUserProgress(progressData?.dailyProgress, todayStr, currentUsername, task.id);
                      return (
                        <HomeTaskRow
                          key={`${duel.id}_${idx}`}
                          title={taskName}
                          time={taskTime || 'Anytime'}
                          completed={isCompleted}
                          onToggle={isCompleted ? undefined : () => setConfirmDuoTask({
                            taskId: task.id,
                            taskName,
                          })}
                        />
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </motion.section>

      <Modal
        title="Confirm Task Completion"
        open={Boolean(confirmDuoTask)}
        centered
        confirmLoading={confirmingDuo}
        okText="Yes, Complete"
        cancelText="Cancel"
        okButtonProps={{ style: { background: 'var(--gradient-orange)', border: 'none' } }}
        onCancel={() => !confirmingDuo && setConfirmDuoTask(null)}
        onOk={async () => {
          if (!confirmDuoTask) return;
          setConfirmingDuo(true);
          try {
            await api.patch(`/duels/tasks/${confirmDuoTask.taskId}/complete`, null, { params: { date: todayStr } });
            await fetchActiveDuels();
            window.dispatchEvent(new Event('activity_saved'));
            setConfirmDuoTask(null);
          } catch {
            message.error('Failed to complete duel task');
          } finally {
            setConfirmingDuo(false);
          }
        }}
      >
        <Text style={{ fontSize: 'var(--font-size-description)' }}>
          Are you sure you completed <strong>"{confirmDuoTask?.taskName}"</strong>? Once confirmed, it cannot be undone today.
        </Text>
      </Modal>

      <style dangerouslySetInnerHTML={{ __html: `
        .icon-button {
          width: 44px;
          height: 44px;
          display: flex;
          align-items: center;
          justify-content: center;
          background: white;
          border-radius: 12px;
          box-shadow: 0 4px 10px rgba(0,0,0,0.03);
          cursor: pointer;
          transition: all 0.2s;
        }
        .icon-button:active {
          transform: scale(0.95);
        }
        .ongoing-deals-track::-webkit-scrollbar {
          display: none;
        }
        .empty-deal-card {
          transition: transform 0.2s ease, box-shadow 0.2s ease !important;
        }
        .empty-deal-card:hover {
          transform: translateY(-2px);
          box-shadow: 0 8px 24px rgba(0,0,0,0.08) !important;
        }
        .empty-deal-card:active {
          transform: translateY(0);
          box-shadow: 0 4px 12px rgba(0,0,0,0.04) !important;
        }
      `}} />
    </motion.div>
  );
};

export default Home;
