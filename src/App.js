import React, { useEffect, useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { SupabaseProvider } from './contexts/SupabaseContext';
import { NotificationProvider } from './contexts/NotificationContext';
import PrivateRoute from './components/PrivateRoute';
import { Analytics } from '@vercel/analytics/react';
import { SpeedInsights } from "@vercel/speed-insights/react"
import { ThemeProvider } from './contexts/ThemeContext';
import { Toaster } from 'react-hot-toast'; 

import Login from './components/login';
import ChangePassword from './components/ChangePassword';
import Layout from './components/Layout';
import Loader from './components/Loading';
import Settings from './components/Settings';

import Dashboard from './pages/Dashboard';
import Jobs from './pages/Jobs';
import AlignedCandidates from './pages/AlignedCandidates';
import Candidates from './pages/Candidates';
import SearchPage from './pages/SearchPage';
import CandidateDetails from './pages/CandidateDetails';
import Clients from './pages/client';
import Interview from './pages/Interview';
import UserPage from './pages/users';
import Reports from './pages/Reports';
import AI from './pages/ai';
import ResumeDatabase from './pages/resume-database';
import PdfEditor from './pages/PdfEditor/index';

import './index.css';

function App() {
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 2000);
    return () => clearTimeout(timer);
  }, []);

  if (loading) return <Loader />;

  return (
    <SupabaseProvider>
      <NotificationProvider>
        <ThemeProvider>
        <Router>
          <Toaster position="top-right" reverseOrder={false} />
          <Analytics />
          <SpeedInsights />
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/change-password" element={<ChangePassword />} />
            <Route
              path="/"
              element={
                <PrivateRoute>
                  <Layout />
                </PrivateRoute>
              }
            >
              <Route index element={<Navigate to="/dashboard" replace />} />
              <Route path="dashboard" element={<Dashboard />} />
              <Route path="settings" element={<Settings />} />
              <Route path="jobs" element={<Jobs />} />
              <Route path="/aligned-candidates/:jobId" element={<AlignedCandidates />} />
              <Route path="users" element={<UserPage />} />
              <Route path="candidates" element={<Candidates />} />
              <Route path="search" element={<SearchPage />} />
              <Route path="/candidate/:id" element={<CandidateDetails />} />
              <Route path="clients" element={<Clients />} />
              <Route path="interview" element={<Interview />} />
              <Route path="reports" element={<Reports />} />
              <Route path="tools/ai" element={<AI />} />
              <Route path="tools/resume-database" element={<ResumeDatabase />} />
              <Route path="tools/pdf-editor" element={<PdfEditor />} />
            </Route>
            <Route path="*" element={<Navigate to="/login" />} />
          </Routes>
        </Router>
        </ThemeProvider>
      </NotificationProvider>
    </SupabaseProvider>
  );
}

export default App;
