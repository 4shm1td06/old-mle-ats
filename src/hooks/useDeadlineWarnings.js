import { useEffect, useState } from 'react';

const useDeadlineWarnings = (supabase, user, userRole) => {
  const [jobsWithNoProfiles, setJobsWithNoProfiles] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!supabase || !user || !userRole) return;

    const fetchWarnings = async () => {
      setLoading(true);
      try {
        const today = new Date();
        const tomorrow = new Date(today);
        tomorrow.setDate(today.getDate() + 1);

        const deadlineFilter = tomorrow.toISOString().split('T')[0];

        // Step 1: Fetch jobs with deadlines today or tomorrow
        const { data: jobs, error: jobsError } = await supabase
          .from('jobs')
          .select('id, title, deadline, assigned_to(id)')
          .lte('deadline', deadlineFilter);

        if (jobsError) {
          console.error('Error fetching jobs:', jobsError);
          return;
        }

        // Step 2: Fetch applications
        const { data: applications, error: appsError } = await supabase
          .from('applications')
          .select('job_id');

        if (appsError) {
          console.error('Error fetching applications:', appsError);
          return;
        }

        const submittedJobIds = new Set(applications.map(a => a.job_id));
        const unsubmittedJobs = jobs.filter(job => !submittedJobIds.has(job.id));

        const todayStr = today.toDateString();
        const tomorrowStr = tomorrow.toDateString();

        const deadlineJobs = unsubmittedJobs.filter(job => {
          const deadlineDate = new Date(job.deadline).toDateString();

          if (userRole === 'admin') {
            return deadlineDate === todayStr || deadlineDate === tomorrowStr;
          }

          if (userRole === 'recruiter') {
            return (
              job.assigned_to?.id === user.id &&
              (deadlineDate === todayStr || deadlineDate === tomorrowStr)
            );
          }

          return false;
        });

        setJobsWithNoProfiles(deadlineJobs);
      } catch (err) {
        console.error('Unexpected error fetching warnings:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchWarnings();
  }, [supabase, user, userRole]);

  return { jobsWithNoProfiles, loading };
};

export default useDeadlineWarnings;
