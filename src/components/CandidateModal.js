import React, { useState, useEffect, useCallback } from 'react';
import { useSupabase } from '../contexts/SupabaseContext';
import { XMarkIcon, PlusIcon } from '@heroicons/react/24/outline';
import { DndProvider, useDrag, useDrop } from 'react-dnd';
import { HTML5Backend } from 'react-dnd-html5-backend';
import { useDropzone } from 'react-dropzone';
import { Document, Page, pdfjs } from 'react-pdf';
import { parseWithAffinda } from '../utils/parseWithAffinda';
import toast from 'react-hot-toast';

pdfjs.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjs.version}/pdf.worker.min.js`;


const showToast = (message) => {
  toast.success(message, {
    duration: 3000,
    style: {
      background: '#333',
      color: '#fff',
    },
  });
};

/** Helper: produce a friendly skills string for display */
function formatSkillsForDisplay(skills) {
  if (!skills && skills !== 0) return '';
  if (Array.isArray(skills)) return skills.join(', ');
  if (typeof skills === 'string') {
    const s = skills.trim();
    // try JSON parse if it looks like an array
    if ((s.startsWith('[') && s.endsWith(']')) || (s.startsWith('"[') && s.endsWith(']"'))) {
      try {
        const parsed = JSON.parse(s);
        if (Array.isArray(parsed)) return parsed.join(', ');
      } catch (e) {
        // ignore, fallback
      }
    }
    return s;
  }
  // fallback for other primitives
  try { return String(skills); } catch (e) { return ''; }
}

/* Render row - uses formatSkillsForDisplay so .join won't be called on non-arrays */
const CandidateRow = ({ candidate, index, moveCandidate, onEdit, onDelete, onFeedback }) => {
  const [, ref] = useDrag({ type: 'candidate', item: { index } });
  const [, drop] = useDrop({
    accept: 'candidate',
    hover: (item) => {
      if (item.index !== index) {
        moveCandidate(item.index, index);
        item.index = index;
      }
    },
  });

  return (
    <tr ref={(node) => ref(drop(node))} className="border-t bg-gray-700 text-white hover:bg-gray-600">
      <td className="px-3 py-2">{candidate.first_name} {candidate.last_name}</td>
      <td className="px-3 py-2">{candidate.email}</td>
      <td className="px-3 py-2">{candidate.current_position}</td>
      <td className="px-3 py-2">{candidate.current_company}</td>
      <td className="px-3 py-2">{formatSkillsForDisplay(candidate.skills)}</td>
      <td className="px-3 py-2 truncate max-w-xs" title={candidate.recruiter_comment || ''}>{candidate.recruiter_comment || '-'}</td>
      <td className="px-3 py-2 text-right space-x-2">
        <button onClick={() => onEdit(candidate)} className="text-blue-400 hover:underline">Edit</button>
        <button onClick={() => onDelete(candidate.id)} className="text-red-400 hover:underline">Delete</button>
        <button onClick={() => onFeedback(candidate.id)} className="text-green-400 hover:underline">Feedback</button>
      </td>
    </tr>
  );
};

export default function CandidateModal({ job, onClose, onFeedback }) {
  const { supabase, user } = useSupabase();
  const [form, setForm] = useState({
    first_name: '', last_name: '', email: '', phone: '', location: '',
    current_position: '', current_company: '', linkedin_url: '',
    portfolio_url: '', experience_years: '', skills: '', resume_url: '',
    current_ctc: '', expected_ctc: '', notice_period: '',
    freelancer: false, is_fte: false, is_contractor: false,
    recruiter_comment: ''
  });
  const [relevantSkills, setRelevantSkills] = useState([{ skill: '', experience: '' }]);
  const [candidates, setCandidates] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [previewFile, setPreviewFile] = useState(null);
  const [step, setStep] = useState(1);
  const [fileType, setFileType] = useState(null);

  useEffect(() => {
    if (user) fetchCandidates();
    
  }, [user, job]);

  const fetchCandidates = async () => {
    setLoading(true);
    try {
      let query = supabase.from('candidates').select('*');
      if (job?.id) query = query.eq('job_id', job.id);
      else if (user?.id) query = query.eq('added_by', user.id);
      const { data, error } = await query.order('created_at', { ascending: false });
      if (!error && data) {
        setCandidates(data);
      } else if (error) {
        console.error('fetchCandidates error', error);
      }
    } finally {
      setLoading(false);
    }
  };

  const onDrop = useCallback(async (acceptedFiles) => {
    const file = acceptedFiles[0];
    if (!file || !user?.id) return;

    const ext = file.name.split('.').pop().toLowerCase();
    const filePath = `${user.id}/${Date.now()}.${ext}`;
    setFileType(ext);

    // upload
    const { error: uploadError } = await supabase.storage
      .from('resumes')
      .upload(filePath, file, { cacheControl: '3600', upsert: false });

    if (uploadError) {
      console.error('uploadError', uploadError);
      return alert('Upload failed');
    }

    // get public url
    const { data: urlData } = await supabase.storage.from('resumes').getPublicUrl(filePath);
    const publicURL = urlData?.publicUrl || urlData?.public_url || '';

    // parse with Affinda and normalize parsed skills into CSV string
    try {
      const parsedFields = await parseWithAffinda(file);

      const normalizedParsed = { ...parsedFields };
      if (parsedFields?.skills) {
        if (Array.isArray(parsedFields.skills)) {
          normalizedParsed.skills = parsedFields.skills.join(', ');
        } else if (typeof parsedFields.skills === 'string') {
          normalizedParsed.skills = parsedFields.skills;
        } else {
          normalizedParsed.skills = String(parsedFields.skills);
        }
      }

      setForm((prev) => ({ ...prev, ...normalizedParsed, resume_url: publicURL }));
    } catch (err) {
      console.error('parse error', err);
      alert('Parsing failed: ' + (err?.message || err));
      // still set resume_url if upload succeeded
      setForm((prev) => ({ ...prev, resume_url: publicURL }));
    }

    setPreviewFile(file);
  }, [user?.id, supabase]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/pdf': ['.pdf'],
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx']
    },
    multiple: false
  });

  const handleChange = (e) => {
    const { name, type } = e.target;
    const value = type === 'checkbox' ? e.target.checked : e.target.value;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleRelevantSkillChange = (index, key, value) => {
    setRelevantSkills((prevSkills) =>
      prevSkills.map((skill, i) =>
        i === index ? { ...skill, [key]: value } : skill
      )
    );
  };

  const addRelevantSkill = () => setRelevantSkills([...relevantSkills, { skill: '', experience: '' }]);

  const handleSubmit = async (e) => {
  e.preventDefault();

  // Validation for required fields
  const requiredFields = ['first_name', 'email', 'phone', 'current_position'];
  const missing = requiredFields.filter(field => !form[field]?.trim());

  if (missing.length > 0) {
    toast.error(`Please fill: ${missing.join(', ')}`, {
      style: { background: '#333', color: '#fff' }
    });
    return;
  }

  const payload = {
    ...form,
    relevant_skills: relevantSkills.map(s => `${s.skill || ''}-${s.experience || ''}`).join(','),
    added_by: user.id,
    experience_years: form.experience_years ? parseInt(form.experience_years, 10) : null,
  };
  if (job?.id) payload.job_id = job.id;

  // Duplicate check (only if creating)
  if (!editingId) {
    const { data: existing, error: checkError } = await supabase
      .from('candidates')
      .select('id')
      .or(`email.eq.${form.email},phone.eq.${form.phone}`);

    if (checkError) {
      toast.error('Error checking for duplicates', {
        style: { background: '#333', color: '#fff' }
      });
      return;
    }

    if (existing && existing.length > 0) {
      toast.error('Candidate with this email or phone already exists', {
        style: { background: '#333', color: '#fff' }
      });
      return;
    }
  }

  // Insert or update
  const { error } = editingId
    ? await supabase.from('candidates').update(payload).eq('id', editingId)
    : await supabase.from('candidates').insert([payload]);

  if (error) {
    console.error('submit error', error);
    toast.error('There was an error saving the candidate.', {
      style: { background: '#333', color: '#fff' }
    });
  } else {
    toast.success(editingId ? 'Candidate updated successfully!' : 'Candidate added successfully!', {
      style: { background: '#333', color: '#fff' }
    });

    // Reset form
    setForm({
      first_name: '', last_name: '', email: '', phone: '', location: '',
      current_position: '', current_company: '', linkedin_url: '',
      portfolio_url: '', experience_years: '', skills: '', resume_url: '',
      current_ctc: '', expected_ctc: '', notice_period: '',
      freelancer: false, is_fte: false, is_contractor: false,
      recruiter_comment: ''
    });
    setRelevantSkills([{ skill: '', experience: '' }]);
    setEditingId(null);
    setPreviewFile(null);
    setStep(1);
    fetchCandidates();
  }
};

  const handleEdit = (c) => {
    setEditingId(c.id);
    // normalize skills into CSV string so the input remains a text field
    const skillsCSV = Array.isArray(c.skills) ? c.skills.join(', ') : (typeof c.skills === 'string' ? c.skills : '');
    setForm({
      ...c,
      skills: skillsCSV,
      freelancer: !!c.freelancer,
      is_fte: !!c.is_fte,
      is_contractor: !!c.is_contractor,
      experience_years: c.experience_years ? String(c.experience_years) : ''
    });

    // parse relevant_skills into array of objects if present
    const parsedRelevant = (c.relevant_skills && typeof c.relevant_skills === 'string')
      ? c.relevant_skills.split(',').map(s => {
        const [skill = '', experience = ''] = s.split('-');
        return { skill: (skill || '').trim(), experience: (experience || '').trim() };
      }).filter(Boolean)
      : [{ skill: '', experience: '' }];

    setRelevantSkills(parsedRelevant.length ? parsedRelevant : [{ skill: '', experience: '' }]);
    setStep(2);
  };

  const handleDelete = async (id) => {
    if (window.confirm('Delete this candidate?')) {
      const { error } = await supabase.from('candidates').delete().eq('id', id);
      if (error) console.error('delete error', error);
      fetchCandidates();
    }
  };

  const moveCandidate = (from, to) => {
    const updated = [...candidates];
    const [moved] = updated.splice(from, 1);
    updated.splice(to, 0, moved);
    setCandidates(updated);
  };

  return (
    <DndProvider backend={HTML5Backend}>
      <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50">
        <div className="bg-gray-800 text-white p-6 rounded-lg w-full max-w-5xl max-h-screen overflow-y-auto shadow-lg">
          
          {/* Header */}
          <div className="flex justify-between mb-4 border-b border-gray-700 pb-2 sticky top-0 bg-gray-800 z-10">
            <h2 className="text-xl font-bold">
              {job ? `Manage Candidates for: ${job.title}` : 'Manage Candidates'}
            </h2>
            <div className="flex items-center gap-3">
              <button onClick={() => { setForm({}); onClose?.(); }}>
                <XMarkIcon className="w-6 h-6 text-gray-300 hover:text-white" />
              </button>
            </div>
          </div>

          {/* Stepper */}
          <div className="mb-6">
            <div className="flex justify-between text-xs text-white mb-2">
              <div className={`flex-1 text-center ${step === 1 ? 'text-blue-400' : 'text-gray-400'}`}>Upload Resume</div>
              <div className={`flex-1 text-center ${step === 2 ? 'text-blue-400' : 'text-gray-400'}`}>Candidate Details</div>
              <div className={`flex-1 text-center ${step === 3 ? 'text-blue-400' : 'text-gray-400'}`}>Skills & Notes</div>
            </div>
            <div className="w-full bg-gray-700 h-2 rounded-full">
              <div className="bg-blue-500 h-2 rounded-full transition-all" style={{ width: `${(step - 1) * 50}%` }} />
            </div>
          </div>

          {/* Step 1 */}
          {step === 1 && (
            <>
              <div {...getRootProps()} className={`border-2 border-dashed p-4 rounded text-center cursor-pointer ${isDragActive ? 'bg-gray-700' : 'bg-gray-900'}`}>
                <input {...getInputProps()} />
                <p>Upload PDF or DOCX Resume (drag & drop or click)</p>
              </div>

              {previewFile && fileType === 'pdf' && (
                <div className="bg-gray-900 mt-4 p-4 rounded max-h-96 overflow-auto">
                  <Document file={previewFile}><Page pageNumber={1} /></Document>
                </div>
              )}

              {previewFile && (
                <div className="text-right mt-4">
                  <button onClick={() => setStep(2)} className="bg-blue-600 hover:bg-blue-500 px-4 py-2 rounded">Next</button>
                </div>
              )}
            </>
          )}

          {/* Step 2 */}
          {step === 2 && (
            <form onSubmit={(e) => { e.preventDefault(); setStep(3); }} className="grid grid-cols-2 gap-4 mb-6">
              <h3 className="col-span-2 text-lg font-semibold">Personal Details</h3>
              {['first_name', 'last_name', 'email', 'phone', 'location', 'current_position', 'current_company', 'linkedin_url', 'portfolio_url', 'experience_years'].map((field) => (
                <input
                  key={field}
                  name={field}
                  value={form[field] || ''}
                  onChange={handleChange}
                  placeholder={field.replace(/_/g, ' ')}
                  className="bg-gray-800 text-white border px-3 py-2 rounded"
                />
              ))}
              <h3 className="col-span-2 text-lg font-semibold mt-4">Skills</h3>
              <input
                name="skills"
                value={form.skills}
                onChange={handleChange}
                placeholder="Skills (comma separated)"
                className="col-span-2 bg-gray-800 text-white border px-3 py-2 rounded"
              />

              <h3 className="col-span-2 text-lg font-semibold mt-4">Budget</h3>
              {['current_ctc', 'expected_ctc', 'notice_period'].map((field) => (
                <input
                  key={field}
                  name={field}
                  value={form[field] || ''}
                  onChange={handleChange}
                  placeholder={field.replace(/_/g, ' ')}
                  className="bg-gray-800 text-white border px-3 py-2 rounded"
                />
              ))}

              <label className="flex items-center col-span-2 space-x-4">
                <input type="checkbox" name="freelancer" checked={!!form.freelancer} onChange={handleChange} className="form-checkbox h-4 w-4 text-blue-600" />
                <span className="text-white text-sm">Is Freelancer</span>
                <input type="checkbox" name="is_fte" checked={!!form.is_fte} onChange={handleChange} className="form-checkbox h-4 w-4 text-blue-600" />
                <span className="text-white text-sm">Is FTE</span>
                <input type="checkbox" name="is_contractor" checked={!!form.is_contractor} onChange={handleChange} className="form-checkbox h-4 w-4 text-blue-600" />
                <span className="text-white text-sm">Is Contractor</span>
              </label>

              <div className="col-span-2 flex justify-end gap-4">
                <button type="button" onClick={() => setStep(1)} className="px-4 py-2 bg-gray-600 hover:bg-gray-500 rounded">Back</button>
                <button type="submit" className="bg-blue-600 hover:bg-blue-500 px-4 py-2 rounded">Next</button>
              </div>
            </form>
          )}

          {/* Step 3 */}
          {step === 3 && (
            <form onSubmit={handleSubmit}>
              <h3 className="text-lg font-semibold mb-2">Relevant Skills</h3>
              {relevantSkills.map((item, i) => (
                <div key={i} className="flex gap-2 mb-2">
                  <input value={item.skill} onChange={(e) => handleRelevantSkillChange(i, 'skill', e.target.value)} placeholder="Skill" className="w-1/2 bg-gray-800 text-white border px-3 py-2 rounded" />
                  <input value={item.experience} onChange={(e) => handleRelevantSkillChange(i, 'experience', e.target.value)} placeholder="Years" className="w-1/2 bg-gray-800 text-white border px-3 py-2 rounded" />
                </div>
              ))}
              <button type="button" onClick={addRelevantSkill} className="text-blue-400 flex gap-1 items-center mb-4">
                <PlusIcon className="w-4 h-4" /> Add More
              </button>

              {/* Recruiter Notes */}
              <h3 className="text-lg font-semibold mb-2">Recruiter Notes</h3>
              <textarea
                name="comment"
                value={form.comment}
                onChange={handleChange}
                placeholder="Add any recruiter-specific notes here (internal only)"
                className="w-full bg-gray-800 text-white border px-3 py-2 rounded min-h-[100px] mb-4"
              />

              <div className="flex justify-end gap-4">
                <button type="button" onClick={() => setStep(2)} className="px-4 py-2 bg-gray-600 hover:bg-gray-500 rounded">Back</button>
                <button type="submit" className="bg-green-600 hover:bg-green-500 px-4 py-2 rounded">{editingId ? 'Update' : 'Submit'} Candidate</button>
              </div>
            </form>
          )}

          {/* Candidate List */}
          {/* <div className="mt-8">
            <h3 className="text-lg font-semibold mb-2">Existing Candidates</h3>
            <div className="overflow-x-auto max-h-60 overflow-y-auto border border-gray-700 rounded">
              <table className="min-w-full text-sm">
                <thead className="bg-gray-700 text-white">
                  <tr>
                    <th className="px-3 py-2 text-left">Name</th>
                    <th className="px-3 py-2 text-left">Email</th>
                    <th className="px-3 py-2 text-left">Position</th>
                    <th className="px-3 py-2 text-left">Company</th>
                    <th className="px-3 py-2 text-left">Skills</th>
                    <th className="px-3 py-2 text-left">Recruiter Notes</th>
                    <th className="px-3 py-2 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr><td colSpan="7" className="px-3 py-2 text-center">Loading...</td></tr>
                  ) : candidates.length > 0 ? (
                    candidates.map((c, i) => (
                      <CandidateRow
                        key={c.id}
                        candidate={c}
                        index={i}
                        moveCandidate={moveCandidate}
                        onEdit={handleEdit}
                        onDelete={handleDelete}
                        onFeedback={onFeedback}
                      />
                    ))
                  ) : (
                    <tr><td colSpan="7" className="px-3 py-2 text-center">No candidates found.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div> */}

        </div>
      </div>
    </DndProvider>
  );
}
