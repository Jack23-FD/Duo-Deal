import { BrowserRouter } from 'react-router-dom';
import AppRoutes from './routes';
import './styles/global.css';
import { ConfigProvider } from 'antd';

function App() {
  return (
    <ConfigProvider
      theme={{
        token: {
          colorPrimary: '#ff8c00',
          colorInfo: '#007bff',
          colorBgBase: '#ffffff',
          colorBgLayout: '#f8f9fa',
          borderRadius: 8,
          fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
        },
      }}
    >
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </ConfigProvider>
  );
}

export default App;
