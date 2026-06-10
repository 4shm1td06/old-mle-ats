// Jobs.jsx
import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useSupabase } from '../contexts/SupabaseContext';
import { PlusIcon, PencilIcon, TrashIcon } from '@heroicons/react/24/outline';
import JobModal from '../components/JobModal';
import CandidateModal from '../components/CandidateModal';
import FeedbackModal from '../components/FeedbackModal';
import AlignCandidatesModal from '../components/AlignCandidatesModal';
import toast from 'react-hot-toast';
import * as XLSX from 'xlsx';

const statusTabs = ['All', 'Open', 'Cancelled', 'Speculative', 'Closed', 'On Hold', 'Reopened', 'Waiting for Response'];

const Jobs = () => {
  const { supabase, user } = useSupabase();

  // main data
  const [jobs, setJobs] = useState([]);
  const [clients, setClients] = useState([]);
  const [usersList, setUsersList] = useState([]);

  // modals & pieces
  const [assigningJobId, setAssigningJobId] = useState(null);
  const [selectedUserId, setSelectedUserId] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingJob, setEditingJob] = useState(null);
  const [expandedJobId, setExpandedJobId] = useState(null);
  const [aligningCandidatesJobId, setAligningCandidatesJobId] = useState(null);
  const [candidatesModal, setCandidatesModal] = useState({ open: false, job: null });
  const [feedbackModal, setFeedbackModal] = useState({ open: false, candidateId: null });
  const [viewingJDUrl, setViewingJDUrl] = useState(null);

  // cancel modal
  const [cancelledJobId, setCancelledJobId] = useState(null);
  const [cancelledBy, setCancelledBy] = useState('');
  const [customReason, setCustomReason] = useState('');
  const [cancelReason, setCancelReason] = useState('');

  // roles + loading
  const [userRole, setUserRole] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editingStatusJobId, setEditingStatusJobId] = useState(null);

  // filter panel toggle
  const [showFilters, setShowFilters] = useState(false);

  // filters + search
  const [search, setSearch] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('All');
  const [filterClient, setFilterClient] = useState('');
  const [filterAssigned, setFilterAssigned] = useState('');
  const [filterTitle, setFilterTitle] = useState('');

  // date ranges as ISO date strings (yyyy-mm-dd)
  const [filterCreatedFrom, setFilterCreatedFrom] = useState('');
  const [filterCreatedTo, setFilterCreatedTo] = useState('');
  const [filterDeadlineFrom, setFilterDeadlineFrom] = useState('');
  const [filterDeadlineTo, setFilterDeadlineTo] = useState('');

  // pagination
  const [page, setPage] = useState(1);
  const [pageSize] = useState(10); // change if you want per-page options
  const [totalJobs, setTotalJobs] = useState(0);

  const isAdmin = userRole === 'admin';
  const isSales = userRole === 'sales';
  const isRecruiter = userRole === 'recruiter';
  const isLead = userRole === 'lead';

  // --- lifecycle ---
  useEffect(() => {
    if (user) getUserRole();
  }, [user]);

  useEffect(() => {
    if (userRole) {
      fetchClients();
      fetchUsers();
      fetchJobs();
    }

  }, [userRole]);

  // reload jobs when filters/search/page/status change
  useEffect(() => {
    if (userRole) {
      setPage(1); // when major filter changes we often reset to page 1
      fetchJobs(1);
    }

  }, [selectedStatus, filterClient, filterAssigned, filterCreatedFrom, filterCreatedTo, filterDeadlineFrom, filterDeadlineTo, search, filterTitle]);

  useEffect(() => {
    if (userRole) fetchJobs(page);

  }, [page]);

  // --- helper: get role ---
  const getUserRole = async () => {
    try {
      const { data, error } = await supabase.from('users').select('role').eq('id', user.id).single();
      if (!error && data) setUserRole(data.role);
    } catch (err) {
      console.error('getUserRole error', err);
    }
  };

  // --- fetch clients / users ---
  const fetchClients = async () => {
    try {
      const { data, error } = await supabase.from('clients').select('*').order('name');
      if (!error) setClients(data || []);
    } catch (err) {
      console.error('fetchClients', err);
    }
  };

  const fetchUsers = async () => {
    try {
      const { data, error } = await supabase.from('users').select('id, full_name, email, role');
      if (!error) setUsersList(data || []);
    } catch (err) {
      console.error('fetchUsers', err);
    }
  };

  // --- fetch jobs with server-side filters + pagination ---
  const fetchJobs = async (pageToLoad = page) => {
    setLoading(true);
    try {
      // base select with related fields
      let query = supabase
        .from('jobs')
        .select(`
          *,
          jd_url,
          clients(name),
          created_by_user:users!jobs_created_by_fkey(full_name),
          assigned_to_user:users!jobs_assigned_to_fkey(full_name),
          candidates:applications(count)
        `, { count: 'exact' })
        .order('created_at', { ascending: false })
        .range((pageToLoad - 1) * pageSize, pageToLoad * pageSize - 1);

      // status
      if (selectedStatus && selectedStatus !== 'All') {
        query = query.eq('status', selectedStatus.toLowerCase());
      }

      // client
      if (filterClient) query = query.eq('client_id', filterClient);

      // assigned
      if (filterAssigned) query = query.eq('assigned_to', filterAssigned);

      // title filter (server side)
      if (filterTitle) query = query.ilike('title', `%${filterTitle}%`);

      // search (generic across some fields)
      if (search && search.trim()) {
        const s = search.trim();
        // using or with ilike across title, client name, created_by_user and assigned_to_user
        query = query.or(`
          title.ilike.%${s}%,
          clients.name.ilike.%${s}%,
          created_by_user.full_name.ilike.%${s}%,
          assigned_to_user.full_name.ilike.%${s}%
        `);
      }

      // created date range
      if (filterCreatedFrom) query = query.gte('created_at', filterCreatedFrom);
      if (filterCreatedTo) query = query.lte('created_at', filterCreatedTo);

      // deadline range
      if (filterDeadlineFrom) query = query.gte('deadline', filterDeadlineFrom);
      if (filterDeadlineTo) query = query.lte('deadline', filterDeadlineTo);

      const { data, count, error } = await query;
      if (error) throw error;

      setJobs(data || []);
      setTotalJobs(count || 0);
    } catch (err) {
      console.error('Error fetching jobs:', err);
      toast.error('Failed to fetch jobs.');
    } finally {
      setLoading(false);
    }
  };

  // --- export - server side using same filters (no pagination) ---
  const exportToExcel = async () => {
    setLoading(true);
    try {
      let query = supabase
        .from('jobs')
        .select(`
          *,
          clients(name),
          created_by_user:users!jobs_created_by_fkey(full_name),
          assigned_to_user:users!jobs_assigned_to_fkey(full_name),
          candidates:applications(count)
        `);

      if (selectedStatus && selectedStatus !== 'All') query = query.eq('status', selectedStatus.toLowerCase());
      if (filterClient) query = query.eq('client_id', filterClient);
      if (filterAssigned) query = query.eq('assigned_to', filterAssigned);
      if (filterTitle) query = query.ilike('title', `%${filterTitle}%`);
      if (search && search.trim()) {
        const s = search.trim();
        query = query.or(`
          title.ilike.%${s}%,
          clients.name.ilike.%${s}%,
          created_by_user.full_name.ilike.%${s}%,
          assigned_to_user.full_name.ilike.%${s}%
        `);
      }
      if (filterCreatedFrom) query = query.gte('created_at', filterCreatedFrom);
      if (filterCreatedTo) query = query.lte('created_at', filterCreatedTo);
      if (filterDeadlineFrom) query = query.gte('deadline', filterDeadlineFrom);
      if (filterDeadlineTo) query = query.lte('deadline', filterDeadlineTo);

      const { data, error } = await query;
      if (error) throw error;

      const dataToExport = (data || []).map((job) => ({
        Title: job.title,
        Client: job.clients?.name || '',
        Mode: job.mode,
        Location: job.location,
        Type: (job.employment_type || '').toUpperCase(),
        Status: job.status,
        Positions: job.positions,
        PostedBy: job.created_by_user?.full_name || job.created_by || 'Unknown',
        AssignedTo: job.assigned_to_user?.full_name || job.assigned_to || 'Not Assigned',
        AlignedCandidates: job.candidates?.[0]?.count || 0,
        CreatedAt: job.created_at ? new Date(job.created_at).toLocaleString('en-IN') : '',
        Deadline: job.deadline ? new Date(job.deadline).toLocaleDateString('en-IN') : '',
      }));

      const worksheet = XLSX.utils.json_to_sheet(dataToExport);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Jobs');
      const today = new Date().toISOString().slice(0, 10);
      XLSX.writeFile(workbook, `${today}_job_report.xlsx`);
      toast.success('Export successful');
    } catch (err) {
      console.error('Export failed', err);
      toast.error('Export failed');
    } finally {
      setLoading(false);
    }
  };

  // --- assign function (keeps your logic) ---
  const handleAssignTo = async () => {
    if (!selectedUserId || !assigningJobId) return;

    // update job assigned_to
    const { error: updateError } = await supabase
      .from('jobs')
      .update({ assigned_to: selectedUserId })
      .eq('id', assigningJobId);

    if (updateError) {
      console.error('Failed to assign job:', updateError.message);
      toast.error('Failed to assign');
      return;
    }

    // fetch details for email
    const [
      { data: recruiterData, error: recruiterError },
      { data: jobData, error: jobError }
    ] = await Promise.all([
      supabase.from('users').select('email, full_name').eq('id', selectedUserId).single(),
      supabase.from('jobs').select('title, client_id, mode, location, salary_min, salary_max, jd_text').eq('id', assigningJobId).single()
    ]);

    let clientData = null;
    if (!jobError) {
      const { data } = await supabase.from('clients').select('name').eq('id', jobData.client_id).single();
      clientData = data;
    }

    if (!recruiterError && !jobError) {
      const subject = `New Job Assigned: ${jobData.title} :: ${clientData?.name || 'Unknown Client'} :: ${jobData.mode}`;
      const text = `Hi ${recruiterData.full_name},\n\nYou have been assigned a new job titled "${jobData.title}" for the client "${clientData?.name}".\n\nPlease log into the ATS portal to view details.\n\nThanks,\nMLE ATS Team`;
      const html = `
        <div style="font-family: Arial, sans-serif; color: #333;">
          <p>Hi <strong>${recruiterData.full_name}</strong>,</p>
          <p>You have been assigned a job: <strong>${jobData.title}</strong> for client <strong>${clientData?.name || 'N/A'}</strong>.</p>
          <p>Mode: ${jobData.mode || 'N/A'}<br/>Location: ${jobData.location || 'N/A'}</p>
          <p>Please log in to the ATS portal to proceed.</p>
          <p>Thanks,<br/>MLE ATS Team</p>
        </div>
      `;
      // fire-and-forget
      sendEmail(recruiterData.email, subject, text, html, 'alpha5sector@gmail.com');
    }

    toast.success('Assigned successfully');
    setAssigningJobId(null);
    setSelectedUserId('');
    fetchJobs();
  };

  const sendEmail = async (to, subject, text, html, cc) => {
    try {
      const response = await fetch('https://mle-ats-mail-fjd5.onrender.com/send-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ to, subject, text, html, cc }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data?.message || 'Email failed');
      console.log('Email sent');
    } catch (err) {
      console.error('Failed to send email', err);
    }
  };

  // --- status change helper ---
  const handleStatusChange = async (jobId, newStatus, extraFields = {}) => {
    const updateData = { status: newStatus, ...extraFields };
    const { error } = await supabase.from('jobs').update(updateData).eq('id', jobId);
    if (!error) {
      fetchJobs();
      setEditingStatusJobId(null);
      toast.success('Status updated');
    } else {
      console.error('Error updating job status:', error.message);
      toast.error('Failed to update status');
    }
  };

  // --- delete job ---
  const handleDeleteJob = async (jobId) => {
    if (!window.confirm('Delete this job?')) return;
    const { error } = await supabase.from('jobs').delete().eq('id', jobId);
    if (!error) {
      toast.success('Job deleted');
      fetchJobs();
    } else {
      console.error('delete error', error);
      toast.error('Failed to delete');
    }
  };

  // --- view JD file ---
  const viewJDFile = async (jd_url) => {
    try {
      if (!jd_url) {
        toast.error('No JD available');
        return;
      }
      const baseUrl = 'https://xhtnncdwclnlokkjmzho.supabase.co/storage/v1/object/public/job-descriptions/';
      const filePath = jd_url.replace(baseUrl, '').replace(/^\/+/, '');
      const { data, error } = await supabase.storage.from('job-descriptions').createSignedUrl(filePath, 60);
      if (error) {
        console.error('createSignedUrl error', error);
        toast.error('Error getting JD');
        return;
      }
      window.open(data.signedUrl, '_blank');
    } catch (err) {
      console.error(err);
      toast.error('Error viewing JD');
    }
  };

  // --- pagination helpers ---
  const totalPages = Math.max(1, Math.ceil(totalJobs / pageSize));
  const goPrev = () => setPage((p) => Math.max(1, p - 1));
  const goNext = () => setPage((p) => Math.min(totalPages, p + 1));

  // --- Cancel modal confirm handled via handleStatusChange call (already used in your previous code) ---

  // --- UI render ---
  return (
    <div className="dark:text-white text-gray-800">
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-primary">Jobs Management</h1>
        <div className="flex gap-2">
          {!isRecruiter && (
            <button
              onClick={() => {
                setIsModalOpen(true);
              }}
              className="bg-gradient-to-r from-blue-500 to-cyan-500 hover:from-blue-600 hover:to-cyan-600 text-white px-4 py-2 rounded-xl shadow-lg transition"
            >
              <PlusIcon className="h-5 w-5 inline mr-1" />
              Add Job
            </button>
          )}

          <button
            onClick={exportToExcel}
            className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-xl shadow-lg transition"
          >
            📥 Export to Excel
          </button>

          <button
            onClick={() => setShowFilters((s) => !s)}
            className="bg-gray-200 dark:bg-white/10 px-4 py-2 rounded-xl shadow-sm"
          >
            {showFilters ? 'Hide Filters' : 'Filter'}
          </button>
        </div>
      </div>

      {/* Collapsible Filters */}
      {showFilters && (
        <div className="mb-4 bg-white/5 dark:bg-white/5 p-4 rounded-xl border dark:border-white/10 transition">
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-3">
            {/* Status */}
            <select
              value={selectedStatus}
              onChange={(e) => { setSelectedStatus(e.target.value); setPage(1); }}
              className="px-3 py-2 rounded bg-gray-100 dark:bg-gray-800"
            >
              {statusTabs.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>

            {/* Client */}
            <select
              value={filterClient}
              onChange={(e) => { setFilterClient(e.target.value); setPage(1); }}
              className="px-3 py-2 rounded bg-gray-100 dark:bg-gray-800"
            >
              <option value="">All Clients</option>
              {clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>

            {/* Assigned To */}
            <select
              value={filterAssigned}
              onChange={(e) => { setFilterAssigned(e.target.value); setPage(1); }}
              className="px-3 py-2 rounded bg-gray-100 dark:bg-gray-800"
            >
              <option value="">All Assigned</option>
              {usersList.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.full_name}
                </option>
              ))}
            </select>

            {/* Title filter */}
            <input
              type="text"
              placeholder="Title contains..."
              value={filterTitle}
              onChange={(e) => { setFilterTitle(e.target.value); setPage(1); }}
              className="px-3 py-2 rounded bg-gray-100 dark:bg-gray-800"
            />

              
          </div>

          {/* date ranges */}
          <div className="mt-3 grid grid-cols-1 md:grid-cols-4 gap-3">
            <div>
              <label className="text-xs text-gray-500">Created From</label>
              <input
                type="date"
                value={filterCreatedFrom}
                onChange={(e) => { setFilterCreatedFrom(e.target.value); setPage(1); }}
                className="w-full px-2 py-1 rounded bg-gray-100 dark:bg-gray-800"
              />
            </div>
            <div>
              <label className="text-xs text-gray-500">Created To</label>
              <input
                type="date"
                value={filterCreatedTo}
                onChange={(e) => { setFilterCreatedTo(e.target.value); setPage(1); }}
                className="w-full px-2 py-1 rounded bg-gray-100 dark:bg-gray-800"
              />
            </div>
            <div>
              <label className="text-xs text-gray-500">Deadline From</label>
              <input
                type="date"
                value={filterDeadlineFrom}
                onChange={(e) => { setFilterDeadlineFrom(e.target.value); setPage(1); }}
                className="w-full px-2 py-1 rounded bg-gray-100 dark:bg-gray-800"
              />
            </div>
            <div>
              <label className="text-xs text-gray-500">Deadline To</label>
              <input
                type="date"
                value={filterDeadlineTo}
                onChange={(e) => { setFilterDeadlineTo(e.target.value); setPage(1); }}
                className="w-full px-2 py-1 rounded bg-gray-100 dark:bg-gray-800"
              />
            </div>
          </div>

          {/* actions */}
          <div className="mt-3 flex gap-2">
            <button
              onClick={() => { setSearch(''); setFilterClient(''); setFilterAssigned(''); setFilterTitle(''); setFilterCreatedFrom(''); setFilterCreatedTo(''); setFilterDeadlineFrom(''); setFilterDeadlineTo(''); setSelectedStatus('All'); setPage(1); fetchJobs(1); }}
              className="px-4 py-2 bg-gray-200 rounded"
            >
              Clear
            </button>
            <button
              onClick={() => { setPage(1); fetchJobs(1); }}
              className="px-4 py-2 bg-blue-600 text-white rounded"
            >
              Apply
            </button>
          </div>
        </div>
      )}

      {/* Table */}
      {loading ? (
        <div className="text-center py-10 text-gray-800 dark:text-gray-300">Loading...</div>
      ) : (
        <div className="overflow-x-auto backdrop-blur-lg bg-white/5 border dark:border-white/10 rounded-xl shadow-lg">
          <table className="min-w-full text-sm text-black dark:text-white">
            <thead className=" bg-gray-200 dark:bg-white/10 text-primary border-gray-600 ">
              <tr>
                <th className="px-4 py-3 text-left">Title</th>
                <th className="px-4 py-3 text-left">Client</th>
                <th className="px-4 py-3 text-left">Created At</th>
                <th className="px-4 py-3 text-left">Created By</th>
                <th className="px-4 py-3 text-left">Mode</th>
                <th className="px-4 py-3 text-left">Location</th>
                <th className="px-4 py-3 text-left">Type</th>
                <th className="px-4 py-3 text-left">Status</th>
                <th className="px-4 py-3 text-left">Assigned To</th>
                <th className="px-4 py-3 text-left">Deadline</th>
                <th className="px-4 py-3 text-left">Candidates</th>
                <th className="px-4 py-3 text-left">JD</th>
                {(isSales || isAdmin) && <th className="px-4 py-3 text-right">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10 ">
              {jobs.map((job) => (
                <React.Fragment key={job.id}>
                  <tr
                    onClick={() => setExpandedJobId((prev) => (prev === job.id ? null : job.id))}
                    className="cursor-pointer hover:bg- dark:hover:bg-white/5 transition"
                  >
                    <td className="px-4 py-3 font-semibold">{job.title}</td>
                    <td className="px-4 py-3">{job.clients?.name || '-'}</td>
                    <td className="px-4 py-3">{job.created_at ? new Date(job.created_at).toLocaleDateString('en-IN') : 'N/A'}</td>
                    <td className="px-4 py-3">{job.created_by_user?.full_name || job.created_by || 'Unknown'}</td>
                    <td className="px-4 py-3">{job.mode || 'Remote'}</td>
                    <td className="px-4 py-3">{job.location || 'Remote'}</td>
                    <td className="px-4 py-3 capitalize">{job.employment_type}</td>
                    <td className="px-4 py-3">
                      { (isAdmin || isSales) && editingStatusJobId === job.id ? (
                        <select
                          value={job.status}
                          onChange={(e) => {
                            const newStatus = e.target.value;
                            if (newStatus === 'cancelled') {
                              setCancelledJobId(job.id);
                            } else {
                              handleStatusChange(job.id, newStatus);
                            }
                          }}
                          onBlur={() => setEditingStatusJobId(null)}
                          className="bg-gray-800 text-white text-xs rounded px-2 py-1 border border-white/20"
                        >
                          <option value="open">Open</option>
                          <option value="cancelled">Cancelled</option>
                          <option value="speculative">Speculative</option>
                          <option value="closed">Closed</option>
                          <option value="on_hold">On Hold</option>
                          <option value="reopened">Reopened</option>
                          <option value="waiting_for_response">Waiting for Response</option>
                        </select>
                      ) : (
                        <span
                          onClick={() => (isAdmin || isSales) && setEditingStatusJobId(job.id)}
                          className={`px-3 py-1 rounded-full text-xs font-semibold cursor-pointer ${
                            job.status === 'open' || job.status === 'reopened'
                              ? 'bg-green-600/20 text-green-400'
                              : job.status === 'cancelled' || job.status === 'closed'
                              ? 'bg-red-600/20 text-red-400'
                              : 'bg-yellow-600/20 text-yellow-400'
                          }`}
                        >
                          {job.status}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {usersList.find((u) => u.id === job.assigned_to)?.full_name || job.assigned_to || 'Not Assigned'}
                    </td>
                    <td className={`px-4 py-3 ${job.deadline && new Date(job.deadline) < new Date() ? 'text-red-500 font-semibold' : ''}`}>
                      {job.deadline ? new Date(job.deadline).toLocaleDateString('en-IN') : 'N/A'}
                    </td>
                    <td className="px-4 py-3">{job.candidates?.[0]?.count || 0}</td>
                    <td className="px-4 py-3 text-center">
                      {job.jd_url && (
                        <button
                          onClick={(e) => { e.stopPropagation(); viewJDFile(job.jd_url); }}
                          className="text-xs text-blue-400 border border-blue-400 px-2 py-1 rounded hover:bg-blue-500 hover:text-white"
                        >
                          JD
                        </button>
                      )}
                    </td>
                    {(isSales || isAdmin) && (
                      <td className="px-4 py-3 text-right flex justify-end gap-2">
                        <button
                          onClick={(e) => { e.stopPropagation(); setEditingJob(job); setIsModalOpen(true); }}
                          className="text-blue-400 hover:text-blue-600 transition"
                        >
                          <PencilIcon className="w-5 h-5" />
                        </button>
                        <button
                          onClick={(e) => { e.stopPropagation(); handleDeleteJob(job.id); }}
                          className="text-red-400 hover:text-red-600 transition"
                        >
                          <TrashIcon className="w-5 h-5" />
                        </button>
                      </td>
                    )}
                  </tr>

                  {expandedJobId === job.id && (
                    <tr className="bg-white/5">
                      <td colSpan="12" className="px-6 py-4">
                        <div className="flex justify-between items-start gap-6">
                          <div>
                            <p className="text-gray-800 dark:text-gray-300 text-sm mb-1"><strong>Comment:</strong> {job.comment || 'N/A'}</p>
                            <p className="text-gray-800 dark:text-gray-300 text-sm mb-1"><strong>Positions:</strong> {job.positions || '1'}</p>
                            <div className="bg-gray-800 text-gray-200 text-sm p-3 rounded-lg max-w-6xl h-40 overflow-y-auto whitespace-pre-wrap leading-relaxed">{job.jd_text || 'N/A'}</div>
                            <p className="text-gray-800 dark:text-gray-300 text-sm mb-1"><strong>Rate Type:</strong> {job.rate_type || 'N/A'}</p>
                            <p className="text-gray-800 dark:text-gray-300 text-sm mb-6"><strong>Budget:</strong> {job.currency && job.salary_min && job.salary_max ? `${job.currency} ${job.salary_min}-${job.salary_max} ${job.unit}` : 'N/A'}</p>

                            {job.status === 'cancelled' && (
                              <div className="flex justify-end mt-2">
                                <div className="text-red-500 text-sm px-3 py-2 border border-red-500 rounded-lg bg-red-500/10 max-w-xs text-right">
                                  <p><strong>Cancelled By:</strong> {job.cancelled_by || 'N/A'}</p>
                                  <p><strong>Reason:</strong> {job.cancel_reason || 'N/A'}</p>
                                </div>
                              </div>
                            )}

                            <Link to={`/aligned-candidates/${job.id}`} className="text-white bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded-lg">View Aligned Candidates</Link>
                          </div>

                          <div className="flex flex-col gap-2">
                            {(((isRecruiter && job.assigned_to === user.id) || isLead || isAdmin) || (job.deadline && new Date() > new Date(job.deadline))) && (
                              <button onClick={() => setAligningCandidatesJobId(job.id)} className="text-white bg-indigo-600 hover:bg-indigo-700 px-4 py-2 rounded-lg text-sm">➕ Align Candidate</button>
                            )}

                            {(isAdmin || isLead) && (
                              <>
                                <button onClick={() => setAssigningJobId(job.id)} className="text-white bg-yellow-600 hover:bg-yellow-700 px-4 py-2 rounded-lg text-sm">👤 Assign To</button>
                                {assigningJobId === job.id && (
                                  <div className="flex gap-2 items-center mt-2">
                                    <select value={selectedUserId} onChange={(e) => setSelectedUserId(e.target.value)} className="bg-gray-800 text-white border border-white/20 rounded px-3 py-1 text-sm">
                                      <option value="">Select user</option>
                                      {usersList.filter((u) => u.role === 'recruiter' || u.role === 'lead').map((u) => (
                                        <option key={u.id} value={u.id}>{u.full_name || u.email}</option>
                                      ))}
                                    </select>
                                    <button onClick={handleAssignTo} className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-1 rounded text-sm">✅ Confirm</button>
                                    <button onClick={() => { setAssigningJobId(null); setSelectedUserId(''); }} className="bg-red-600 hover:bg-red-700 text-white px-2 py-1 rounded text-sm">⤫</button>
                                  </div>
                                )}
                              </>
                            )}
                          </div>
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              ))}

              {jobs.length === 0 && (
                <tr>
                  <td colSpan="13" className="px-4 py-6 text-center text-gray-500">No jobs found.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination */}
      <div className="flex justify-center items-center gap-4 mt-4">
        <button onClick={goPrev} disabled={page === 1} className="px-3 py-1 rounded bg-gray-200 dark:bg-white/10 disabled:opacity-50">Prev</button>
        <span>Page {page} of {totalPages}</span>
        <button onClick={goNext} disabled={page >= totalPages} className="px-3 py-1 rounded bg-gray-200 dark:bg-white/10 disabled:opacity-50">Next</button>
      </div>

      {/* JD Preview Modal */}
      {viewingJDUrl && (
        <div className="fixed inset-0 bg-black bg-opacity-80 z-50 flex items-center justify-center">
          <div className="bg-white p-4 rounded-lg w-full max-w-4xl h-[80%] relative">
            <button onClick={() => setViewingJDUrl(null)} className="absolute top-2 right-2 bg-red-500 text-white px-2 py-1 rounded">✕</button>
            <iframe src={viewingJDUrl} title="JD Preview" className="w-full h-full border-0" />
          </div>
        </div>
      )}

      {/* Other Modals */}
      {isModalOpen && (
        <JobModal job={editingJob} clients={clients} user={user} onClose={() => { setIsModalOpen(false); setEditingJob(null); }} onSave={() => { fetchJobs(); setIsModalOpen(false); setEditingJob(null); }} />
      )}

      {aligningCandidatesJobId && (
        <AlignCandidatesModal job={jobs.find((j) => j.id === aligningCandidatesJobId)} onClose={() => { setAligningCandidatesJobId(null); fetchJobs(); }} onAligned={() => { setAligningCandidatesJobId(null); fetchJobs(); }} />
      )}

      {candidatesModal.open && <CandidateModal job={candidatesModal.job} onClose={() => setCandidatesModal({ open: false, job: null })} />}

      {feedbackModal.open && <FeedbackModal candidateId={feedbackModal.candidateId} onClose={() => setFeedbackModal({ open: false, candidateId: null })} />}

      {/* Cancel Modal */}
      {cancelledJobId && (
        <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-40">
          <div className="bg-white p-6 rounded-lg shadow-lg w-[400px]">
            <h2 className="text-xl font-bold mb-4">Cancel Job</h2>

            <label className="block mb-2 font-medium">Cancelled By:</label>
            <select value={cancelledBy} onChange={(e) => setCancelledBy(e.target.value)} className="border px-3 py-2 rounded w-full mb-3">
              <option value="">Select</option>
              <option value="Client">Client</option>
              <option value="Recruiter">Recruiter</option>
              <option value="Sales">Sales</option>
              <option value="Other">Other</option>
            </select>

            {cancelledBy === 'Other' && <input type="text" placeholder="Enter who cancelled" value={customReason} onChange={(e) => setCustomReason(e.target.value)} className="border px-3 py-2 rounded w-full mb-3" />}

            <label className="block mb-2 font-medium">Reason:</label>
            <input type="text" placeholder="Enter cancellation reason" value={cancelReason} onChange={(e) => setCancelReason(e.target.value)} className="border px-3 py-2 rounded w-full mb-4" />

            <div className="flex justify-end gap-3">
              <button onClick={() => { setCancelledJobId(null); setCancelledBy(''); setCustomReason(''); setCancelReason(''); }} className="bg-gray-300 px-4 py-2 rounded-lg hover:bg-gray-400">Cancel</button>
              <button onClick={async () => {
                if (!cancelledBy.trim()) { toast.error('Please select who cancelled the job.'); return; }
                if (cancelledBy === 'Other' && !customReason.trim()) { toast.error('Please enter who cancelled the job.'); return; }
                if (!cancelReason.trim()) { toast.error('Please provide a cancellation reason.'); return; }

                const cancelledByFinal = cancelledBy === 'Other' ? customReason.trim() : cancelledBy;
                await handleStatusChange(cancelledJobId, 'cancelled', { cancelled_by: cancelledByFinal, cancel_reason: cancelReason.trim() });
                toast.success('Job cancelled successfully.');
                setCancelledJobId(null); setCancelledBy(''); setCustomReason(''); setCancelReason('');
              }} className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg transition">Confirm Cancel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Jobs;