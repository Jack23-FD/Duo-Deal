import { useState, useCallback, useEffect, memo } from 'react';
import { DatePicker, Dropdown, Input, message, Modal } from 'antd';
import { useNavigate } from 'react-router-dom';
import dayjs from 'dayjs';
import { motion } from 'framer-motion';
import {
  CheckCircle2, Circle, Calendar, Plus, Trash2,
  Flame, Save, ChevronLeft, ChevronRight, Target,
  X, Swords, MoreHorizontal, Pencil
} from 'lucide-react';
import api from '../utils/api';
import PageSkeleton from '../components/PageSkeleton';
import StatusBadge from '../components/StatusBadge';

/* ─────────────────────────────────────────────
   Progress Ring SVG
   ───────────────────────────────────────────── */
const ProgressRing = ({ pct, size = 80, stroke = 7, colorA = '#ff8c00', colorB = '#ffb347' }) => {
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - (pct / 100) * circ;
  const id = `ring-${colorA.replace('#', '')}`;
  return (
    <svg width={size} height={size}>
      <defs>
        <linearGradient id={id} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={colorA} />
          <stop offset="100%" stopColor={colorB} />
        </linearGradient>
      </defs>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none"
        stroke="#f0f0f0" strokeWidth={stroke} />
      <circle cx={size / 2} cy={size / 2} r={r} fill="none"
        stroke={`url(#${id})`} strokeWidth={stroke}
        strokeLinecap="round"
        strokeDasharray={circ}
        strokeDashoffset={offset}
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
        style={{ transition: 'stroke-dashoffset 0.6s ease' }}
      />
    </svg>
  );
};

/* ─────────────────────────────────────────────
   Duo Task Row (for Duo Deal tasks - Felix only)
   ───────────────────────────────────────────── */
const DuoTaskRow = memo(({ title, completed, onToggle }) => (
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
      cursor: 'pointer',
      boxShadow: '0 2px 12px rgba(0,0,0,0.04)',
      transition: 'all 0.2s',
    }}
  >
    <div style={{ flex: 1, minWidth: 0 }}>
      <span style={{
        fontSize: 14,
        fontWeight: 600,
        color: 'var(--text-dark)',
        wordBreak: 'break-word',
        lineHeight: 1.4,
        padding: '2px 0',
        display: 'block'
      }}>{title}</span>
    </div>

    <div style={{ flexShrink: 0 }}>
      <StatusBadge completed={completed} />
    </div>
  </div>
));

/* ─────────────────────────────────────────────
   Main Page
   ───────────────────────────────────────────── */
const Activity = () => {
  const navigate = useNavigate();
  const [selectedDate, setSelectedDate] = useState(dayjs());
  const [newTitle, setNewTitle] = useState('');
  const [newTime, setNewTime] = useState('');
  const [adding, setAdding] = useState(false);
  const [saved, setSaved] = useState({});
  const [messageApi, contextHolder] = message.useMessage();

  const dateKey = selectedDate.format('YYYY-MM-DD');

  const getLoggedInUser = () => {
    try {
      const data = localStorage.getItem('user_profile');
      if (data) return JSON.parse(data);
    } catch (e) {}
    return null;
  };
  const loggedIn = getLoggedInUser();
  const currentUsername = loggedIn && loggedIn.username ? loggedIn.username : 'Felix';

  const [soloTasks, setSoloTasks] = useState([]);
  const [activeDuels, setActiveDuels] = useState([]);
  const [duoProgressMap, setDuoProgressMap] = useState({});
  const [loading, setLoading] = useState(true);
  const [taskToDelete, setTaskToDelete] = useState(null);
  const [taskToEdit, setTaskToEdit] = useState(null);
  const [editTitle, setEditTitle] = useState('');
  const [editTime, setEditTime] = useState('');
  const [editSaving, setEditSaving] = useState(false);

  const fetchSoloTasks = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get(`/solo-tasks`, { params: { date: dateKey } });
      setSoloTasks(res.data);
    } catch (err) {
      console.error('Failed to load solo tasks:', err);
    } finally {
      setLoading(false);
    }
  }, [dateKey]);

  const fetchActiveDuelsAndProgress = useCallback(async () => {
    try {
      const res = await api.get('/duels/my');
      const activeForDate = res.data.filter(ch => {
        if (ch.status !== 'ACTIVE') return false;
        const startStr = dayjs(ch.startDate).format('YYYY-MM-DD');
        const endStr = dayjs(ch.endDate).format('YYYY-MM-DD');
        const targetStr = selectedDate.format('YYYY-MM-DD');
        return targetStr >= startStr && targetStr <= endStr;
      });
      setActiveDuels(activeForDate);

      const progressPromises = activeForDate.map(d => api.get(`/duels/${d.id}/progress`));
      const progressResponses = await Promise.all(progressPromises);
      const newProgressMap = {};
      progressResponses.forEach((pRes, idx) => {
        const d = activeForDate[idx];
        newProgressMap[d.id] = pRes.data;
      });
      setDuoProgressMap(newProgressMap);
    } catch (err) {
      console.error('Failed to load active duels and progress:', err);
    }
  }, [selectedDate]);

  useEffect(() => {
    fetchSoloTasks();
    fetchActiveDuelsAndProgress();
  }, [fetchSoloTasks, fetchActiveDuelsAndProgress]);

  useEffect(() => {
    window.addEventListener('activity_saved', fetchActiveDuelsAndProgress);
    return () => window.removeEventListener('activity_saved', fetchActiveDuelsAndProgress);
  }, [fetchActiveDuelsAndProgress]);

  const soloTotal = soloTasks.length;
  const soloDone = soloTasks.filter(t => t.isCompleted).length;

  let duoTotal = 0;
  let duoDone = 0;

  activeDuels.forEach(duel => {
    const progressData = duoProgressMap[duel.id];
    (duel.tasks || []).forEach((task) => {
      duoTotal++;
      const isCompleted = !!(progressData &&
                             progressData.dailyProgress &&
                             progressData.dailyProgress[dateKey] &&
                             progressData.dailyProgress[dateKey][currentUsername] &&
                             progressData.dailyProgress[dateKey][currentUsername][task.id]);
      if (isCompleted) duoDone++;
    });
  });

  const total = soloTotal + duoTotal;
  const done = soloDone + duoDone;
  const pct = total === 0 ? 0 : Math.round((done / total) * 100);

  const shiftDate = (days) => {
    setSelectedDate(d => {
      const next = d.add(days, 'day');
      if (next.isBefore(dayjs(), 'day')) {
        setAdding(false);
      }
      return next;
    });
  };
  const isToday = selectedDate.isSame(dayjs(), 'day');
  const isPastDate = selectedDate.isBefore(dayjs(), 'day');

  const toggleSoloTask = useCallback(async (taskId) => {
    try {
      const res = await api.patch(`/solo-tasks/${taskId}/complete`);
      setSoloTasks(prev => prev.map(t => t.id === taskId ? { ...t, isCompleted: res.data.isCompleted } : t));
      setSaved(prev => ({ ...prev, [dateKey]: false }));
    } catch (err) {
      console.error('Failed to toggle solo task:', err);
    }
  }, [dateKey]);

  const deleteSoloTask = useCallback(async (taskId) => {
    try {
      await api.delete(`/solo-tasks/${taskId}`);
      setSoloTasks(prev => prev.filter(t => t.id !== taskId));
      setSaved(prev => ({ ...prev, [dateKey]: false }));
      window.dispatchEvent(new Event('activity_saved'));
    } catch (err) {
      console.error('Failed to delete solo task:', err);
    }
  }, [dateKey]);

  const handleSaveEditTask = async () => {
    if (!taskToEdit || !editTitle.trim()) {
      messageApi.warning('Please enter a habit title.');
      return;
    }
    setEditSaving(true);
    try {
      const res = await api.put(`/solo-tasks/${taskToEdit.id}`, {
        taskName: editTitle.trim(),
        taskTime: editTime.trim() || 'Anytime',
        taskDate: dateKey,
      });
      setSoloTasks(prev => prev.map(t => t.id === taskToEdit.id ? res.data : t));
      setTaskToEdit(null);
      window.dispatchEvent(new Event('activity_saved'));
      messageApi.success('Habit updated!');
    } catch (err) {
      console.error('Failed to update solo task:', err);
      messageApi.error(err.response?.data?.message || 'Failed to update habit');
    } finally {
      setEditSaving(false);
    }
  };

  const addSoloTask = async () => {
    if (isPastDate) {
      messageApi.warning('Cannot assign tasks for past dates.');
      return;
    }
    if (!newTitle.trim()) return;
    const formattedTime = newTime.trim() || 'Anytime';
    try {
      const res = await api.post('/solo-tasks', {
        taskName: newTitle.trim(),
        taskTime: formattedTime,
        taskDate: dateKey
      });
      setSoloTasks(prev => [...prev, res.data]);
      setNewTitle('');
      setNewTime('');
      setAdding(false);
      setSaved(prev => ({ ...prev, [dateKey]: false }));
      window.dispatchEvent(new Event('activity_saved'));
    } catch (err) {
      console.error('Failed to add solo task:', err);
    }
  };

  const toggleLocalDuoProgress = (duelId, taskId, completedState) => {
    setDuoProgressMap(prev => {
      const duelProgress = prev[duelId] ? { ...prev[duelId] } : {};
      const dailyProgress = duelProgress.dailyProgress ? { ...duelProgress.dailyProgress } : {};
      const dayProgress = dailyProgress[dateKey] ? { ...dailyProgress[dateKey] } : {};
      const userProgress = dayProgress[currentUsername] ? { ...dayProgress[currentUsername] } : {};
      
      userProgress[taskId] = completedState;
      dayProgress[currentUsername] = userProgress;
      dailyProgress[dateKey] = dayProgress;
      duelProgress.dailyProgress = dailyProgress;
      
      return {
        ...prev,
        [duelId]: duelProgress
      };
    });
  };

  const handleSave = () => {
    setSaved(prev => ({ ...prev, [dateKey]: true }));
    messageApi.success({ content: 'Activity saved! Redirecting to Home...', duration: 1.5 });
    setTimeout(() => {
      navigate('/');
    }, 1200);
  };

  const dateLabel = isToday
    ? 'Today'
    : selectedDate.isSame(dayjs().subtract(1, 'day'), 'day')
    ? 'Yesterday'
    : selectedDate.format('ddd, DD MMM YYYY');

  return (
    <div className="page-container" style={{ background: 'var(--bg-gray)', minHeight: '100%' }}>
      {contextHolder}

      {/* ── Date Navigator ── */}
      <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          background: 'var(--neu-surface)',
          borderRadius: 20,
          padding: '12px 16px',
          boxShadow: 'var(--neu-shadow-sm)',
          marginBottom: 20,
          border: 'var(--neu-border)'
        }}
      >
        <button className="neu-icon-btn" onClick={() => shiftDate(-1)}>
          <ChevronLeft size={20} color="var(--text-dark)" />
        </button>

        <div style={{ textAlign: 'center' }}>
          <p style={{ margin: 0, fontSize: 18, fontWeight: 700, color: 'var(--text-dark)' }}>{dateLabel}</p>
          <DatePicker
            className="activity-date-picker"
            classNames={{ popup: { root: 'activity-centered-calendar' } }}
            value={selectedDate}
            onChange={(d) => {
              if (d) {
                setSelectedDate(d);
                if (d.isBefore(dayjs(), 'day')) {
                  setAdding(false);
                }
              }
            }}
            format="DD MMM YYYY"
            allowClear={false}
            inputReadOnly
            suffixIcon={<Calendar size={14} color="var(--primary-orange)" />}
          />
        </div>

        <button
          className="neu-icon-btn"
          onClick={() => shiftDate(1)}
          disabled={isToday}
          style={{ opacity: isToday ? 0.3 : 1 }}
        >
          <ChevronRight size={20} color="var(--text-dark)" />
        </button>
      </div>

      {/* ── Progress Card (Combined progress percentage) ── */}
      {loading ? (
        <PageSkeleton variant="activity" />
      ) : (
      <>
      {/* ── SECTION 1: Solo Deal ── */}
      <div style={{ marginBottom: 24 }}>
        <div style={{ padding: '0 4px', marginBottom: 16 }}>
          <div>
            <h4 style={{ margin: 0, fontWeight: 800, fontSize: 'var(--font-size-heading)', color: 'var(--text-dark)' }}>
              Solo Deal
            </h4>
            <p style={{ margin: 0, fontSize: 'var(--font-size-description)', color: 'var(--text-gray)' }}>
              {soloTotal === 0 ? 'No personal habits' : `${soloTotal} habit${soloTotal > 1 ? 's' : ''} planned`}
            </p>
          </div>
        </div>

        {/* Habits List */}
        {soloTasks.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '24px 0' }}>
            <p style={{ margin: 0, color: 'var(--text-gray)', fontSize: 14 }}>
              {isPastDate ? 'No personal habits recorded for this date' : 'No personal habits set for today'}
            </p>
            {!isPastDate && (
              <button
                onClick={() => navigate('/create?mode=solo')}
                style={{ ...saveSmallBtn, marginTop: 12, padding: '8px 20px' }}
              >
                + Add Habit
              </button>
            )}
          </div>
        ) : (
          soloTasks.map(task => (
            <div
              key={task.id}
              style={{
                position: 'relative',
                display: 'flex',
                alignItems: 'center',
                gap: 14,
                background: task.isCompleted ? '#e5ffe5' : '#ffffff',
                border: task.isCompleted ? '1px solid #52c41a' : '1px solid var(--border-gray)',
                borderRadius: 16,
                padding: '22px 16px 14px 16px',
                marginBottom: 10,
                boxShadow: '0 2px 12px rgba(0,0,0,0.04)',
                cursor: 'pointer',
              }}
              onClick={() => toggleSoloTask(task.id)}
            >
              {/* Text */}
              <div style={{ flex: 1, minWidth: 0 }}>
                <span style={{
                  margin: 0, fontSize: 15, fontWeight: 600,
                  color: 'var(--text-dark)',
                  wordBreak: 'break-word',
                  lineHeight: '1.4',
                  padding: '2px 0',
                  display: 'block'
                }}>{task.taskName}</span>
                <p style={{ margin: 0, fontSize: 12, color: 'var(--text-gray)', marginTop: 2 }}>{task.taskTime}</p>
              </div>

              {/* Three-dot Menu (Edit / Delete) */}
              <div
                onClick={e => e.stopPropagation()}
                style={{ position: 'absolute', top: 6, right: 12, zIndex: 2 }}
              >
                <Dropdown
                  trigger={['click']}
                  placement="bottomRight"
                  menu={{
                    items: [
                      {
                        key: 'edit',
                        label: 'Edit',
                        icon: <Pencil size={14} />,
                        onClick: () => {
                          setTaskToEdit(task);
                          setEditTitle(task.taskName || '');
                          setEditTime(task.taskTime || '');
                        },
                      },
                      {
                        key: 'delete',
                        label: 'Delete',
                        danger: true,
                        icon: <Trash2 size={14} />,
                        onClick: () => setTaskToDelete(task),
                      },
                    ],
                  }}
                >
                  <button
                    type="button"
                    aria-label="Habit options"
                    style={{
                      width: 28,
                      height: 22,
                      borderRadius: 8,
                      border: 'none',
                      background: 'transparent',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'pointer',
                    }}
                  >
                    <MoreHorizontal size={18} color="var(--text-gray)" />
                  </button>
                </Dropdown>
              </div>

              {/* Status Badge */}
              <div style={{ flexShrink: 0 }}>
                <StatusBadge completed={task.isCompleted} />
              </div>
            </div>
          ))
        )}
      </div>

      {/* ── SECTION 2: ⚔️ Duo Deal (Vertically stacked, Felix only) ── */}
      <div style={{ marginBottom: 32 }}>
        <div style={{ padding: '0 4px', marginBottom: 16 }}>
          <h4 style={{ margin: 0, fontWeight: 800, fontSize: 'var(--font-size-heading)', color: 'var(--text-dark)' }}>
            Duo Deal
          </h4>
          <p style={{ margin: 0, fontSize: 'var(--font-size-description)', color: 'var(--text-gray)' }}>
            {activeDuels.length === 0 ? 'No active duels' : `${activeDuels.length} active duel${activeDuels.length > 1 ? 's' : ''}`}
          </p>
        </div>

        {activeDuels.length === 0 ? (
          <div style={{
            background: 'white',
            borderRadius: 24,
            padding: '32px 16px',
            textAlign: 'center',
            boxShadow: '0 4px 20px rgba(0,0,0,0.05)',
            border: '1px solid rgba(0,0,0,0.04)'
          }}>
            <div style={{
              width: 54, height: 54, borderRadius: '50%',
              background: 'linear-gradient(135deg, rgba(255,140,0,0.1), rgba(0,123,255,0.1))',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              margin: '0 auto 12px'
            }}>
              <Swords size={24} color="var(--primary-orange)" />
            </div>
            <p style={{ margin: 0, color: 'var(--text-gray)', fontSize: 14 }}>No active duels for today</p>
            <p style={{ margin: '4px 0 0', color: '#bfbfbf', fontSize: 12 }}>Accept challenges from DuoMail to start!</p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {activeDuels.map((duel) => {
              const progressData = duoProgressMap[duel.id];
              const userDoneToday = (duel.tasks || []).filter(t => {
                return !!(progressData &&
                          progressData.dailyProgress &&
                          progressData.dailyProgress[dateKey] &&
                          progressData.dailyProgress[dateKey][currentUsername] &&
                          progressData.dailyProgress[dateKey][currentUsername][t.id]);
              }).length;

              const opponentDisplay = duel.challengerName === currentUsername ? duel.opponentName : duel.challengerName;

              return (
                <div key={duel.id} style={{
                  background: '#fff',
                  borderRadius: 24,
                  padding: '32px 24px',
                  boxShadow: '0 8px 24px rgba(0,0,0,0.04)',
                  border: '1px solid rgba(0,0,0,0.05)',
                }}>
                  {/* Duel Card Header */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
                    <div>
                      {duel.dealName && (
                        <div style={{ fontSize: 16, fontWeight: 800, color: 'var(--text-dark)', marginBottom: 4 }}>
                          {duel.dealName}
                        </div>
                      )}
                      <span style={{ fontSize: 15, fontWeight: 800, color: 'var(--text-dark)', display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span>{currentUsername}</span>
                        <Swords size={18} color="var(--primary-orange)" />
                        <span style={{ color: 'var(--text-dark)' }}>
                          {opponentDisplay}
                        </span>
                      </span>
                    </div>
                    <span style={{
                      fontSize: 11,
                      background: 'var(--neu-surface)',
                      border: 'var(--neu-border)',
                      boxShadow: 'var(--neu-shadow-sm)',
                      color: 'var(--primary-orange)',
                      padding: '8px 12px 5px',
                      borderRadius: 12,
                      fontWeight: 700,
                      letterSpacing: '0.2px',
                      lineHeight: 1,
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}>
                      {Math.max(0, dayjs(duel.endDate).diff(selectedDate, 'day') + 1)} DAYS LEFT
                    </span>
                  </div>

                  {/* Tasks List (Felix/Logged-in User only) */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                    {(duel.tasks || []).map((task, idx) => {
                      const taskName = task.taskName || task.name || task;
                      const taskTime = task.taskTime || task.time || '';
                      const isCompleted = !!(progressData &&
                                             progressData.dailyProgress &&
                                             progressData.dailyProgress[dateKey] &&
                                             progressData.dailyProgress[dateKey][currentUsername] &&
                                             progressData.dailyProgress[dateKey][currentUsername][task.id]);
                      return (
                        <DuoTaskRow
                          key={`user_${idx}`}
                          title={taskName + (taskTime ? ` (${taskTime})` : '')}
                          completed={isCompleted}
                          onToggle={async () => {
                             const currentlyCompleted = isCompleted;
                             const newCompletedState = !currentlyCompleted;
                             
                             toggleLocalDuoProgress(duel.id, task.id, newCompletedState);
                             
                             try {
                               await api.patch(`/duels/tasks/${task.id}/complete`, null, { params: { date: dateKey } });
                               setSaved(prev => ({ ...prev, [dateKey]: false }));
                               window.dispatchEvent(new Event('activity_saved'));
                             } catch (err) {
                               console.error('Failed to toggle duel task:', err);
                               message.error('Failed to toggle task ⚔️');
                               toggleLocalDuoProgress(duel.id, task.id, currentlyCompleted);
                             }
                           }}
                        />
                      );
                    })}
                  </div>

                  {/* Card Footer - Felix Progress comparison */}
                  <div style={{
                    marginTop: 18,
                    paddingTop: 14,
                    borderTop: '1px solid rgba(0,0,0,0.06)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center'
                  }}>
                    <span style={{ fontSize: 12.6, color: 'var(--text-gray)', fontWeight: 600 }}>
                      Your Progress: <strong style={{ color: 'var(--primary-orange)' }}>{userDoneToday}/{duel.tasks.length}</strong> Completed
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ── Save Activity Button ── */}
      <div>
        <button
          onClick={handleSave}
          disabled={saved[dateKey]}
            style={{
              width: '100%',
              padding: '16px',
              border: 'none',
              borderRadius: 20,
              background: saved[dateKey]
                ? 'linear-gradient(135deg, #52c41a, #73d13d)'
                : 'var(--gradient-orange)',
              color: '#fff',
              fontSize: 16,
              fontWeight: 700,
              cursor: saved[dateKey] ? 'default' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 10,
              boxShadow: saved[dateKey]
                ? '0 8px 24px rgba(82,196,26,0.35)'
                : 'var(--neu-shadow-orange)',
              transition: 'all 0.1s ease',
              fontFamily: 'inherit'
            }}
        >
          {saved[dateKey] ? 'Activity Saved!' : 'Save Activity'}
        </button>
      </div>
      </>
      )}

      {/* Edit Habit Modal */}
      <Modal
        title="Edit Habit"
        open={!!taskToEdit}
        onCancel={() => setTaskToEdit(null)}
        onOk={handleSaveEditTask}
        okText="Save"
        cancelText="Cancel"
        confirmLoading={editSaving}
        centered
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 12 }}>
          <div>
            <span style={{ fontSize: 12, fontWeight: 700, color: '#64748b', display: 'block', marginBottom: 6 }}>
              HABIT TITLE
            </span>
            <Input
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              onPressEnter={handleSaveEditTask}
              placeholder="Habit title..."
            />
          </div>
          <div>
            <span style={{ fontSize: 12, fontWeight: 700, color: '#64748b', display: 'block', marginBottom: 6 }}>
              TIME (OPTIONAL)
            </span>
            <Input
              value={editTime}
              onChange={(e) => setEditTime(e.target.value)}
              onPressEnter={handleSaveEditTask}
              placeholder="e.g., 08:00 AM"
            />
          </div>
        </div>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        title="Delete Habit?"
        open={!!taskToDelete}
        onCancel={() => setTaskToDelete(null)}
        onOk={async () => {
          if (taskToDelete) {
            await deleteSoloTask(taskToDelete.id);
            setTaskToDelete(null);
            messageApi.success('Habit deleted!');
          }
        }}
        okText="Delete"
        cancelText="Cancel"
        okButtonProps={{ danger: true }}
        centered
      >
        <p style={{ margin: '8px 0 0', color: 'var(--text-dark)' }}>
          Are you sure you want to delete <strong>{taskToDelete?.taskName}</strong>?
        </p>
      </Modal>
    </div>
  );
};

/* ── Helpers ── */
const Chip = ({ icon, label }) => (
  <div style={{
    display: 'flex', alignItems: 'center', gap: 5,
    background: 'rgba(255,255,255,0.25)', borderRadius: 99,
    padding: '3px 10px', fontSize: 12, fontWeight: 600, color: '#fff'
  }}>
    {icon} {label}
  </div>
);

const arrowBtn = {
  width: 38,
  height: 38,
  borderRadius: 12,
  background: 'var(--neu-surface)',
  border: 'var(--neu-border)',
  boxShadow: 'var(--neu-shadow-sm)',
  color: 'var(--text-dark)',
  cursor: 'pointer',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  transition: 'transform 0.15s ease, box-shadow 0.15s ease',
};


const addBtn = {
  width: 38,
  height: 38,
  borderRadius: 12,
  background: 'var(--neu-surface)',
  border: 'var(--neu-border)',
  boxShadow: 'var(--neu-shadow-sm)',
  color: 'var(--text-dark)',
  cursor: 'pointer',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  transition: 'transform 0.15s ease, box-shadow 0.15s ease',
};

const saveSmallBtn = {
  padding: '8px 16px', borderRadius: 10, border: 'none',
  // Updated gradient matching addBtn for visual consistency
  background: 'linear-gradient(135deg, #ff4e50, #f9d423)',
  color: '#fff', fontWeight: 600, fontSize: 13,
  cursor: 'pointer', fontFamily: 'inherit',
  boxShadow: '0 4px 14px rgba(255,78,80,.35)', transition: 'all 0.1s',
};

const inputStyle = {
  width: '100%', padding: '10px 14px', borderRadius: 12,
  border: '1px solid var(--border-gray)', fontSize: 14,
  fontFamily: 'inherit', outline: 'none',
  background: '#fff', color: 'var(--text-dark)',
  boxSizing: 'border-box',
};

export default Activity;
