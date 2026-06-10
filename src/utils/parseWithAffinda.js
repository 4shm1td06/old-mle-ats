export const parseWithAffinda = async (file) => {
  const formData = new FormData();
  formData.append("file", file);

  const response = await fetch("https://api.affinda.com/v2/resumes", {
    method: "POST",
    headers: {
      Authorization: "Bearer aff_915d819e59875b92914154bb4a9477653ca3f402"
    },
    body: formData
  });

  if (!response.ok) throw new Error("Affinda parsing failed");

  const result = await response.json();
  const data = result.data;

  // Extract Jobs
  const jobs = data.jobs || [];
  const currentJob = jobs.find(j => !j.endDate) || jobs[0] || {};
  const current_position = currentJob.jobTitle || '';
  const current_company = currentJob.organization || '';

  const previousJobs = jobs
    .filter(j => j !== currentJob)
    .slice(0, 3)
    .map(job => {
      const start = job.startDate ? new Date(job.startDate) : null;
      const end = job.endDate ? new Date(job.endDate) : new Date();
      const years = start && end ? ((end - start) / (1000 * 60 * 60 * 24 * 365)).toFixed(1) : 'N/A';
      return {
        title: job.jobTitle || '',
        company: job.organization || '',
        duration_years: years
      };
    });

  return {
    first_name: data.name?.first || '',
    last_name: data.name?.last || '',
    email: data.emails?.[0] || '',
    phone: data.phoneNumbers?.[0] || '',
    current_position,
    current_company,
    experience_years: data.totalYearsExperience?.toString() || '',
    skills: data.skills?.map(s => s.name).join(', ') || '',
    linkedin_url: data.links?.linkedin || '',
    portfolio_url: data.links?.portfolio || '',
    previous_jobs: previousJobs
  };
};
export default parseWithAffinda;
