import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar';
import Problems from './pages/Problems';
import ProblemDetail from './pages/ProblemDetail';
import Submissions from './pages/Submissions';
import Leaderboard from './pages/Leaderboard';
import Admin from './pages/Admin';
import Profile from './pages/Profile';
import Organizations from './pages/Organizations';
import OrganizationDetail from './pages/OrganizationDetail';
import Contests from './pages/Contests';
import ContestDetail from './pages/ContestDetail';

import ErrorBoundary from './components/ErrorBoundary';

export default function App() {
  return (
    <ErrorBoundary>
      <Router>
        <div className="min-h-screen bg-emerald-50 text-slate-900 font-sans selection:bg-emerald-500/30">
          <Navbar />
          <main>
            <Routes>
              <Route path="/" element={<Problems />} />
              <Route path="/problem/:id" element={<ProblemDetail />} />
              <Route path="/submissions" element={<Submissions />} />
              <Route path="/leaderboard" element={<Leaderboard />} />
              <Route path="/admin" element={<Admin />} />
              <Route path="/profile/:userId" element={<Profile />} />
              <Route path="/organizations" element={<Organizations />} />
              <Route path="/organization/:id" element={<OrganizationDetail />} />
              <Route path="/contests" element={<Contests />} />
              <Route path="/contest/:id" element={<ContestDetail />} />
            </Routes>
          </main>
        </div>
      </Router>
    </ErrorBoundary>
  );
}
