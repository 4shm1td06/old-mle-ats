import React, { useEffect, useState, useMemo } from 'react';
import { XMarkIcon, CheckIcon } from '@heroicons/react/24/outline';
import { format, parseISO, isValid } from 'date-fns';
import groupBy from 'lodash.groupby';
import { useSupabase } from '../contexts/SupabaseContext';

const getAssignedId = assigned =>
  typeof assigned === 'object' ? assigned?.id : assigned;

const DeadlineWarningModal = ({ jobs = [], isOpen, onClose }) => {
  const [usersList, setUsersList] = useState([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const { supabase } = useSupabase();

  useEffect(() => {
    const fetchUsers = async () => {
      if (!isOpen || !supabase || jobs.length === 0) return;

      const assignedUserIds = [
        ...new Set(
          jobs.map(job => getAssignedId(job.assigned_to)).filter(Boolean)
        ),
      ];

      if (assignedUserIds.length === 0) return;

      setLoadingUsers(true);
      const { data, error } = await supabase
        .from('users')
        .select('id, full_name')
        .in('id', assignedUserIds);

      if (error) {
        console.error('Error fetching users:', error);
      } else {
        setUsersList(data);
      }
      setLoadingUsers(false);
    };

    fetchUsers();
  }, [supabase, jobs, isOpen]);

  const groupedJobs = useMemo(() => {
    return groupBy(
      jobs.filter(job => isValid(new Date(job.deadline))),
      job => format(parseISO(job.deadline), 'dd MMM yyyy')
    );
  }, [jobs]);

  if (!isOpen || jobs.length === 0) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-40">
      <div className="bg-white rounded-lg shadow-lg w-full max-w-xl p-6">
        {/* Header */}
        <div className="flex justify-between items-center border-b pb-2">
          <h2 className="text-lg font-semibold text-red-600">
            🚨 Deadline Alert: No Profile(s) Submitted
          </h2>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-700">
            <XMarkIcon className="h-5 w-5" />
          </button>
        </div>

        {/* Description */}
        <p className="mt-4 text-sm text-gray-700">
          The following job(s) have a deadline today or tomorrow, but no candidate profile has been submitted yet:
        </p>

        {/* Job List */}
        <div className="mt-4 space-y-4 max-h-80 overflow-y-auto pr-2">
          {loadingUsers ? (
            <p className="text-gray-500 text-sm italic">Loading assigned users...</p>
          ) : (
            Object.entries(groupedJobs).map(([deadline, jobsOnDate]) => (
              <div key={deadline}>
                <div className="text-sm font-semibold text-red-500 mb-1">
                  🗓 Deadline: {deadline}
                </div>
                <ul className="list-disc list-inside text-gray-900 font-medium space-y-1">
                  {jobsOnDate.map(job => {
                    const assignedId = getAssignedId(job.assigned_to);
                    const assignedUser = usersList.find(u => u.id === assignedId)?.full_name;

                    return (
                      <li key={job.id}>
                        {job.title}{' '}
                        <span className="text-sm text-gray-600">
                          (Assigned to: {assignedUser || 'Unassigned'})
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        <div className="mt-6 flex justify-end">
          <button
            onClick={onClose}
            className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 flex items-center gap-2"
          >
            <CheckIcon className="h-4 w-4" /> Got it
          </button>
        </div>
      </div>
    </div>
  );
};

export default DeadlineWarningModal;
