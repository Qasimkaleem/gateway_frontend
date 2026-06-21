import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, Routes, Route, NavLink, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import Dashboard from './pages/Dashboard';
import JobDetail from './pages/JobDetail';
import Playground from './pages/Playground';
import './index.css';

const qc = new QueryClient({ defaultOptions: { queries: { retry: 1 } } });

function Nav() {
  return (
    <nav className="nav">
      <span className="nav-brand">⚡ Integration Gateway</span>
      <div className="nav-links">
        <NavLink to="/dashboard" className={({ isActive }) => isActive ? 'active' : ''}>
          Jobs
        </NavLink>
        <NavLink to="/playground" className={({ isActive }) => isActive ? 'active' : ''}>
          Playground
        </NavLink>
      </div>
    </nav>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={qc}>
      <BrowserRouter>
        <Nav />
        <main className="main">
          <Routes>
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/jobs/:id" element={<JobDetail />} />
            <Route path="/playground" element={<Playground />} />
          </Routes>
        </main>
      </BrowserRouter>
    </QueryClientProvider>
  );
}

ReactDOM.createRoot(document.getElementById('root')!).render(<App />);
