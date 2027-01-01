import { useState, useRef, useEffect } from 'react';
import dayjs from 'dayjs';
import { Typography, Input, DatePicker, Button, Space, Avatar, message } from 'antd';
import { Search, Plus, Trash2, Swords, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useLocation } from 'react-router-dom';
import api from '../utils/api';
import ClockTimePicker from '../components/ClockTimePicker';

const { Title, Text } = Typography;

const CreateChallenge = () => {
  const location = useLocation();
  const initialMode = new URLSearchParams(location.search).get('mode') === 'solo' ? 'solo' : 'duo';
  const [createMode, setCreateMode] = useState(initialMode);
  const [soloTitle, setSoloTitle] = useState('');
  const [soloTime, setSoloTime] = useState('');
  const [soloDate, setSoloDate] = useState(dayjs());
  const [soloSubmitting, setSoloSubmitting] = useState(false);

  const [dealName, setDealName] = useState('');
  const [tasks, setTasks] = useState([{ name: '', time: '' }]);
  const [opponent, setOpponent] = useState('');
  const [selectedOpponent, setSelectedOpponent] = useState(null);
  const [selectedOpponentId, setSelectedOpponentId] = useState(null);
  const [selectedOpponentEmail, setSelectedOpponentEmail] = useState(null);
  const [selectedOpponentPhoto, setSelectedOpponentPhoto] = useState(null);
  const [selectedOpponentBio, setSelectedOpponentBio] = useState('');
  const [suggestedUsers, setSuggestedUsers] = useState([]);
  const [startDate, setStartDate] = useState(null);
  const [endDate, setEndDate] = useState(null);
  const [isSending, setIsSending] = useState(false);
  const searchRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (searchRef.current && !searchRef.current.contains(event.target)) {
        setSuggestedUsers([]);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleOpponentInput = async (e) => {
    const val = e.target.value;
    setOpponent(val);
    setSelectedOpponent(null);
    setSelectedOpponentId(null);
    setSelectedOpponentEmail(null);
    setSelectedOpponentPhoto(null);
    setSelectedOpponentBio('');
    if (val.trim().length < 3) { setSuggestedUsers([]); return; }
    try {
      const res = await api.get('/users/search', { params: { username: val.trim() } });
      setSuggestedUsers(res.data || []);
    } catch (err) {
      console.error('User search failed:', err?.response?.status, err?.response?.data || err?.message);
      setSuggestedUsers([]);
    }
  };

  const selectOpponent = (user) => {
    setOpponent(user.username);
    setSelectedOpponent(user.username);
    setSelectedOpponentId(user.id);
    setSelectedOpponentEmail(user.email);
    setSelectedOpponentPhoto(user.profilePhotoUrl);
    setSelectedOpponentBio(user.bio || '');
    setSuggestedUsers([]);
  };

  const addTask = () => setTasks([...tasks, { name: '', time: '' }]);
  const removeTask = (index) => setTasks(tasks.filter((_, i) => i !== index));
  const updateTaskName = (index, value) => {
    const newTasks = [...tasks];
    newTasks[index] = { ...newTasks[index], name: value };
    setTasks(newTasks);
  };
  const updateTaskTime = (index, value) => {
    const newTasks = [...tasks];
    newTasks[index] = { ...newTasks[index], time: value };
    setTasks(newTasks);
  };

  const disablePastDates = (current) => Boolean(current && current.isBefore(dayjs().startOf('day')));

  const disableEndDates = (current) => {
    const minDate = startDate ? startDate.startOf('day') : dayjs().startOf('day');
    return Boolean(current && current.isBefore(minDate, 'day'));
  };

  const handleStartDateChange = (date) => {
    setStartDate(date);
    if (date && endDate && date.isAfter(endDate, 'day')) {
      setEndDate(null);
    }
  };

  const handleCreate = async () => {
    const todayStart = dayjs().startOf('day');
    if (!dealName.trim()) { message.warning('Please enter a deal name.'); return; }
    if (!selectedOpponent) { message.warning('Please select an opponent first.'); return; }
    if (!startDate) { message.warning('Please select a start date.'); return; }
    if (startDate.isBefore(todayStart, 'day')) { message.warning('Start date cannot be in the past.'); return; }
    if (!endDate) { message.warning('Please select an end date.'); return; }
    if (endDate.isBefore(todayStart, 'day')) { message.warning('End date cannot be in the past.'); return; }
    if (startDate.isAfter(endDate, 'day')) { message.warning('Start date must be before or equal to end date.'); return; }
    if (tasks.filter(t => !t.name.trim()).length > 0) { message.warning('Please fill in all task names.'); return; }

    setIsSending(true);
    try {
      const res = await api.post('/duels', {
        dealName: dealName.trim(),
        opponentId: selectedOpponentId,
        opponentUsernameOrEmail: selectedOpponent,
        startDate: startDate.format('YYYY-MM-DD'),
        endDate: endDate.format('YYYY-MM-DD'),
        tasks: tasks.map(t => ({ taskName: t.name.trim(), taskTime: t.time.trim() || 'Anytime' }))
      });

      message.success('Challenge Sent! 🎯 Email delivered to opponent.');
      setDealName('');
      setTasks([{ name: '', time: '' }]);
      setOpponent('');
      setSelectedOpponent(null);
      setSelectedOpponentId(null);
      setSelectedOpponentEmail(null);
      setSelectedOpponentPhoto(null);
      setSelectedOpponentBio('');
      setStartDate(null);
      setEndDate(null);
    } catch (error) {
      message.error(error.response?.data?.message || 'Failed to create challenge');
    } finally {
      setIsSending(false);
    }
  };

  const handleCreateSoloHabit = async () => {
    if (!soloTitle.trim()) {
      message.warning('Please enter a habit title.');
      return;
    }
    if (!soloDate || soloDate.isBefore(dayjs(), 'day')) {
      message.warning('Cannot assign tasks for past dates.');
      return;
    }
    setSoloSubmitting(true);
    try {
      await api.post('/solo-tasks', {
        taskName: soloTitle.trim(),
        taskTime: soloTime.trim() || 'Anytime',
        taskDate: soloDate.format('YYYY-MM-DD'),
      });
      message.success('Solo habit added!');
      setSoloTitle('');
      setSoloTime('');
      window.dispatchEvent(new Event('activity_saved'));
    } catch (err) {
      console.error('Failed to add solo task:', err);
      message.error(err.response?.data?.message || 'Failed to add solo habit');
    } finally {
      setSoloSubmitting(false);
    }
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { staggerChildren: 0.1 } }
  };
  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0 }
  };

  return (
    <motion.div
      initial="hidden"
      animate="visible"
      variants={containerVariants}
      className="page-container"
      style={{ background: 'var(--bg-gray)', paddingBottom: '100px' }}
    >
      {/* Mode Switcher: Solo Deal | Duo Deal */}
      <motion.div
        variants={itemVariants}
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: '10px',
          padding: '6px',
          marginBottom: '20px',
          borderRadius: 'var(--radius-lg)',
          background: 'var(--neu-surface)',
          border: 'var(--neu-border)',
          boxShadow: 'var(--neu-shadow-sm)',
        }}
      >
        {[
          { key: 'solo', label: 'Solo Deal' },
          { key: 'duo', label: 'Duo Deal' },
        ].map((tab) => {
          const active = createMode === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setCreateMode(tab.key)}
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
                  layoutId="create-mode-pill"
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
      </motion.div>

      {createMode === 'solo' ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {/* Habit Title */}
          <motion.div
            variants={itemVariants}
            style={{
              background: 'var(--neu-surface)',
              borderRadius: 'var(--radius-lg)',
              boxShadow: 'var(--neu-shadow)',
              border: 'var(--neu-border)',
              padding: '20px',
            }}
          >
            <Text strong style={{ fontSize: '15px', display: 'block', marginBottom: '12px', color: '#1e293b' }}>
              Habit Title
            </Text>
            <Input
              value={soloTitle}
              onChange={(e) => setSoloTitle(e.target.value)}
              onPressEnter={handleCreateSoloHabit}
              placeholder="e.g., Morning Run 5km"
              style={{
                borderRadius: '14px',
                padding: '10px 14px',
                background: '#f8fafc',
                border: '1px solid rgba(203, 213, 225, 0.5)',
                boxShadow: 'var(--neu-inset)',
                fontSize: '14px',
                fontWeight: 500,
              }}
            />
          </motion.div>

          {/* Time (Optional) */}
          <motion.div
            variants={itemVariants}
            style={{
              background: 'var(--neu-surface)',
              borderRadius: 'var(--radius-lg)',
              boxShadow: 'var(--neu-shadow)',
              border: 'var(--neu-border)',
              padding: '20px',
            }}
          >
            <Text strong style={{ fontSize: '15px', display: 'block', marginBottom: '12px', color: '#1e293b' }}>
              Time (Optional)
            </Text>
            <ClockTimePicker
              value={soloTime}
              onChange={setSoloTime}
              placeholder="Select time (optional)"
            />
          </motion.div>

          {/* Date */}
          <motion.div
            variants={itemVariants}
            style={{
              background: 'var(--neu-surface)',
              borderRadius: 'var(--radius-lg)',
              boxShadow: 'var(--neu-shadow)',
              border: 'var(--neu-border)',
              padding: '20px',
            }}
          >
            <Text strong style={{ fontSize: '15px', display: 'block', marginBottom: '12px', color: '#1e293b' }}>
              Date
            </Text>
            <DatePicker
              value={soloDate}
              onChange={(d) => d && setSoloDate(d)}
              disabledDate={disablePastDates}
              format="DD MMM YYYY"
              allowClear={false}
              inputReadOnly
              style={{ width: '100%', height: '46px' }}
            />
          </motion.div>

          {/* Add Solo Habit Button */}
          <motion.div variants={itemVariants}>
            <Button
              type="primary"
              block
              loading={soloSubmitting}
              onClick={handleCreateSoloHabit}
              icon={<Plus size={18} />}
              style={{ height: '52px', fontSize: '16px', fontWeight: 700, borderRadius: '12px' }}
            >
              Add Solo Habit
            </Button>
          </motion.div>
        </div>
      ) : (
        <>
      {/* Header */}
      <motion.div variants={itemVariants} style={{ marginBottom: '28px' }}>
        <div style={{
          display: 'flex', alignItems: 'center', gap: '14px',
          background: 'var(--gradient-blue)',
          borderRadius: '16px', padding: '20px', color: 'white',
          boxShadow: '0 8px 24px rgba(0, 123, 255, 0.25)'
        }}>
          <Swords size={42} style={{ flexShrink: 0 }} />
          <div>
            <Title level={4} style={{ color: 'white', margin: 0, fontWeight: 800 }}>New Duel</Title>
            <Text style={{ color: 'rgba(255,255,255,0.85)', fontSize: 'var(--font-size-description)' }}>Challenge a friend to a habit battle</Text>
          </div>
        </div>
      </motion.div>

      {/* Deal Name */}
      <motion.div
        variants={itemVariants}
        style={{
          background: 'var(--neu-surface)',
          borderRadius: 'var(--radius-lg)',
          boxShadow: 'var(--neu-shadow)',
          border: 'var(--neu-border)',
          padding: '20px',
          marginBottom: '24px',
        }}
      >
        <Text strong style={{ fontSize: '15px', display: 'block', marginBottom: '12px', color: '#1e293b' }}>
          Deal Name
        </Text>
        <Input
          placeholder="e.g. 30-Day Fitness Sprint"
          value={dealName}
          onChange={(e) => setDealName(e.target.value)}
          maxLength={80}
          style={{
            borderRadius: '14px',
            padding: '10px 14px',
            background: '#f8fafc',
            border: '1px solid rgba(203, 213, 225, 0.5)',
            boxShadow: 'var(--neu-inset)',
            fontSize: '14px',
            fontWeight: 500,
          }}
        />
      </motion.div>

      {/* Find Opponent — NO modern-card class, overflow visible */}
      <motion.div
        variants={itemVariants}
        style={{
          background: 'var(--neu-surface)',
          borderRadius: 'var(--radius-lg)',
          boxShadow: 'var(--neu-shadow)',
          border: 'var(--neu-border)',
          padding: '20px',
          marginBottom: '16px',
          overflow: 'visible',  /* CRITICAL — allows dropdown to float */
          position: 'relative',
          zIndex: 100
        }}
      >
        <Text strong style={{ fontSize: '15px', display: 'block', marginBottom: '12px', color: '#1e293b' }}>
          Find Opponent
        </Text>

        {/* Search wrapper — relative so dropdown anchors here */}
        <div ref={searchRef} style={{ position: 'relative' }}>
          <Input
            prefix={<Search size={16} color="var(--primary-orange)" />}
            placeholder="Type username to search..."
            value={opponent}
            onChange={handleOpponentInput}
            style={{ borderRadius: '10px', height: '44px', border: '1.5px solid #e2e8f0' }}
          />

          {/* Dropdown — absolute, floats OVER everything below */}
          {suggestedUsers.length > 0 && (
            <div style={{
              position: 'absolute',
              top: 'calc(100% + 4px)',
              left: 0,
              right: 0,
              zIndex: 99999,
              background: 'white',
              borderRadius: '12px',
              boxShadow: '0 8px 24px rgba(0,0,0,0.15)',
              border: '1.5px solid #E8820C',
              overflow: 'hidden'
            }}>
              {suggestedUsers.map(u => (
                <div
                  key={u.id}
                  onClick={() => selectOpponent(u)}
                  style={{
                    display: 'flex', alignItems: 'center', gap: '12px',
                    padding: '10px 14px', cursor: 'pointer', transition: 'background 0.2s'
                  }}
                  onMouseEnter={e => e.currentTarget.style.background = 'rgba(249,115,22,0.05)'}
                  onMouseLeave={e => e.currentTarget.style.background = 'white'}
                >
                  <Avatar
                    size={36}
                    src={u.profilePhotoUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${u.username}`}
                  />
                  <Text style={{ fontSize: '14px', fontWeight: 600, color: '#1e293b' }}>{u.username}</Text>
                  <span style={{
                    marginLeft: 'auto', padding: '3px 10px', borderRadius: '20px',
                    background: 'rgba(249,115,22,0.08)', color: 'var(--primary-orange)',
                    fontSize: '11px', fontWeight: 700
                  }}>
                    @{u.username.toLowerCase()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Selected Opponent Badge */}
        <AnimatePresence>
          {selectedOpponent && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              style={{
                display: 'flex', alignItems: 'center', gap: '12px', marginTop: '12px',
                background: 'var(--neu-surface)',
                border: 'var(--neu-border)',
                boxShadow: 'var(--neu-shadow-sm)',
                borderRadius: '16px', padding: '12px 16px'
              }}
            >
              <Avatar
                size={40}
                src={selectedOpponentPhoto || `https://api.dicebear.com/7.x/avataaars/svg?seed=${selectedOpponent}`}
              />
              <div style={{ flex: 1 }}>
                <Text strong style={{ display: 'block' }}>{selectedOpponent}</Text>
                <Text type="secondary" style={{ fontSize: '12px' }}>{selectedOpponentBio || 'No bio yet'}</Text>
              </div>
              <span style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                lineHeight: 1,
                fontSize: '10px',
                background: '#f97316',
                color: 'white',
                padding: '5px 10px 3px',
                borderRadius: '10px',
                fontWeight: 800,
              }}>
                OPPONENT
              </span>
              <button
                type="button"
                className="neu-icon-btn"
                aria-label="Clear selected opponent"
                onClick={() => { setOpponent(''); setSelectedOpponent(null); setSelectedOpponentId(null); setSelectedOpponentPhoto(null); setSelectedOpponentBio(''); }}
              >
                <X size={16} color="var(--text-dark)" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      {/* Duration — overflow visible so calendar popups align cleanly */}
      <motion.div
        variants={itemVariants}
        style={{
          background: 'var(--neu-surface)',
          borderRadius: 'var(--radius-lg)',
          boxShadow: 'var(--neu-shadow)',
          border: 'var(--neu-border)',
          padding: '20px',
          marginBottom: '16px',
          overflow: 'visible',
          position: 'relative',
          zIndex: 50
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
          <Text strong style={{ fontSize: '15px', color: '#1e293b' }}>
            Duration
          </Text>
          {startDate && endDate && (() => {
            const days = endDate.startOf('day').diff(startDate.startOf('day'), 'day') + 1;
            return (
              <span style={{
                padding: '2px 10px',
                borderRadius: '12px',
                background: 'rgba(255, 140, 0, 0.1)',
                color: 'var(--primary-orange)',
                fontSize: '12px',
                fontWeight: 700
              }}>
                {days} {days === 1 ? 'day' : 'days'}
              </span>
            );
          })()}
        </div>
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
          gap: '12px'
        }}>
          <div style={{ position: 'relative' }}>
            <Text style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: '#64748b', marginBottom: '6px', letterSpacing: '0.4px' }}>
              START DATE
            </Text>
            <DatePicker
              value={startDate}
              onChange={handleStartDateChange}
              disabledDate={disablePastDates}
              placeholder="Select start date"
              format="DD MMM YYYY"
              placement="bottomLeft"
              style={{ width: '100%', borderRadius: '10px', height: '44px', border: '1.5px solid #e2e8f0' }}
            />
          </div>
          <div style={{ position: 'relative' }}>
            <Text style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: '#64748b', marginBottom: '6px', letterSpacing: '0.4px' }}>
              END DATE
            </Text>
            <DatePicker
              value={endDate}
              onChange={(date) => setEndDate(date)}
              disabledDate={disableEndDates}
              placeholder="Select end date"
              format="DD MMM YYYY"
              placement="bottomRight"
              style={{ width: '100%', borderRadius: '10px', height: '44px', border: '1.5px solid #e2e8f0' }}
            />
          </div>
        </div>
      </motion.div>

      {/* Daily Tasks */}
      <motion.div variants={itemVariants} className="modern-card" style={{ padding: '20px', marginBottom: '24px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <Text strong style={{ fontSize: '15px', color: '#1e293b' }}>
            Daily Tasks
          </Text>
          <Button type="text" icon={<Plus size={15} />} onClick={addTask} style={{ color: 'var(--primary-orange)', fontWeight: 700 }}>
            Add Task
          </Button>
        </div>
        <Space direction="vertical" style={{ width: '100%' }}>
          <AnimatePresence>
            {tasks.map((task, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                style={{ display: 'flex', gap: '8px', alignItems: 'center' }}
              >
                <div style={{
                  width: '28px', height: '28px', borderRadius: '50%', flexShrink: 0,
                  background: 'var(--gradient-orange)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  color: 'white', fontWeight: 700, fontSize: '12px'
                }}>
                  {index + 1}
                </div>
                <div style={{ display: 'flex', gap: '8px', flex: 1 }}>
                  <Input
                    placeholder="Task name (required)"
                    value={task.name}
                    onChange={(e) => updateTaskName(index, e.target.value)}
                    style={{ borderRadius: '10px', flex: 1.4, height: '42px' }}
                  />
                  <ClockTimePicker
                    value={task.time}
                    onChange={(val) => updateTaskTime(index, val)}
                    placeholder="Time"
                    style={{ flex: 1, minHeight: 42, padding: '8px 10px', borderRadius: '10px' }}
                  />
                </div>
                {tasks.length > 1 && (
                  <Button type="text" danger icon={<Trash2 size={16} />} onClick={() => removeTask(index)} />
                )}
              </motion.div>
            ))}
          </AnimatePresence>
        </Space>
      </motion.div>

      {/* Send Button */}
      <motion.div variants={itemVariants}>
        <button
          type="button"
          onClick={handleCreate}
          disabled={isSending}
          style={{
            width: '100%',
            background: 'var(--gradient-orange)',
            border: 'none', color: '#ffffff', fontWeight: 700,
            borderRadius: '12px', height: '52px', fontSize: '16px',
            boxShadow: 'var(--neu-shadow-orange)',
            cursor: isSending ? 'default' : 'pointer',
            opacity: isSending ? 0.75 : 1,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontFamily: 'inherit',
          }}
        >
          {isSending ? 'Sending...' : 'Send Challenge'}
        </button>
      </motion.div>
        </>
      )}
    </motion.div>
  );
};

export default CreateChallenge;
