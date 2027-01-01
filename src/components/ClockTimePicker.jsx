import { useState } from 'react';
import { Modal } from 'antd';
import { Clock, X } from 'lucide-react';

const HOURS = [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
const MINUTES = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55];
const DIAL_SIZE = 228;
const DIAL_RADIUS = 86;

const parseTimeString = (val) => {
  if (!val || typeof val !== 'string') return { hour: 8, minute: 0, period: 'AM' };
  const match = val.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!match) return { hour: 8, minute: 0, period: 'AM' };
  const h = Math.min(12, Math.max(1, parseInt(match[1], 10)));
  const m = Math.min(59, Math.max(0, parseInt(match[2], 10)));
  const p = match[3].toUpperCase() === 'PM' ? 'PM' : 'AM';
  return { hour: h, minute: m, period: p };
};

const formatTime = (hour, minute, period) =>
  `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')} ${period}`;

const ClockTimePicker = ({
  value,
  onChange,
  placeholder = 'Select time (optional)',
  style = {},
}) => {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState('hour');
  const [hour, setHour] = useState(8);
  const [minute, setMinute] = useState(0);
  const [period, setPeriod] = useState('AM');

  const handleOpen = () => {
    const parsed = parseTimeString(value);
    setHour(parsed.hour);
    setMinute(parsed.minute);
    setPeriod(parsed.period);
    setMode('hour');
    setOpen(true);
  };

  const handleApply = () => {
    onChange?.(formatTime(hour, minute, period));
    setOpen(false);
  };

  const handleClear = (e) => {
    e.stopPropagation();
    onChange?.('');
  };

  const activeValue = mode === 'hour' ? hour : minute;
  const angleDeg = mode === 'hour' ? (hour % 12) * 30 : minute * 6;
  const angleRad = ((angleDeg - 90) * Math.PI) / 180;
  const handLength = DIAL_RADIUS;
  const handX = DIAL_SIZE / 2 + Math.cos(angleRad) * handLength;
  const handY = DIAL_SIZE / 2 + Math.sin(angleRad) * handLength;

  const dialItems = mode === 'hour' ? HOURS : MINUTES;

  return (
    <>
      <div
        role="button"
        tabIndex={0}
        onClick={handleOpen}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            handleOpen();
          }
        }}
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 8,
          borderRadius: '14px',
          padding: '10px 14px',
          background: '#f8fafc',
          border: '1px solid rgba(203, 213, 225, 0.5)',
          boxShadow: 'var(--neu-inset)',
          cursor: 'pointer',
          minHeight: 46,
          width: '100%',
          boxSizing: 'border-box',
          ...style,
        }}
      >
        <span
          style={{
            fontSize: 14,
            fontWeight: 500,
            color: value ? 'var(--text-dark)' : '#595959',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
        >
          {value || placeholder}
        </span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
          {value && (
            <span
              role="button"
              aria-label="Clear time"
              onClick={handleClear}
              style={{
                width: 18,
                height: 18,
                borderRadius: '50%',
                background: '#e2e8f0',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <X size={12} color="#475569" />
            </span>
          )}
          <Clock size={16} color="#595959" />
        </span>
      </div>

      <Modal
        title="Select Time"
        open={open}
        onCancel={() => setOpen(false)}
        onOk={handleApply}
        okText="Set Time"
        okButtonProps={{ style: { background: 'var(--primary-orange)', border: 'none' } }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '10px 0 6px' }}>
          {/* Digital Readout + AM/PM Toggle */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 18 }}>
            <button
              type="button"
              onClick={() => setMode('hour')}
              style={{
                padding: '8px 14px',
                borderRadius: 12,
                border: mode === 'hour' ? '1.5px solid var(--primary-orange)' : 'var(--neu-border)',
                background: mode === 'hour' ? 'rgba(255, 140, 0, 0.12)' : 'var(--neu-surface)',
                boxShadow: mode === 'hour' ? 'var(--neu-inset)' : 'var(--neu-shadow-sm)',
                color: mode === 'hour' ? 'var(--primary-orange)' : 'var(--text-dark)',
                fontSize: 24,
                fontWeight: 800,
                fontFamily: 'system-ui, -apple-system, sans-serif',
                cursor: 'pointer',
              }}
            >
              {String(hour).padStart(2, '0')}
            </button>
            <span style={{ fontSize: 24, fontWeight: 800, color: 'var(--text-dark)' }}>:</span>
            <button
              type="button"
              onClick={() => setMode('minute')}
              style={{
                padding: '8px 14px',
                borderRadius: 12,
                border: mode === 'minute' ? '1.5px solid var(--primary-orange)' : 'var(--neu-border)',
                background: mode === 'minute' ? 'rgba(255, 140, 0, 0.12)' : 'var(--neu-surface)',
                boxShadow: mode === 'minute' ? 'var(--neu-inset)' : 'var(--neu-shadow-sm)',
                color: mode === 'minute' ? 'var(--primary-orange)' : 'var(--text-dark)',
                fontSize: 24,
                fontWeight: 800,
                fontFamily: 'system-ui, -apple-system, sans-serif',
                cursor: 'pointer',
              }}
            >
              {String(minute).padStart(2, '0')}
            </button>

            {/* AM / PM Switcher */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 7, marginLeft: 4 }}>
              {['AM', 'PM'].map((p) => {
                const active = period === p;
                return (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPeriod(p)}
                    style={{
                      padding: '5px 14px',
                      borderRadius: 11,
                      border: 'none',
                      background: active ? 'var(--gradient-orange)' : 'var(--neu-surface)',
                      color: active ? '#ffffff' : 'var(--text-dark)',
                      boxShadow: 'var(--neu-shadow-sm)',
                      fontWeight: 800,
                      fontSize: 14,
                      cursor: 'pointer',
                      fontFamily: 'system-ui, -apple-system, sans-serif',
                    }}
                  >
                    {p}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Analog Clock Face */}
          <div
            style={{
              width: DIAL_SIZE,
              height: DIAL_SIZE,
              borderRadius: '50%',
              background: 'var(--neu-surface)',
              border: 'var(--neu-border)',
              boxShadow: 'var(--neu-inset)',
              position: 'relative',
              userSelect: 'none',
            }}
          >
            {/* Clock Hand SVG */}
            <svg
              width={DIAL_SIZE}
              height={DIAL_SIZE}
              style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
            >
              <line
                x1={DIAL_SIZE / 2}
                y1={DIAL_SIZE / 2}
                x2={handX}
                y2={handY}
                stroke="#ff8c00"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
              <circle cx={DIAL_SIZE / 2} cy={DIAL_SIZE / 2} r="4.5" fill="#ff8c00" />
            </svg>

            {/* Dial Numbers */}
            {dialItems.map((num, idx) => {
              const deg = idx * 30;
              const rad = ((deg - 90) * Math.PI) / 180;
              const x = DIAL_SIZE / 2 + Math.cos(rad) * DIAL_RADIUS;
              const y = DIAL_SIZE / 2 + Math.sin(rad) * DIAL_RADIUS;
              const isSelected = activeValue === num;
              return (
                <button
                  key={num}
                  type="button"
                  onClick={() => {
                    if (mode === 'hour') {
                      setHour(num);
                      setMode('minute');
                    } else {
                      setMinute(num);
                    }
                  }}
                  style={{
                    position: 'absolute',
                    left: x,
                    top: y,
                    transform: 'translate(-50%, -50%)',
                    width: 34,
                    height: 34,
                    borderRadius: '50%',
                    border: 'none',
                    background: isSelected ? 'var(--primary-orange)' : 'transparent',
                    color: isSelected ? '#ffffff' : 'var(--text-dark)',
                    fontWeight: isSelected ? 800 : 600,
                    fontSize: 13,
                    fontFamily: 'system-ui, -apple-system, sans-serif',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    transition: 'background 0.15s ease, color 0.15s ease',
                  }}
                >
                  {mode === 'minute' ? String(num).padStart(2, '0') : num}
                </button>
              );
            })}
          </div>
        </div>
      </Modal>
    </>
  );
};

export default ClockTimePicker;
