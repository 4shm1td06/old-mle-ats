import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useSupabase } from '../contexts/SupabaseContext';
import { EyeIcon } from 'lucide-react';

const AlignedCandidates = () => {
  const { jobId } = useParams();
  const { supabase } = useSupabase();
  const [candidates, setCandidates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingStatus, setEditingStatus] = useState({});

  useEffect(() => {
    if (jobId) fetchAlignedCandidates();
  }, [jobId]);

  const fetchAlignedCandidates = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('applications')
      .select(`
        id, job_id, status, applied_at, candidate_id, created_by,
        l1_result, l2_result, rejection_reason, onboarding_date,
        candidates (first_name, last_name, email, phone, resume_url),
        users:created_by (id, full_name, role),
        jobs (id, title)
      `)
      .eq('job_id', jobId);

    if (error) {
      console.error('Error fetching candidates:', error.message);
      setCandidates([]);
    } else {
      setCandidates(data || []);
    }
    setLoading(false);
  };

  const handleUpdate = async (id, field, value) => {
    const { error } = await supabase
      .from('applications')
      .update({ [field]: value })
      .eq('id', id);

    if (error) {
      alert(`Failed to update ${field}: ${error.message}`);
    } else {
      setCandidates((prev) =>
        prev.map((cand) => (cand.id === id ? { ...cand, [field]: value } : cand))
      );
    }

    setEditingStatus((prev) => ({
      ...prev,
      [`${id}_${field}`]: false,
    }));
  };

  const toggleEdit = (id, field) => {
    setEditingStatus((prev) => ({
      ...prev,
      [`${id}_${field}`]: true,
    }));
  };

  return (
    <div className="p-6 text-white">
      <h1 className="text-2xl font-bold mb-4 text-blue-400">
        Aligned Candidates for Job
      </h1>

      {loading ? (
        <p className="text-gray-300">Loading...</p>
      ) : candidates.length === 0 ? (
        <p className="text-gray-400">No aligned candidates found.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full bg-white/5 border border-white/10 text-sm rounded-xl">
            <thead className="bg-gray-200 dark:bg-gray-800 text-blue-300">
              <tr>
                <th className="px-4 py-3 text-left">Name</th>
                <th className="px-4 py-3 text-left">Email</th>
                <th className="px-4 py-3 text-left">Contact</th>
                <th className="px-4 py-3 text-left">Job Title</th>
                <th className="px-4 py-3 text-left">Status</th>
                <th className="px-4 py-3 text-left">Rejection Reason</th>
                <th className="px-4 py-3 text-left">Onboarding Date</th>
                <th className="px-4 py-3 text-left">Aligned By</th>
                <th className="px-4 py-3 text-left">Date</th>
                <th className="px-4 py-3 text-left">Resume</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {candidates.map((cand) => (
                <tr key={cand.id}>
                  <td className="px-4 py-2 text-gray-800 dark:text-white">
                    {cand.candidates?.first_name} {cand.candidates?.last_name}
                  </td>
                  <td className="px-4 py-2 text-gray-800 dark:text-white">{cand.candidates?.email || '-'}</td>
                  <td className="px-4 py-2 text-gray-800 dark:text-white">{cand.candidates?.phone || '-'}</td>
                  <td className="px-4 py-2 text-gray-800 dark:text-white">{cand.jobs?.title || '-'}</td>

                  {/* Status */}
                  <td className="px-4 py-2">
                    {editingStatus[`${cand.id}_status`] ? (
                      <select
                        className="bg-gray-800 text-white text-xs rounded px-2 py-1 border border-white/20"
                        value={cand.status}
                        onChange={(e) => handleUpdate(cand.id, 'status', e.target.value)}
                        onBlur={() => toggleEdit(null)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            handleUpdate(cand.id, 'status', e.target.value);
                          }
                        }}
                      >
                        <option value="shared">Shared</option>
                        <option value="l1_aligned">L1 aligned</option>
                        <option value="l1_passed">L1 passed</option>
                        <option value="l2_aligned">L2 aligned</option>
                        <option value="l2_passed">L2 passed</option>
                        <option value="onboarding">Onboarding</option>
                        <option value="rejected">Rejected</option>
                      </select>
                    ) : (
                      <span
                        onClick={() => toggleEdit(cand.id, 'status')}
                        className={`px-3 py-1 rounded-full text-xs font-semibold cursor-pointer ${
                          cand.status === 'onboarding' || cand.status === 'l1_passed' || cand.status === 'l2_passed'
                            ? 'bg-green-600/20 text-green-400'
                            : cand.status === 'rejected'
                            ? 'bg-red-600/20 text-red-400'
                            : cand.status === 'l1_aligned' || cand.status === 'l2_aligned'
                            ? 'bg-orange-600/20 text-orange-400'
                            : cand.status === 'shared'
                            ? 'bg-yellow-600/20 text-yellow-400'
                            : ''
                        }`}
                      >
                        {cand.status}
                      </span>
                    )}
                  </td>

                  {/* Rejection Reason */}
                  <td className="px-4 py-2">
                    {cand.status === 'rejected' ? (
                      editingStatus[`${cand.id}_rejection_reason`] ? (
                        <input
                          type="text"
                          className="bg-gray-800 text-white px-2 py-1 rounded border border-white/10 w-full"
                          autoFocus
                          value={cand.rejection_reason || ''}
                          onChange={(e) =>
                            setCandidates((prev) =>
                              prev.map((c) =>
                                c.id === cand.id ? { ...c, rejection_reason: e.target.value } : c
                              )
                            )
                          }
                          onBlur={(e) =>
                            handleUpdate(cand.id, 'rejection_reason', e.target.value)
                          }
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              handleUpdate(cand.id, 'rejection_reason', e.target.value);
                            }
                          }}
                        />
                      ) : (
                        <span
                          onClick={() =>
                            setEditingStatus((prev) => ({
                              ...prev,
                              [`${cand.id}_rejection_reason`]: true,
                            }))
                          }
                          className="cursor-pointer text-red-300 underline"
                        >
                          {cand.rejection_reason || 'Add reason'}
                        </span>
                      )
                    ) : (
                      <span className="text-gray-500">-</span>
                    )}
                  </td>

                  {/* Onboarding Date */}
                  <td className="px-4 py-2">
                    {cand.status === 'onboarding' ? (
                      editingStatus[`${cand.id}_onboarding_date`] ? (
                        <input
                          type="date"
                          className="bg-gray-800 text-white px-2 py-1 rounded border border-white/10"
                          autoFocus
                          value={
                            cand.onboarding_date
                              ? new Date(cand.onboarding_date).toISOString().split('T')[0]
                              : ''
                          }
                          onChange={(e) =>
                            setCandidates((prev) =>
                              prev.map((c) =>
                                c.id === cand.id
                                  ? { ...c, onboarding_date: e.target.value }
                                  : c
                              )
                            )
                          }
                          onBlur={(e) =>
                            handleUpdate(cand.id, 'onboarding_date', e.target.value)
                          }
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              handleUpdate(cand.id, 'onboarding_date', e.target.value);
                            }
                          }}
                        />
                      ) : (
                        <span
                          onClick={() =>
                            setEditingStatus((prev) => ({
                              ...prev,
                              [`${cand.id}_onboarding_date`]: true,
                            }))
                          }
                          className="cursor-pointer text-blue-300 underline"
                        >
                          {cand.onboarding_date
                            ? new Date(cand.onboarding_date).toLocaleDateString()
                            : 'Add date'}
                        </span>
                      )
                    ) : (
                      <span className="text-gray-500">-</span>
                    )}
                  </td>

                  <td className="px-4 py-2 text-gray-800 dark:text-white">{cand.users?.full_name || 'Unknown'}</td>
                  <td className="px-4 py-2 text-gray-800 dark:text-white">
                    {cand.applied_at
                      ? new Date(cand.applied_at).toLocaleDateString()
                      : '-'}
                  </td>

                  <td className="px-4 py-2">
                    {cand.candidates?.resume_url ? (
                      <a
                        href={cand.candidates.resume_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-400 hover:underline flex items-center"
                      >
                        <EyeIcon className="w-4 h-4 mr-1" /> View
                      </a>
                    ) : (
                      <span className="text-gray-500">N/A</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default AlignedCandidates;
