import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, X, Clock, Swords } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import api from '../utils/api';

const SEARCH_HISTORY_KEY = 'duo_deals_search_history';

const readSearchHistory = () => {
  try {
    const raw = localStorage.getItem(SEARCH_HISTORY_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const SearchDrawer = ({ open, onClose }) => {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [myDuels, setMyDuels] = useState([]);
  const [dealResults, setDealResults] = useState([]);
  const [recentSearches, setRecentSearches] = useState(readSearchHistory);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef(null);
  const debounceRef = useRef(null);

  const saveSearchTerm = (term) => {
    const clean = term.trim();
    if (!clean) return;
    const next = [clean, ...recentSearches.filter(t => t.toLowerCase() !== clean.toLowerCase())].slice(0, 6);
    setRecentSearches(next);
    try {
      localStorage.setItem(SEARCH_HISTORY_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  };

  const clearHistory = () => {
    setRecentSearches([]);
    try {
      localStorage.removeItem(SEARCH_HISTORY_KEY);
    } catch {
      // Ignore storage errors
    }
  };

  // Focus input and load user's deals when drawer opens
  useEffect(() => {
    if (open) {
      setRecentSearches(readSearchHistory());
      api.get('/duels/my').then(res => setMyDuels(res.data || [])).catch(() => setMyDuels([]));
      setTimeout(() => inputRef.current?.focus(), 300);
    } else {
      setQuery('');
      setResults([]);
      setDealResults([]);
    }
  }, [open]);

  const handleSearch = (val) => {
    setQuery(val);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    const trimmed = val.trim();
    if (trimmed.length < 2) {
      setResults([]);
      setDealResults([]);
      return;
    }
    const lower = trimmed.toLowerCase();
    const matchedDeals = myDuels.filter(d =>
      (d.dealName && d.dealName.toLowerCase().includes(lower)) ||
      (d.challengerUsername && d.challengerUsername.toLowerCase().includes(lower)) ||
      (d.opponentUsername && d.opponentUsername.toLowerCase().includes(lower))
    );
    setDealResults(matchedDeals);

    debounceRef.current = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await api.get('/users/search', { params: { username: trimmed } });
        setResults(res.data || []);
      } catch (err) {
        console.error('Search failed:', err);
        setResults([]);
      } finally {
        setLoading(false);
      }
    }, 300);
  };

  return (
    <AnimatePresence>
      {open && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            style={{
              position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.35)',
              zIndex: 1000, backdropFilter: 'blur(4px)'
            }}
          />

          {/* Drawer */}
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ type: 'spring', stiffness: 300, damping: 28 }}
            style={{
              position: 'absolute', top: 0, left: 0, right: 0,
              background: 'white', zIndex: 1001,
              borderRadius: '0 0 24px 24px',
              boxShadow: '0 8px 32px rgba(0,0,0,0.12)',
              padding: '16px 16px 24px',
              minHeight: '420px',
              maxHeight: '78vh',
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            {/* Search Input Row */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <div style={{
                flex: 1, display: 'flex', alignItems: 'center', gap: '10px',
                background: '#f8fafc', borderRadius: '14px', padding: '10px 14px',
                border: '1.5px solid #e2e8f0'
              }}>
                <Search size={18} color="#ff8c00" />
                <input
                  ref={inputRef}
                  value={query}
                  onChange={e => handleSearch(e.target.value)}
                  placeholder="Search deals or users..."
                  style={{
                    border: 'none', outline: 'none', background: 'transparent',
                    flex: 1, fontSize: '15px', fontWeight: 500,
                    color: '#0f172a', fontFamily: 'inherit'
                  }}
                />
                {query.length > 0 && (
                  <button
                    onClick={() => { setQuery(''); setResults([]); inputRef.current?.focus(); }}
                    style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0, lineHeight: 1 }}
                  >
                    <X size={16} color="#94a3b8" />
                  </button>
                )}
              </div>
              <button
                onClick={onClose}
                style={{
                  background: '#f1f5f9', border: 'none', borderRadius: '12px',
                  padding: '10px 14px', cursor: 'pointer', fontWeight: 700,
                  color: '#475569', fontSize: '14px', fontFamily: 'inherit'
                }}
              >
                Cancel
              </button>
            </div>

            {/* Results */}
            <AnimatePresence>
              {loading && (
                <motion.div
                  initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                  style={{ textAlign: 'center', padding: '20px', color: '#94a3b8', fontSize: '14px' }}
                >
                  Searching...
                </motion.div>
              )}

              {!loading && query.length >= 2 && results.length === 0 && dealResults.length === 0 && (
                <motion.div
                  initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                  style={{
                    flex: 1,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    textAlign: 'center',
                    padding: '24px 16px',
                  }}
                >
                  <img
                    src="/search-not-found.jpg"
                    alt="No users found"
                    style={{
                      width: '220px',
                      maxWidth: '100%',
                      height: 'auto',
                      display: 'block',
                      margin: '0 auto 12px',
                      mixBlendMode: 'multiply',
                    }}
                  />
                  <p style={{ margin: 0, color: '#64748b', fontWeight: 600, fontSize: '15px' }}>
                    No users found for &ldquo;<span style={{ color: '#ff8c00' }}>{query}</span>&rdquo;
                  </p>
                </motion.div>
              )}

              {!loading && dealResults.length > 0 && (
                <motion.div
                  initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}
                  style={{ marginTop: '12px', display: 'flex', flexDirection: 'column', gap: '4px' }}
                >
                  <div style={{ fontSize: '11px', fontWeight: 700, color: '#94a3b8', padding: '0 8px', textTransform: 'uppercase' }}>
                    Deals
                  </div>
                  {dealResults.map((duel) => (
                    <div
                      key={duel.id}
                      onClick={() => {
                        saveSearchTerm(duel.dealName || query);
                        onClose();
                        navigate('/challenges');
                      }}
                      style={{
                        display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px',
                        padding: '10px 12px', borderRadius: '14px',
                        cursor: 'pointer', transition: 'background 0.15s'
                      }}
                      onMouseEnter={e => e.currentTarget.style.background = '#eff6ff'}
                      onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                        <div style={{
                          width: 36, height: 36, borderRadius: '10px',
                          background: 'var(--gradient-blue)',
                          display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0
                        }}>
                          <Swords size={18} color="#fff" />
                        </div>
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontWeight: 700, fontSize: '14px', color: '#0f172a', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {duel.dealName || `${duel.challengerUsername} vs ${duel.opponentUsername}`}
                          </div>
                          <div style={{ fontSize: '12px', color: '#64748b' }}>
                            {duel.challengerUsername} vs {duel.opponentUsername}
                          </div>
                        </div>
                      </div>
                      <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--secondary-blue)', textTransform: 'uppercase' }}>
                        {duel.status}
                      </span>
                    </div>
                  ))}
                </motion.div>
              )}

              {!loading && results.length > 0 && (
                <motion.div
                  initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}
                  style={{ marginTop: '12px', display: 'flex', flexDirection: 'column', gap: '4px' }}
                >
                  {results.map((user, i) => (
                    <motion.div
                      key={user.id}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.04 }}
                      onClick={() => saveSearchTerm(user.username)}
                      style={{
                        display: 'flex', alignItems: 'center', gap: '12px',
                        padding: '10px 12px', borderRadius: '14px',
                        cursor: 'pointer', transition: 'background 0.15s'
                      }}
                      onMouseEnter={e => e.currentTarget.style.background = '#fff7ed'}
                      onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                    >
                      {/* Avatar */}
                      <div style={{
                        width: 44, height: 44, borderRadius: '50%', overflow: 'hidden',
                        background: 'linear-gradient(135deg, #ff8c00, #007bff)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        flexShrink: 0, border: '2px solid #fff7ed'
                      }}>
                        {user.profilePhotoUrl ? (
                          <img src={user.profilePhotoUrl} alt={user.username}
                            style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        ) : (
                          <span style={{ color: 'white', fontWeight: 800, fontSize: '16px', fontFamily: 'Arial' }}>
                            {user.username?.[0]?.toUpperCase()}
                          </span>
                        )}
                      </div>

                      {/* Name & stats */}
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontWeight: 700, fontSize: '14px', color: '#0f172a' }}>
                          {user.username}
                        </div>
                        <div style={{ fontSize: '12px', color: '#94a3b8', marginTop: '2px' }}>
                          🔥 {user.streakDays || 0} day streak &nbsp;·&nbsp; ⚡ {user.totalXp || 0} XP
                        </div>
                      </div>

                      {/* Tag */}
                      <div style={{
                        background: 'linear-gradient(135deg, rgba(255,140,0,0.1), rgba(0,123,255,0.1))',
                        color: '#ff8c00', fontSize: '11px', fontWeight: 700,
                        padding: '4px 10px', borderRadius: '99px'
                      }}>
                        @{user.username.toLowerCase()}
                      </div>
                    </motion.div>
                  ))}
                </motion.div>
              )}

              {!query && (
                <motion.div
                  initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                  style={{
                    flex: 1,
                    display: 'flex',
                    flexDirection: 'column',
                    padding: '16px 8px',
                  }}
                >
                  {recentSearches.length > 0 && (
                    <div style={{ marginBottom: '16px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', padding: '0 4px' }}>
                        <span style={{ fontSize: '11px', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase' }}>
                          Recent Searches
                        </span>
                        <button
                          type="button"
                          onClick={clearHistory}
                          style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '12px', fontWeight: 600, color: '#ff8c00', fontFamily: 'inherit' }}
                        >
                          Clear
                        </button>
                      </div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                        {recentSearches.map((term) => (
                          <button
                            key={term}
                            type="button"
                            onClick={() => handleSearch(term)}
                            style={{
                              display: 'inline-flex', alignItems: 'center', gap: '6px',
                              padding: '6px 12px', borderRadius: '99px',
                              background: '#f8fafc', border: '1px solid #e2e8f0',
                              color: '#334155', fontSize: '12px', fontWeight: 600,
                              cursor: 'pointer', fontFamily: 'inherit'
                            }}
                          >
                            <Clock size={12} color="#94a3b8" />
                            <span>{term}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                  <div style={{
                    flex: 1,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    textAlign: 'center',
                    padding: '8px 16px',
                  }}>
                    <img
                      src="/search-not-found.jpg"
                      alt="Find users"
                      style={{
                        width: '220px',
                        maxWidth: '100%',
                        height: 'auto',
                        display: 'block',
                        margin: '0 auto 12px',
                        mixBlendMode: 'multiply',
                      }}
                    />
                    <p style={{ margin: 0, color: '#94a3b8', fontSize: '14px', fontWeight: 600 }}>
                      Type a deal name or username to search
                    </p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

export default SearchDrawer;
