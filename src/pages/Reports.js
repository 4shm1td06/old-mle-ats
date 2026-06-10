import React, { useEffect, useState } from 'react';
import { useSupabase } from '../contexts/SupabaseContext';
import * as XLSX from 'xlsx';

const Reports = () => {
  const { supabase, user } = useSupabase();
  const [userRole, setUserRole] = useState(null);
  const [recruiters, setRecruiters] = useState([]);
  const [recruiterSummary, setRecruiterSummary] = useState([]);
  const [selectedRecruiterId, setSelectedRecruiterId] = useState('');
  const [jobs, setJobs] = useState([]);
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) getUserRole();
  }, [user]);

  useEffect(() => {
    if (userRole === 'admin') fetchRecruiters();
  }, [userRole]);

  useEffect(() => {
    if (selectedRecruiterId) fetchJobsAndApplications(selectedRecruiterId);
  }, [selectedRecruiterId]);

  const getUserRole = async () => {
    const { data, error } = await supabase
      .from('users')
      .select('role')
      .eq('id', user.id)
      .single();
    if (!error) setUserRole(data.role);
  };

  const fetchRecruiters = async () => {
    const { data: recruiterData, error: recruiterError } = await supabase
      .from('users')
      .select('id, full_name, email')
      .eq('role', 'recruiter');

    if (recruiterError) {
      console.error('Error fetching recruiters:', recruiterError.message);
      return;
    }

    setRecruiters(recruiterData || []);

    const summaries = await Promise.all(
      recruiterData.map(async (recruiter) => {
        const { data: jobs } = await supabase
          .from('jobs')
          .select('id, status')
          .eq('assigned_to', recruiter.id);

        const jobIds = jobs?.map((j) => j.id) || [];

        const { data: apps } = await supabase
          .from('applications')
          .select('status')
          .in('job_id', jobIds);

        const onboardingCount = apps?.filter(
          (a) => a.status && a.status.toLowerCase() === 'onboarding'
        ).length || 0;

        return {
          name: recruiter.full_name || recruiter.email,
          totalJobs: jobs?.length || 0,
          activeJobs: jobs?.filter((j) => j.status === 'open').length || 0,
          totalApplications: apps?.length || 0,
          totalOnboarding: onboardingCount,
        };
      })
    );

    setRecruiterSummary(summaries);
  };

  const fetchJobsAndApplications = async (recruiterId) => {
    setLoading(true);

    const { data: jobData, error: jobError } = await supabase
      .from('jobs')
      .select('*')
      .eq('assigned_to', recruiterId);

    if (jobError) {
      console.error('Job fetch error:', jobError.message);
      setLoading(false);
      return;
    }

    setJobs(jobData || []);
    const jobIds = jobData.map((job) => job.id);

    if (jobIds.length === 0) {
      setApplications([]);
      setLoading(false);
      return;
    }

    const { data: appData, error: appError } = await supabase
      .from('applications')
      .select('*')
      .in('job_id', jobIds);

    if (!appError) setApplications(appData || []);
    setLoading(false);
  };

  const exportToExcel = () => {
    const recruiter = recruiters.find((r) => r.id === selectedRecruiterId);

    const jobData = jobs.map((job) => ({
      Title: job.title,
      Status: job.status,
      Mode: job.mode,
      Type: job.employment_type,
      Location: job.location,
      CreatedAt: new Date(job.created_at).toLocaleDateString(),
    }));

    const appData = applications.map((app) => ({
      CandidateID: app.candidate_id,
      JobID: app.job_id,
      Status: app.status,
      L1Result: app.l1_result || 'pending',
      L2Result: app.l2_result || 'pending',
      OnboardingDate: app.onboarding_date
        ? new Date(app.onboarding_date).toLocaleDateString()
        : '-',
      SubmittedAt: new Date(app.created_at).toLocaleDateString(),
    }));

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(jobData), 'Jobs');
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(appData), 'Applications');

    XLSX.writeFile(
      workbook,
      `${recruiter?.full_name || recruiter?.email || 'recruiter'}_report.xlsx`
    );
  };

  const jobStats = {
    open: jobs.filter((j) => j.status === 'open').length,
    cancled: jobs.filter((j) => j.status === 'cancled').length,
    onHold: jobs.filter((j) => j.status === 'speculative').length,
    total: jobs.length,
  };

  return (
    <div className="text-white p-6">
      <h1 className="text-3xl font-bold text-blue-400 mb-6">📊 Individual Recruiter Reports</h1>

      {userRole !== 'admin' ? (
        <p className="text-red-500 text-lg">⛔ Access denied. Admins only.</p>
      ) : (
        <>
          {recruiterSummary.length > 0 && (
            <div className="mb-8">
              <h2 className="text-2xl font-bold mb-4 text-blue-400">📋 Recruiter Summary</h2>
              <div className="overflow-x-auto">
                <table className="min-w-full bg-white/5 text-geay-800 dark:text-white border border-white/10 rounded-lg">
                  <thead>
                    <tr className="bg-white/10 text-sm uppercase tracking-wider text-gray-800 dark:text-gray-300">
                      <th className="px-4 py-2 text-left">Recruiter</th>
                      <th className="px-4 py-2 text-center">Total Jobs</th>
                      <th className="px-4 py-2 text-center">Open Jobs</th>
                      <th className="px-4 py-2 text-center">Total Applications</th>
                      <th className="px-4 py-2 text-center">Total Onboarding</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recruiterSummary.map((rec, index) => (
                      <tr key={index} className="border-t border-l-gray-900/30 dark:border-white/10 text-black dark:text-white hover:bg-white/10">
                        <td className="px-4 py-2">{rec.name}</td>
                        <td className="px-4 py-2 text-center">{rec.totalJobs}</td>
                        <td className="px-4 py-2 text-center">{rec.activeJobs}</td>
                        <td className="px-4 py-2 text-center">{rec.totalApplications}</td>
                        <td className="px-4 py-2 text-center">{rec.totalOnboarding}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          <div className="mb-6">
            <label className="text-sm text-gray-800 dark:text-gray-300 mr-2">Select Recruiter:</label>
            <select
              value={selectedRecruiterId}
              onChange={(e) => setSelectedRecruiterId(e.target.value)}
              className="dark:bg-gray-800 bg-gray-100 text-black dark:text-white px-4 py-2 border-gray-200/30 dark:border-gray-800 rounded-lg"
            >
              <option value=""
              className='dark:text-white text-black'>-- Choose --</option>
              {recruiters.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.full_name || r.email}
                </option>
              ))}
            </select>
          </div>

          {loading ? (
            <p className="text-black dark:text-gray-400">Please select a recruiter to view report.</p>
          ) : selectedRecruiterId === '' ? (
            <p className="text-gray-500">loading recruiter data...</p>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
                <div className="bg-white/10 border border-white/20 rounded-xl p-4 shadow">
                  <h3 className="text-lg font-semibold text-green-400">🟢 Open Jobs</h3>
                  <p className="text-2xl text-black dark:text-white font-bold">{jobStats.open}</p>
                </div>
                <div className="bg-white/10 border border-white/20 rounded-xl p-4 shadow">
                  <h3 className="text-lg font-semibold text-red-400">🔴 Cancled Jobs</h3>
                  <p className="text-2xl text-black dark:text-white font-bold">{jobStats.cancled}</p>
                </div>
                <div className="bg-white/10 border border-white/20 rounded-xl p-4 shadow">
                  <h3 className="text-lg font-semibold text-yellow-400">🟡 On-Hold Jobs</h3>
                  <p className="text-2xl text-black dark:text-white font-bold">{jobStats.onHold}</p>
                </div>
              </div>

              <div className="bg-white/10 border border-white/20 rounded-xl p-4 mb-6 shadow">
                <h2 className="text-xl font-bold mb-2 text-blue-300">📁 Total Applications</h2>
                <p className="text-2xl text-black dark:text-white">{applications.length}</p>
              </div>

              <div className="bg-white/10 border border-white/20 rounded-xl p-4 mb-6 shadow">
                <h2 className="text-xl font-bold mb-2  text-blue-300">✅ Total Onboarding</h2>
                <p className="text-2xl text-black dark:text-white">
                  {
                    applications.filter(app => app.status?.toLowerCase() === 'onboarding').length
                  }
                </p>
              </div>

              {/* Detailed Job-wise Applications */}
              {jobs.map((job) => {
                const jobApplications = applications.filter((a) => a.job_id === job.id);

                return (
                  <div key={job.id} className="mb-10">
                    <h3 className="text-2xl font-bold text-white mb-2">🧾 {job.title}</h3>
                    {jobApplications.length === 0 ? (
                      <p className="text-gray-400 mb-4">No candidates aligned by this recruiter.</p>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="min-w-full text-sm bg-white/5 border border-white/10 rounded-lg mb-4">
                          <thead>
                            <tr className="bg-white/10 text-gray-300 text-xs uppercase tracking-wider">
                              <th className="px-4 py-2 text-left">Candidate ID</th>
                              <th className="px-4 py-2 text-center">L1 Result</th>
                              <th className="px-4 py-2 text-center">L2 Result</th>
                              <th className="px-4 py-2 text-center">Status</th>
                              <th className="px-4 py-2 text-center">Onboarding Date</th>
                            </tr>
                          </thead>
                          <tbody>
                            {jobApplications.map((app) => (
                              <tr
                                key={app.id}
                                className="border-t border-white/10 hover:bg-white/10"
                              >
                                <td className="px-4 py-2">{app.candidate_id}</td>
                                <td className="px-4 py-2 text-center">{app.l1_result || 'pending'}</td>
                                <td className="px-4 py-2 text-center">{app.l2_result || 'pending'}</td>
                                <td className="px-4 py-2 text-center">{app.status}</td>
                                <td className="px-4 py-2 text-center">
                                  {app.onboarding_date
                                    ? new Date(app.onboarding_date).toLocaleDateString()
                                    : '-'}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                );
              })}

              <button
                onClick={exportToExcel}
                className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-xl shadow-lg transition"
              >
                📥 Export Report to Excel
              </button>
            </>
          )}
        </>
      )}
    </div>
  );
};

export default Reports;
