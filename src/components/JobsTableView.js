import React from "react";
import { PencilIcon, TrashIcon } from "@heroicons/react/24/outline";

const JobsTableView = ({
  filteredJobs = [],
  userList = [],
  isAdmin = false,
  isSales = false,
  editingStatusJobId,
  setEditingStatusJobId,
  setCancelledJobId,
  handleStatusChange,
  setEditingJob,
  setIsModalOpen,
  handleDeleteJob,
  viewJDFile,
}) => {
  return (
    <table className="min-w-full text-sm text-black dark:text-white">
      <thead className="bg-gray-200 dark:bg-white/10 text-primary border-gray-600">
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
          {(isSales || isAdmin) && (
            <th className="px-4 py-3 text-right">Actions</th>
          )}
        </tr>
      </thead>
      <tbody className="divide-y divide-white/10">
        {filteredJobs.map((job) => (
          <tr
            key={job.id}
            className="cursor-pointer hover:bg-gray-100 dark:hover:bg-white/5 transition"
          >
            <td className="px-4 py-3 font-semibold">{job.title}</td>
            <td className="px-4 py-3">{job.clients?.name || "-"}</td>
            <td className="px-4 py-3">
              {new Date(job.created_at).toLocaleDateString("en-IN")}
            </td>
            <td className="px-4 py-3">
              {job.created_by_user?.full_name || job.created_by || "Unknown"}
            </td>
            <td className="px-4 py-3">{job.mode || "Remote"}</td>
            <td className="px-4 py-3">{job.location || "Remote"}</td>
            <td className="px-4 py-3 capitalize">{job.employment_type}</td>
            <td className="px-4 py-3">
              {(isAdmin || isSales) && editingStatusJobId === job.id ? (
                <select
                  value={job.status}
                  onChange={(e) => {
                    const newStatus = e.target.value;
                    if (newStatus === "cancelled") {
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
                  onClick={() =>
                    (isAdmin || isSales) && setEditingStatusJobId(job.id)
                  }
                  className={`px-3 py-1 rounded-full text-xs font-semibold cursor-pointer ${
                    job.status === "open" || job.status === "reopened"
                      ? "bg-green-600/20 text-green-400"
                      : job.status === "cancelled" || job.status === "closed"
                      ? "bg-red-600/20 text-red-400"
                      : "bg-yellow-600/20 text-yellow-400"
                  }`}
                >
                  {job.status}
                </span>
              )}
            </td>
            <td className="px-4 py-3">
              {userList.find((u) => u.id === job.assigned_to)?.full_name ||
                job.assigned_to ||
                "Not Assigned"}
            </td>
            <td
              className={`px-4 py-3 ${
                job.deadline && new Date(job.deadline) < new Date()
                  ? "text-red-500 font-semibold"
                  : ""
              }`}
            >
              {job.deadline
                ? new Date(job.deadline).toLocaleDateString("en-IN")
                : "N/A"}
            </td>
            <td className="px-4 py-3">{job.candidates?.[0]?.count || 0}</td>
            <td className="px-4 py-3 text-center">
              {job.jd_url && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    viewJDFile(job.jd_url);
                  }}
                  className="text-xs text-blue-400 border border-blue-400 px-2 py-1 rounded hover:bg-blue-500 hover:text-white"
                >
                  JD
                </button>
              )}
            </td>
            {(isSales || isAdmin) && (
              <td className="px-4 py-3 text-right flex justify-end gap-2">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setEditingJob(job);
                    setIsModalOpen(true);
                  }}
                  className="text-blue-400 hover:text-blue-600 transition"
                >
                  <PencilIcon className="w-5 h-5" />
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDeleteJob(job.id);
                  }}
                  className="text-red-400 hover:text-red-600 transition"
                >
                  <TrashIcon className="w-5 h-5" />
                </button>
              </td>
            )}
          </tr>
        ))}
        {filteredJobs.length === 0 && (
          <tr>
            <td
              colSpan="12"
              className="px-4 py-6 text-center text-gray-500"
            >
              No jobs found.
            </td>
          </tr>
        )}
      </tbody>
    </table>
  );
};

export default JobsTableView;
