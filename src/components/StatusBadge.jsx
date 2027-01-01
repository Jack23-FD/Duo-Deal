const StatusBadge = ({ completed }) => (
  <div
    style={{
      padding: '6px 12px',
      borderRadius: 12,
      fontSize: 12,
      fontWeight: 800,
      textTransform: 'uppercase',
      letterSpacing: '0.5px',
      background: completed ? '#52c41a' : '#ff4d4f',
      color: '#fff',
      border: `1.5px solid ${completed ? '#52c41a' : '#ff4d4f'}`,
      textAlign: 'center',
      minWidth: '100px',
      boxShadow: completed ? '0 2px 8px rgba(82,196,26,0.15)' : '0 2px 8px rgba(255,77,79,0.15)',
      transition: 'all 0.2s ease',
    }}
  >
    {completed ? 'Completed' : 'Incomplete'}
  </div>
);

export default StatusBadge;
