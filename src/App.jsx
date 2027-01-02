import { useState } from 'react';
import { createPortal } from 'react-dom';
import { BrowserRouter } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import AppRoutes from './routes';
import CursorGrid from './components/CursorGrid';
import SplashScreen from './components/SplashScreen';
import FadeContent from './components/FadeContent';
import './utils/pwaInstall';
import './styles/global.css';
import { ConfigProvider, message } from 'antd';

message.config({ maxCount: 1, duration: 2.5 });

function App() {
  const [showSplash, setShowSplash] = useState(true);
  const [mistDone, setMistDone] = useState(false);
  return (
    <ConfigProvider
      theme={{
        token: {
          colorPrimary: '#ff8c00',
          colorInfo: '#007bff',
          colorBgBase: '#ffffff',
          colorBgLayout: '#f8f9fa',
          borderRadius: 8,
          fontFamily: "'Special Elite', cursive, system-ui, sans-serif",
        },
        components: {
          Message: {
            contentPadding: '16px 20px',
            borderRadiusLG: 16,
          },
        },
      }}
    >
      {typeof document !== 'undefined' &&
        createPortal(
          <div
            className="desktop-grid-backdrop"
            aria-hidden="true"
            style={{
              position: 'fixed',
              inset: 0,
              zIndex: 0,
              display: 'flex',
              pointerEvents: 'none',
            }}
          >
            <div
              style={{
                flex: 1,
                height: '100%',
                background: 'linear-gradient(135deg, #0056b3 0%, #007bff 55%, #00c6ff 100%)',
              }}
            >
              <CursorGrid
                cellSize={54}
                color="#ffffff"
                gridColor="#ffffff"
                highlight="area"
                gridStyle="lines"
                radius={160}
                holdTime={400}
                fadeDuration={800}
                fillOpacity={0.14}
                gridOpacity={0.16}
                spotlight={0.75}
                ambient={0.12}
                edgeFade={0}
                clickPulse
              />
            </div>
            <div
              style={{
                flex: 1,
                height: '100%',
                background: 'linear-gradient(135deg, #ff7300 0%, #ff8c00 55%, #ffb347 100%)',
              }}
            >
              <CursorGrid
                cellSize={54}
                color="#ffffff"
                gridColor="#ffffff"
                highlight="area"
                gridStyle="lines"
                radius={160}
                holdTime={400}
                fadeDuration={800}
                fillOpacity={0.14}
                gridOpacity={0.16}
                spotlight={0.75}
                ambient={0.12}
                edgeFade={0}
                clickPulse
              />
            </div>
          </div>,
          document.body
        )}
      <AnimatePresence>
        {showSplash && <SplashScreen onFinish={() => setShowSplash(false)} />}
      </AnimatePresence>
      <BrowserRouter>
        <div
          style={{
            minHeight: '100%',
            background: mistDone
              ? 'transparent'
              : 'radial-gradient(circle at 50% 45%, rgba(0, 123, 255, 0.22), rgba(0, 198, 255, 0.08) 65%, transparent 100%)',
            transition: 'background 0.45s ease',
          }}
        >
          <FadeContent
            effect="mist"
            trigger="mount"
            duration={0.9}
            delay={0.9}
            ease="power2.out"
            onComplete={() => setMistDone(true)}
            style={{ minHeight: '100%' }}
          >
            <AppRoutes />
          </FadeContent>
        </div>
      </BrowserRouter>
    </ConfigProvider>
  );
}

export default App;
