import React, { useState, useEffect, useCallback } from 'react';
import { useSupabase } from '../contexts/SupabaseContext';
import useDeadlineWarnings from '../hooks/useDeadlineWarnings';
import Select from "react-select";
import UpdateNoticeBanner from '../components/UpdateNoticeBanner';
import { useTheme } from '../contexts/ThemeContext';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell,
} from 'recharts';
import { motion, AnimatePresence } from "framer-motion";
import debounce from 'lodash.debounce';

const COLORS = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6'];

export default function Dashboard() {
  const { supabase } = useSupabase();
  const { theme } = useTheme();

  const [userInfo, setUserInfo] = useState({});
  const [stats, setStats] = useState({
    totalJobs: 0,
    activeJobs: 0,
    totalCandidates: 0,
    totalApplications: 0,
    totalPositions: 0,
    openPositions: 0,
    sharedProfiles: 0
  });
  const [allJobs, setAllJobs] = useState([]);
  const [allApplications, setAllApplications] = useState([]);
  const [selectedJobIds, setSelectedJobIds] = useState([]);
  const [appStatusChart, setAppStatusChart] = useState([]);
  const [clientRequirements, setClientRequirements] = useState([]);
  const [recentApps, setRecentApps] = useState([]);
  const [recentCandidates, setRecentCandidates] = useState([]);
  const [sharedProfiles, setSharedProfiles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [filteredStat, setFilteredStat] = useState(null);
  const [searchJobs , setSearchJobs] = useState('');

  const [selectedClient, setSelectedClient] = useState(null);
  const [selectedMode, setSelectedMode] = useState(null);

  const updateNotice = {
    version: '2.2.3',
    message: "Changed Jobs module from tables to cards, also added filter in the same module along with dashboard update, with cancellation modal when any requirement is cancelled!"
  };

  const { jobsWithNoProfiles: deadlineWarnings } = useDeadlineWarnings(
    supabase,
    userInfo,
    userInfo.role?.toLowerCase() || ''
  );

  // Load selected jobs from localStorage
  useEffect(() => {
    const saved = localStorage.getItem('selectedJobIds');
    if (saved) setSelectedJobIds(JSON.parse(saved));
  }, []);

  useEffect(() => {
    localStorage.setItem('selectedJobIds', JSON.stringify(selectedJobIds));
    filterDashboard();
  }, [selectedJobIds, selectedClient, selectedMode, allJobs, allApplications]);

  // Debounced search
  useEffect(() => {
    const handler = setTimeout(() => loadDashboard(), 400);
    return () => clearTimeout(handler);
  }, [searchJobs]);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.user) return;

      const userId = session.user.id;
      const { data: user } = await supabase.from('users').select('*').eq('id', userId).single();
      setUserInfo(user || {});

      const isAdmin = user?.role === 'admin';
      const jobFilter = isAdmin ? {} : user?.role === 'sales' ? { created_by: user.id } : { assigned_to: user.id };
      const candidateFilter = isAdmin ? {} : { assigned_to: user.id };
      const applicationFilter = isAdmin ? {} : { created_by: user.id };

      // Load all jobs
      let jobsQuery = supabase.from('jobs').select('id, title, location, status, positions, mode, client:client_id(name)').match(jobFilter);
      if (searchJobs && searchJobs.trim()) {
        const q = searchJobs.trim();
        jobsQuery = jobsQuery.or(`title.ilike.%${q}%,location.ilike.%${q}%`);
      }
      const { data: jobsData } = await jobsQuery;
      setAllJobs(jobsData || []);

      // Load all applications
      let applicationsQuery = selectedJobIds.length
        ? supabase.from('applications').select('*').in('job_id', selectedJobIds).match(applicationFilter)
        : supabase.from('applications').select('*').match(applicationFilter);
      const { data: appsData } = await applicationsQuery;
      setAllApplications(appsData || []);

      // Load other stats
      const [
        { count: totalJobs = 0 },
        { count: activeJobs = 0 },
        { count: totalCandidates = 0 },
        { count: totalApplications = 0 },
        { data: positionsData = [] }
      ] = await Promise.all([
        supabase.from('jobs').select('*', { count: 'exact', head: true }).match(jobFilter),
        supabase.from('jobs').select('*', { count: 'exact', head: true }).match({ ...jobFilter, status: 'open' }),
        supabase.from('candidates').select('*', { count: 'exact', head: true }).match(candidateFilter),
        supabase.from('applications').select('*', { count: 'exact', head: true }).match(applicationFilter),
        supabase.from('jobs').select('positions, status').match(jobFilter)
      ]);

      const totalPositions = positionsData.reduce((sum, row) => sum + (row.positions || 0), 0);
      const openPositions = positionsData.filter(r => r.status === 'open').reduce((sum, r) => sum + (r.positions || 0), 0);
      setStats(prev => ({ ...prev, totalJobs, activeJobs, totalCandidates, totalApplications, totalPositions, openPositions }));

      // Recent data
      const { data: recent } = await supabase
        .from('applications')
        .select('*, candidates(first_name,last_name)')
        .match(applicationFilter)
        .order('applied_at', { ascending: false })
        .limit(5);
      setRecentApps(recent || []);

      const { data: recentCands } = await supabase.from('candidates').select('*').match(candidateFilter).order('created_at', { ascending: false }).limit(5);
      setRecentCandidates(recentCands || []);

      const { data: shared } = await supabase
        .from('applications')
        .select('*, candidates(first_name,last_name,email,phone), jobs(title)')
        .match(applicationFilter)
        .eq('status', 'shared')
        .order('applied_at', { ascending: false })
        .limit(5);
      setSharedProfiles(shared || []);
      setStats(prev => ({ ...prev, sharedProfiles: shared?.length || 0 }));

    } catch (err) {
      console.error('Dashboard load error:', err.message);
    } finally {
      setLoading(false);
    }
  }, [supabase, searchJobs, selectedJobIds]);

  const filterDashboard = () => {
    // Filter jobs in memory
    const filteredJobs = allJobs
      .filter(job => selectedJobIds.length === 0 || selectedJobIds.includes(job.id))
      .filter(job => !selectedClient || job.client?.name === selectedClient)
      .filter(job => !selectedMode || job.mode.replace(/_/g, ' ') === selectedMode);

    // Mode Chart
    const byMode = filteredJobs.reduce((acc, job) => {
      acc[job.mode] = (acc[job.mode] || 0) + (job.positions || 0);
      return acc;
    }, {});
    setAppStatusChart(Object.entries(byMode).map(([mode, count]) => ({ status: mode.replace(/_/g, ' '), count })));

    // Client Requirements
    const grouped = filteredJobs.reduce((acc, job) => {
      acc[job.client?.name] = (acc[job.client?.name] || 0) + 1;
      return acc;
    }, {});
    setClientRequirements(Object.entries(grouped).map(([client, requirements]) => ({ client, requirements })));
  };

  const renderStatCards = () => {
    const cards = [
      { title: 'Total Jobs', value: stats.totalJobs, color: 'from-blue-600 to-indigo-600', key: 'totalJobs' },
      { title: 'Active Jobs', value: stats.activeJobs, color: 'from-green-500 to-emerald-500', key: 'activeJobs' },
      { title: 'Candidates', value: stats.totalCandidates, color: 'from-purple-500 to-pink-500', key: 'totalCandidates' },
      { title: 'Profiles', value: stats.totalApplications, color: 'from-yellow-500 to-orange-500', key: 'totalApplications' },
      { title: 'Shared Profiles', value: stats.sharedProfiles, color: 'from-fuchsia-500 to-pink-500', key: 'sharedProfiles' },
    ];
    if (userInfo.role === 'admin' || userInfo.role === 'sales') {
      cards.push(
        { title: 'Positions', value: stats.totalPositions, color: 'from-pink-500 to-red-500', key: 'totalPositions' },
        { title: 'Open Positions', value: stats.openPositions, color: 'from-teal-500 to-cyan-500', key: 'openPositions' }
      );
    }
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {cards.map((card, i) => (
          <div
            key={i}
            onClick={() => setFilteredStat(card.key)}
            className={`p-5 rounded-xl shadow-lg bg-gradient-to-br ${card.color} text-white flex items-center justify-between cursor-pointer hover:scale-[1.02] transition`}
          >
            <div>
              <p className="text-sm">{card.title}</p>
              <p className="text-2xl font-bold">{card.value}</p>
            </div>
            <div className="text-3xl opacity-30">📊</div>
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="p-6 bg-gray-100 dark:bg-gradient-to-tr from-[#0f172a] via-[#1e293b] to-[#0f172a] min-h-screen text-black dark:text-white space-y-10">
      <UpdateNoticeBanner update={updateNotice} />

      {deadlineWarnings.length > 0 && (
        <div className="bg-red-500 text-white p-4 rounded-lg shadow-md">
          ⚠ Some jobs have deadlines today/tomorrow and no profiles shared!
        </div>
      )}

      <div className="bg-gray-700/40 backdrop-blur-md p-6 rounded-xl shadow-lg">
        <h2 className="text-3xl font-bold">Welcome, {userInfo.full_name || 'ATS User'}</h2>
        <p className="text-sm text-gray-300 mt-1">Role: {userInfo.role || 'Admin'}</p>
      </div>

      <div>
        <label className="block text-sm mb-1">Select Jobs</label>
        <Select
          isMulti
          options={allJobs.map(job => ({ value: job.id, label: job.title }))}
          value={allJobs.filter(job => selectedJobIds.includes(job.id)).map(job => ({ value: job.id, label: job.title }))}
          onChange={(selected) => setSelectedJobIds(selected.map(s => s.value))}
          className="text-black"
          classNamePrefix="react-select"
          placeholder="Search & select jobs..."
        />
      </div>

      {loading ? (
        <div className="text-center text-gray-400 text-lg">Loading dashboard...</div>
      ) : (
        <>
          {renderStatCards()}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

            {/* Requirements by Mode Chart */}
            <motion.div
              key="modeChart"
              initial={{ opacity: 0, y: 20, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.6, ease: "easeInOut" }}
              className="bg-white/10 backdrop-blur-md p-6 rounded-xl shadow-lg"
            >
              <h3 className="text-lg font-semibold mb-4">
                Requirements by Mode {selectedClient && `(Filtered by ${selectedClient})`}
              </h3>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={appStatusChart}>
                  <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.1} />
                  <XAxis dataKey="status" stroke="#fff" />
                  <YAxis stroke="#fff" />
                  <Tooltip formatter={(value) => `${value} positions`} />
                  <Bar
                    dataKey="count"
                    onClick={(entry) => setSelectedMode(selectedMode === entry.status ? null : entry.status)}
                    isAnimationActive={true}
                    animationDuration={700}
                    animationEasing="ease-in-out"
                  >
                    {appStatusChart.map((entry, index) => (
                      <Cell key={`bar-${index}`} fill={selectedMode === entry.status ? "#F59E0B" : "#3B82F6"} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </motion.div>

            {/* Client Requirements Chart */}
            <motion.div
              key="clientPie"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.6, ease: "easeInOut" }}
              className="bg-white/20 backdrop-blur-lg p-6 rounded-2xl shadow-xl"
            >
              <h3 className="text-xl font-bold mb-6 text-gray-800 dark:text-white">
                Client Requirements Breakdown {selectedMode && `(Filtered by ${selectedMode})`}
              </h3>
              <ResponsiveContainer width="100%" height={350}>
                <PieChart>
                  <Pie
                    data={clientRequirements}
                    dataKey="requirements"
                    nameKey="client"
                    outerRadius={selectedClient ? 140 : 120}
                    innerRadius={60}
                    paddingAngle={4}
                    onClick={(entry) => setSelectedClient(selectedClient === entry.client ? null : entry.client)}
                    isAnimationActive={true}
                    animationDuration={700}
                  >
                    {clientRequirements.map((entry, index) => (
                      <Cell key={index} fill={COLORS[index % COLORS.length]} stroke="#fff" strokeWidth={selectedClient === entry.client ? 4 : 2} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value) => `${value} requirements`} />
                </PieChart>
              </ResponsiveContainer>
            </motion.div>

          </div>
        </>
      )}
    </div>
  );
}
// git add