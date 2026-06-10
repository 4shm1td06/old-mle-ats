import React, { useState, useEffect } from 'react';
import { useSupabase } from '../contexts/SupabaseContext';
import { XMarkIcon } from '@heroicons/react/24/outline';
import ClientModal from './ClientModal';
import FloatingCitySelect from './ui/FloatingMenuSelect';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';
import { addDays } from 'date-fns';


const JobModal = ({ job, clients = [], onClose, onSave }) => {
  const { supabase, user } = useSupabase();

  const [formData, setFormData] = useState({
    title: '',
    client_id: '',
    mode: '',
    location: '',
    employment_type: 'FTE',
    salary_min: '',
    salary_max: '',
    status: 'open',
    assigned_to: '',
    currency: '₹',
    rate_type: 'monthly',
    positions: 1,
    unit: '',
    account_type: '',
    comment: '',
    jd_url: null,
    jd_text: '',
    jd_type: 'upload',
    deadline: null,
  });

  const [clientList, setClientList] = useState(clients);
  const [openClientModal, setOpenClientModal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [usersList, setUsersList] = useState([]);
  const [selectedCities, setSelectedCities] = useState([]);
  const [jdFile, setJdFile] = useState(null);

  const refreshAllData = async () => {
    await Promise.all([fetchClients(), fetchUsers()]);

    if (job) {
      const { data: freshJob, error } = await supabase
        .from('jobs')
        .select('*')
        .eq('id', job.id)
        .single();

      if (!error && freshJob) {
        setFormData({
          ...formData,
          title: freshJob.title || '',
          client_id: freshJob.client_id || '',
          mode: freshJob.mode || '',
          location: freshJob.location || '',
          employment_type: freshJob.employment_type || 'FTE',
          salary_min: freshJob.salary_min || '',
          salary_max: freshJob.salary_max || '',
          status: freshJob.status || 'open',
          assigned_to: freshJob.assigned_to || '',
          currency: freshJob.currency || '₹',
          rate_type: freshJob.rate_type || 'monthly',
          unit: freshJob.unit || '',
          account_type: freshJob.account_type || '',
          positions: freshJob.positions || 1,
          comment: freshJob.comment || '',
          jd_url: freshJob.jd_url || null,
          jd_text: freshJob.jd_text || '',
          jd_type: freshJob.jd_text ? 'text' : 'upload',
          deadline: freshJob.deadline ? new Date(freshJob.deadline) : null,
        });

        if (freshJob.location) {
          const cities = freshJob.location.split(';').map((loc) => loc.trim());
          setSelectedCities(cities.map((city) => ({ value: city, label: city })));
        }
      }
    }
  };

  useEffect(() => {
    if (job) {
      setFormData((prev) => ({
        ...prev,
        title: job.title || '',
        client_id: job.client_id || '',
        mode: job.mode || '',
        location: job.location || '',
        employment_type: job.employment_type || 'FTE',
        salary_min: job.salary_min || '',
        salary_max: job.salary_max || '',
        status: job.status || 'open',
        assigned_to: job.assigned_to || '',
        currency: job.currency || '₹',
        rate_type: job.rate_type || 'monthly',
        unit: job.unit || '',
        account_type: job.account_type || '',
        positions: job.positions || 1,
        comment: job.comment || '',
        jd_url: job.jd_url || null,
        jd_text: job.jd_text || '',
        jd_type: job.jd_text ? 'text' : 'upload',
        deadline: job.deadline ? new Date(job.deadline) : null,
      }));

      if (job.location) {
        const cities = job.location.split(';').map((loc) => loc.trim());
        setSelectedCities(cities.map((city) => ({ value: city, label: city })));
      }
    }
  }, [job]);

  useEffect(() => {
    fetchClients();
    fetchUsers();
  }, []);

  const fetchClients = async () => {
    const { data, error } = await supabase.from('clients').select('*');
    if (error) console.error('Error fetching clients:', error.message);
    else setClientList(data || []);
  };

  const fetchUsers = async () => {
    const { data, error } = await supabase.from('users').select('id, full_name');
    if (error) console.error('Error fetching users:', error.message);
    else setUsersList(data || []);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === 'client_id' && value === 'add-client') {
      setOpenClientModal(true);
      setFormData((prev) => ({ ...prev, client_id: '' }));
    } else {
      setFormData((prev) => ({ ...prev, [name]: value }));
    }
  };

  const handleCitiesChange = (selectedOptions) => {
    setSelectedCities(selectedOptions || []);
    setFormData((prev) => ({
      ...prev,
      location: (selectedOptions || []).map((c) => c.value).join('; '),
    }));
  };

  const getAdminEmails = async () => {
  const { data, error } = await supabase
    .from('users')
    .select('email')
    .eq('role', 'admin');

  if (error) {
    console.error('Error fetching admin users:', error.message);
    return [];
  }

  return data.map((user) => user.email);
};

// this function handles the form submission and email sending for job creation or update
  const handleSubmit = async (e) => {
  e.preventDefault();
  setLoading(true);

  let jd_url = job?.jd_url || null;

  try {
    // ✅ Upload JD if needed
    if (formData.jd_type === 'upload' && jdFile instanceof File) {
      const fileExt = jdFile.name.split('.').pop();
      const fileName = `jd_${Date.now()}.${fileExt}`;
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('job-descriptions')
        .upload(fileName, jdFile, {
          cacheControl: '3600',
          upsert: false,
        });

      if (uploadError) throw uploadError;
      jd_url = uploadData.path;
    }

    // ✅ Prepare job data
    const jobData = {
      ...formData,
      client_id: formData.client_id || null,
      assigned_to: formData.assigned_to || null,
      mode: formData.mode || null,
      created_by: user?.id || null,
      salary_min: formData.salary_min ? parseInt(formData.salary_min, 10) : null,
      salary_max: formData.salary_max ? parseInt(formData.salary_max, 10) : null,
      deadline: formData.deadline ? formData.deadline.toISOString() : null,
      jd_url: jd_url || null,
      jd_text: formData.jd_type === 'text' ? formData.jd_text : null,
    };

    // ✅ Insert or update job
    if (job) {
      const { error } = await supabase.from('jobs').update(jobData).eq('id', job.id);
      if (error) throw error;
    } else {
      const { error } = await supabase.from('jobs').insert([jobData]);
      if (error) throw error;
    }

    // ✅ Fetch client details for email
    let selectedClient = null;
    if (formData.client_id) {
      const { data: clientData, error: clientError } = await supabase
        .from('clients')
        .select('name')
        .eq('id', formData.client_id)
        .single();

      if (!clientError && clientData) selectedClient = clientData;
    }

    // ✅ Prepare email details
    const adminEmails = await getAdminEmails();
    const excludeEmail = 'admin@mlesystems.com';
    const filteredAdminEmails = adminEmails.filter(
      email => email.toLowerCase() !== excludeEmail.toLowerCase()
    );

    const subject = job
      ? `Job Updated: ${jobData.title}`
      : `New Job Created: ${jobData.title} :: ${selectedClient?.name || 'Unknown Client'} : ${jobData.mode}`;

    const text = job
      ? `The job titled "${jobData.title}" has been updated.`
      : `A new job titled "${jobData.title}" has been created for client ${selectedClient?.name}.`;

    const html = job
      ? `<p>The job <strong>${jobData.title}</strong> has been updated.</p>`
      : `<p>New job <strong>${jobData.title}</strong> created for client <strong>${selectedClient?.name}</strong>.</p>`;

    // ✅ Send email in a separate try/catch so job save success is independent
    try {
      await sendEmail(
        'ashmit.sharma@mlesystems.com', // To
        subject,
        text,
        html,
        filteredAdminEmails // CC
      );
      console.log('Email sent successfully');
    } catch (emailError) {
      console.error('Email failed:', emailError.message);
      alert('Job saved but email could not be sent.');
    }

    // ✅ Close modal only after everything
    onSave();
  } catch (error) {
    console.error('Error saving job:', error.message);
    alert('Failed to save job. Please check required fields and JD file.');
  } finally {
    setLoading(false);
  }
};

// ✅ Move sendEmail outside handleSubmit
const sendEmail = async (to, subject, text, html, cc = []) => {
  const response = await fetch('https://mle-ats-mail.vercel.app/send-email', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ to, subject, text, html, cc }),
  });

  const data = await response.json();
  if (!response.ok) throw new Error(data.message || 'Email failed');
  return true;
};


  return (
    <>
      <div className="fixed inset-0 z-50 bg-black bg-opacity-60 flex justify-center items-start pt-10 overflow-y-auto">
        <div className="bg-[#1e293b] text-white rounded-xl shadow-lg w-full max-w-4xl p-6">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-semibold">{job ? 'Edit Job' : 'Create Job'}</h2>
            <button onClick={onClose}>
              <XMarkIcon className="w-6 h-6 text-gray-400 hover:text-white" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
                          <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-gray-300">Title</label>
                  <label className="text-sm font-medium text-red-500">*</label>
                  <input
                    type="text"
                    name="title"
                    value={formData.title}
                    onChange={handleChange}
                    required
                    className="w-full border border-gray-600 bg-[#0f172a] text-white rounded-lg px-3 py-2"
                  />
                </div>

                <div>
                  <label className="text-sm font-medium text-gray-300">Client</label>
                  <label className="text-sm font-medium text-red-500">*</label>
                  <select
                    name="client_id"
                    value={formData.client_id}
                    onChange={handleChange}
                    required
                    className="w-full border border-gray-600 bg-[#0f172a] text-white rounded-lg px-3 py-2"
                  >
                    <option value="" disabled>Select Client</option>
                    {clientList.map((client) => (
                      <option key={client.id} value={client.id}>
                        {client.name}
                      </option>
                    ))}
                    <option value="add-client">➕ Add Client</option>
                  </select>
                </div>
                        
                <div>
                  <label className="text-sm font-medium text-gray-300">Mode</label>
                  <label className="text-sm font-medium text-red-500">*</label>
                  <select
                    name="mode"
                    value={formData.mode}
                    onChange={handleChange}
                    required
                    className="w-full border border-gray-600 bg-[#0f172a] text-white rounded-lg px-3 py-2"
                  >
                    <option value="">Select Mode</option>
                    <option value="remote">Remote</option>
                    <option value="onsite">Onsite</option>
                    <option value="hybrid">Hybrid</option>
                  </select>
                </div>

                <div>
                  <label className="text-sm font-medium text-gray-300">Location</label>
                  <FloatingCitySelect value={selectedCities} onChange={handleCitiesChange}  />
                </div>

                <div>
                  <label className="text-sm font-medium text-gray-300">Employment Type</label>
                  <label className="text-sm font-medium text-red-500">*</label> 
                  <select
                    name="employment_type"
                    value={formData.employment_type}
                    onChange={handleChange}
                    required
                    className="w-full border border-gray-600 bg-[#0f172a] text-white rounded-lg px-3 py-2"
                  >
                    <option value="FTE">FTE</option>
                    <option value="C2C">C2C</option>
                    <option value="C2H">C2H</option>
                  </select>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-300">Positions:</label>
                  <label className="text-sm font-medium text-red-500">*</label>
                  <input
                    type="number"
                    min={1}
                    name="positions"
                    value={formData.positions}
                    onChange={handleChange}
                    className="w-full border border-gray-600 bg-[#0f172a] text-white rounded-lg px-3 py-2"
                  />
                </div>
              </div>

            {/* JD Type Toggle */}
            <div>
              <label className="text-sm font-medium text-gray-300">JD Input Type</label>
              <div className="flex gap-4 mt-2">
                <label>
                  <input
                    type="radio"
                    name="jd_type"
                    value="upload"
                    checked={formData.jd_type === 'upload'}
                    onChange={handleChange}
                    className="mr-1"
                  />
                  Upload JD
                </label>
                <label>
                  <input
                    type="radio"
                    name="jd_type"
                    value="text"
                    checked={formData.jd_type === 'text'}
                    onChange={handleChange}
                    className="mr-1"
                  />
                  Enter JD Text
                </label>
              </div>
            </div>

            {formData.jd_type === 'upload' ? (
              <>
                <JDDragDropUpload jdFile={jdFile} setJdFile={setJdFile} />
                {job?.jd_url && (
                  <a
                    href={`https://your-supabase-url.supabase.co/storage/v1/object/public/job-descriptions/${job.jd_url}`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-sm text-blue-400 underline mt-2 block"
                  >
                    View Existing JD
                  </a>
                )}
              </>
            ) : (
              <textarea
                name="jd_text"
                value={formData.jd_text}
                onChange={handleChange}
                placeholder="Enter JD text..."
                className="w-full px-3 py-2 rounded-lg bg-gray-800 text-white border border-gray-600"
              />
            )}
            <div>
                <label className="text-sm font-medium text-gray-300">Add Comment</label>
                <input
                  type="text"
                  name="comment"
                  value={formData.comment}
                  onChange={handleChange}
                  className="w-full border border-gray-600 bg-[#0d1425] text-white rounded-lg px-3 py-2"
                />
              </div>
              <div>
                <label className='text-sm font-medium text-gray-300'>Practice</label>
                <label className="text-sm font-medium text-red-500">*</label>
                <div className='flex space-x-4'>
                <select
                  name="practice"
                  value={formData.practice}
                  required
                  onChange={handleChange}
                  className="w-full border border-gray-600 bg-[#0f172a] text-white rounded-lg px-3 py-2"
                >
                  <option value="Service Now">Service Now</option>
                  <option value="Oracle">Oracle</option>
                  <option value="Miscellaneous">Miscellaneous</option>
                  </select>
                </div>
              </div>

              <div>
              <label className="text-sm font-medium text-gray-300">Experience</label>
              <label className="text-sm font-medium text-red-500">*</label>
              <div className="flex space-x-4">
                <input
                  type="number"
                  min={0}
                  name="experience_min"
                  value={formData.experience_min || ""}
                  onChange={(e) => {
                    const value = parseInt(e.target.value, 10) || 0;
                    setFormData({
                      ...formData,
                      experience_min: value,
                      // auto-adjust max if it's smaller or equal
                      experience_max:
                        formData.experience_max && formData.experience_max <= value
                          ? value + 1
                          : formData.experience_max,
                    });
                  }}
                  placeholder="Min"
                  required
                  className="w-1/2 border border-gray-600 bg-[#0f172a] text-white rounded-lg px-3 py-2"
                />
                <input
                  type="number"
                  min={(formData.experience_min || 0) + 1} // ensures max > min
                  name="experience_max"
                  value={formData.experience_max || ""}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      experience_max: parseInt(e.target.value, 10) || "",
                    })
                  }
                  placeholder="Max"
                  required
                  className="w-1/2 border border-gray-600 bg-[#0f172a] text-white rounded-lg px-3 py-2"
                />
              </div>
              {formData.experience_min &&
                formData.experience_max &&
                formData.experience_max <= formData.experience_min && (
                  <p className="text-red-500 text-xs mt-1">
                    Max experience must be greater than Min experience
                  </p>
                )}
              </div>
              <div>
                <label className="text-sm font-medium text-gray-300">Budget</label>
                <label className="text-sm font-medium text-red-500">*</label>
                <div className="flex space-x-4">
                  <select
                    name="currency"
                    required
                    value={formData.currency}
                    onChange={handleChange}
                    className="w-1/3 border border-gray-600 bg-[#0f172a] text-white rounded-lg px-3 py-2"
                  >
                    <option value="₹">INR</option>
                    <option value="$">USD</option>
                    <option value="€">EUR</option>
                    <option value="£">GBP</option>
                  </select>

                  <select
                    name="rate_type"
                    required
                    value={formData.rate_type}
                    onChange={handleChange}
                    className="w-1/3 border border-gray-600 bg-[#0f172a] text-white rounded-lg px-3 py-2"
                  >
                    <option value="hourly">Hourly</option>
                    <option value="daily">Daily</option>
                    <option value="weekly">Weekly</option>
                    <option value="monthly">Monthly</option>
                    <option value="annually">Annually</option>
                  </select>

                  <select
                    name="unit"
                    required
                    value={formData.unit}
                    onChange={handleChange}
                    className="w-1/3 border border-gray-600 bg-[#0f172a] text-white rounded-lg px-3 py-2"
                  >
                    
                    <option value="Ones">Ones</option>
                    <option value="Tens">Tens</option>
                    <option value="Hundread">Hundred</option> 
                    <option value="Thousands">Thousands</option>
                    <option value="Lakhs">Lakhs</option>
                    <option value="Crores">Crores</option>
                  </select>
                </div>

                <div className="flex space-x-2 mt-4">
                  <input
                    type="number"
                    required
                    name="salary_min"
                    value={formData.salary_min}
                    onChange={handleChange}
                    placeholder="Min Salary"
                    className="w-full border border-gray-600 bg-[#0f172a] text-white rounded-lg px-3 py-2"
                  />
                  <input
                    type="number"
                    required
                    name="salary_max"
                    value={formData.salary_max}
                    onChange={handleChange}
                    placeholder="Max Salary"
                    className="w-full border border-gray-600 bg-[#0f172a] text-white rounded-lg px-3 py-2"
                  />
                </div>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-300">Account type</label>
                <label className="text-sm font-medium text-red-500">*</label>
                <select
                  name="account_type"
                  value={formData.account_type}
                  onChange={handleChange}
                  required
                  className="w-full border border-gray-600 bg-[#0f172a] text-white rounded-lg px-3 py-2"
                >
                  <option value="">Select Account Type</option>
                  <option value="new">New</option>
                  <option value="existing">Existing</option>
                </select>
              </div>

              <div className="mb-4">
              <label className="block text-sm font-medium text-gray-300 mb-1">
                Deadline <span className="text-red-500">*</span>
              </label>
              <DatePicker
                selected={formData.deadline}
                onChange={(date) => setFormData({ ...formData, deadline: date })}
                dateFormat="dd-MM-yyyy"
                placeholderText="Select deadline"
                className="w-full px-3 py-2 rounded-lg bg-gray-800 text-white border border-gray-600"
                minDate={addDays(new Date(), 2)} 
                highlightDates={[addDays(new Date(), 2)]} 
                aria-label="Select deadline date"
                required
              />
            </div>


            {/* Submit & Cancel */}
            <div className="flex justify-end gap-4">
              <button type="button" onClick={onClose} className="border px-4 py-2 rounded-lg">
                Cancel
              </button>
              <button type="submit" disabled={loading} className="bg-blue-600 px-4 py-2 rounded-lg text-white">
                {loading ? 'Saving...' : job ? 'Update Job' : 'Create Job'}
              </button>
            </div>
          </form>
        </div>
      </div>

      {openClientModal && (
        <ClientModal
          onClose={() => setOpenClientModal(false)}
          onSave={async (newClientId) => {
            setOpenClientModal(false);
            await refreshAllData();
            if (newClientId) {
              setFormData((prev) => ({ ...prev, client_id: newClientId }));
            }
          }}
        />
      )}
    </>
  );
};

export default JobModal;

// Reusable JD Upload Component
function JDDragDropUpload({ jdFile, setJdFile }) {
  const [dragActive, setDragActive] = useState(false);

  const handleDrag = (e) => {
    e.preventDefault();
    setDragActive(e.type === 'dragenter' || e.type === 'dragover');
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragActive(false);
    if (e.dataTransfer.files?.[0]) setJdFile(e.dataTransfer.files[0]);
  };

  const handleChange = (e) => {
    if (e.target.files?.[0]) setJdFile(e.target.files[0]);
  };

  return (
    <div
      className={`border-2 border-dashed rounded-lg p-4 text-center ${
        dragActive ? 'border-blue-400 bg-blue-900/20' : 'border-gray-600 bg-[#0f172a]'
      }`}
      onDragEnter={handleDrag}
      onDragOver={handleDrag}
      onDragLeave={() => setDragActive(false)}
      onDrop={handleDrop}
    >
      <input type="file" id="jd-upload-input" onChange={handleChange} hidden />
      <label htmlFor="jd-upload-input" className="cursor-pointer block">
        {jdFile ? (
          <span className="text-green-400">{jdFile.name}</span>
        ) : (
          <span className="text-gray-300">Drag & drop or <span className="underline text-blue-400">browse</span></span>
        )}
      </label>
    </div>
  );
}
// to git
