import type { ReactNode } from 'react';
import { BrowserRouter, useLocation } from 'react-router-dom';
import AppRoutes from './routes/AppRoutes';
import Layout from './components/Layout';
import AppErrorBoundary from './components/AppErrorBoundary';
import './App.css';

/** Route-level boundary: keeps header/footer alive and resets on navigation. */
function RouteErrorBoundary({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  return (
    <AppErrorBoundary variant="route" resetKey={pathname}>
      {children}
    </AppErrorBoundary>
  );
}

function App() {
  return (
    <AppErrorBoundary variant="root">
      <BrowserRouter>
        <Layout>
          <RouteErrorBoundary>
            <AppRoutes />
          </RouteErrorBoundary>
        </Layout>
      </BrowserRouter>
    </AppErrorBoundary>
  );
}

export default App;
