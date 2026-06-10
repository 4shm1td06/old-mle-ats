import React from "react";
import { PencilIcon, TrashIcon, EyeIcon } from "@heroicons/react/24/outline";

const JobsCardView = ({
  filteredJobs = [],
  selectedJobs,
  toggleSelectJob,
  setViewingJob,
  isSales,
  isAdmin,
  setEditingJob,
  setIsModalOpen,
  handleDeleteJob,
  page,
  pages,
  totalCount,
  gotoFirst,
  gotoPrev,
  gotoNext,
  gotoLast,
  user,
  isRecruiter,
  isLead,
  setAssigningJobId,
  assigningJobId,
  selectedUserId,
  setSelectedUserId,
  handleAssignTo,
}) => {
  return (
    <>
      {filteredJobs.map((job) => (
        <div
          key={job.id}
          className="bg-white/5 dark:bg-gray-800 rounded-2xl p-5 shadow-md relative hover:shadow-lg transition"
        >
          <div className="absolute left-4 top-4">
            <input
              type="checkbox"
              checked={selectedJobs.has(job.id)}
              onChange={() => toggleSelectJob(job.id)}
            />
          </div>

          {/* Badges */}
          <div className="flex gap-2 mb-3">
            <span
              className={`px-2 py-1 rounded-full text-xs font-semibold ${
                job.status === "open" || job.status === "reopened"
                  ? "bg-green-600/20 text-green-300"
                  : job.status === "cancelled" || job.status === "closed"
                  ? "bg-red-600/20 text-red-300"
                  : "bg-yellow-600/20 text-yellow-300"
              }`}
            >
              {job.status}
            </span>
            {job.employment_type && (
              <span className="px-2 py-1 rounded-full text-xs font-semibold bg-blue-600/10 text-blue-300">
                {job.employment_type}
              </span>
            )}
            {job.mode && (
              <span className="px-2 py-1 rounded-full text-xs font-semibold bg-yellow-600/10 text-yellow-300">
                {job.mode}
              </span>
            )}
          </div>

          {/* Title */}
          <h3 className="text-lg font-bold mb-1">{job.title}</h3>

          {/* Meta row */}
          <div className="text-sm text-gray-300 mb-3 space-y-1">
            <div>
              <strong>Location:</strong> {job.location || "Remote"}
            </div>
            <div>
              <strong>Experience:</strong>{" "}
              {job.experience || job.experience_min
                ? job.experience ||
                  `${job.experience_min || ""}-${job.experience_max || ""} yrs`
                : "N/A"}
            </div>
            <div>
              <strong>Candidates:</strong> {job.candidates?.[0]?.count || 0}
            </div>
          </div>

          {/* Footer actions */}
          <div className="flex justify-between items-center mt-4">
            <div className="text-sm text-gray-400">
              <div>
                Posted: {job.created_by_user?.full_name || "NA"} on{" "}
                {job.created_at
                  ? new Date(job.created_at).toLocaleDateString("en-IN")
                  : "N/A"}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setViewingJob(job)}
                className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-1.5 rounded-lg text-sm flex items-center gap-2"
              >
                <EyeIcon className="w-4 h-4" /> View Job
              </button>

              {(isSales || isAdmin) && (
                <>
                  <button
                    onClick={() => {
                      setEditingJob(job);
                      setIsModalOpen(true);
                    }}
                    className="p-2 rounded-md hover:bg-white/5"
                  >
                    <PencilIcon className="w-5 h-5 text-sky-400" />
                  </button>
                  <button
                    onClick={() => handleDeleteJob(job.id)}
                    className="p-2 rounded-md hover:bg-white/5"
                  >
                    <TrashIcon className="w-5 h-5 text-red-400" />
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      ))}

      {filteredJobs.length === 0 && (
        <div className="col-span-full text-center text-gray-500 py-10">
          No jobs found.
        </div>
      )}

      {/* Pagination */}
      <div className="flex justify-between items-center mt-6">
        <div className="text-sm text-gray-400">
          Showing page {page + 1} of {pages || 1} — {totalCount} result(s)
        </div>
        <div className="flex gap-2">
          <button
            onClick={gotoFirst}
            disabled={page === 0}
            className="px-3 py-1 border rounded disabled:opacity-50"
          >
            First
          </button>
          <button
            onClick={gotoPrev}
            disabled={page === 0}
            className="px-3 py-1 border rounded disabled:opacity-50"
          >
            Prev
          </button>
          <button
            onClick={gotoNext}
            disabled={page >= pages - 1}
            className="px-3 py-1 border rounded disabled:opacity-50"
          >
            Next
          </button>
          <button
            onClick={gotoLast}
            disabled={page >= pages - 1}
            className="px-3 py-1 border rounded disabled:opacity-50"
          >
            Last
          </button>
        </div>
      </div>
    </>
  );
};

export default JobsCardView;
