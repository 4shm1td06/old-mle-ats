import React, { useEffect, useState } from 'react';
import { useSupabase } from '../contexts/SupabaseContext';

export default function ResumeDatabase() {
  const { supabase } = useSupabase();
  const [resumes, setResumes] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [previewUrl, setPreviewUrl] = useState(null);

  const fetchResumes = async () => {
    setLoading(true);
    const { data, error } = await supabase.from('resumes').select('*').order('created_at', { ascending: false });
    if (error) {
      console.error('Error fetching resumes:', error);
    } else {
      setResumes(data);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchResumes();
  }, []);

  const matchesSearch = (resume) => {
    const keyword = search.toLowerCase();
    return (
      resume.name?.toLowerCase().includes(keyword) ||
      resume.email?.toLowerCase().includes(keyword) ||
      resume.phone?.toLowerCase().includes(keyword) ||
      resume.skills?.toLowerCase().includes(keyword) ||
      resume.experience?.toLowerCase().includes(keyword)
    );
  };

  const filteredResumes = search ? resumes.filter(matchesSearch) : resumes;

  return (
    <div className="p-6 text-white">
      <h1 className="text-3xl font-bold text-blue-400 mb-4">🔍 Resume Search</h1>

      <div className="flex flex-wrap items-center gap-4 mb-6">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by name, skill, email, phone, experience..."
          className="w-full md:w-1/2 px-4 py-2 bg-white/10 text-white border border-white/20 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      {loading ? (
        <div className="text-center text-gray-400">Loading resumes...</div>
      ) : filteredResumes.length === 0 ? (
        <div className="text-center text-gray-400">No matches found.</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredResumes.map((resume) => (
            <div
              key={resume.id}
              className="bg-white/10 backdrop-blur rounded-lg p-4 border border-white/20 shadow-lg transition hover:scale-[1.01]"
            >
              <h2 className="text-xl font-semibold text-blue-300">{resume.name}</h2>
              <p className="text-sm text-gray-300 mb-1">📧 {resume.email}</p>
              <p className="text-sm text-gray-300 mb-1">📞 {resume.phone}</p>
              <p className="text-sm text-gray-300 mb-1">🛠 Skills: <span className="text-white">{resume.skills}</span></p>
              <p className="text-sm text-gray-300 mb-1">💼 Experience: <span className="text-white">{resume.experience}</span></p>
              <p className="text-xs text-gray-400">Uploaded: {new Date(resume.created_at).toLocaleDateString()}</p>

              {resume.resume_url && (
                <button
                  onClick={() => setPreviewUrl(resume.resume_url)}
                  className="mt-3 text-sm text-indigo-400 hover:underline"
                >
                  📄 Preview Resume
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Modal for Resume Preview */}
      {previewUrl && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg w-[90%] md:w-[70%] h-[90%] overflow-hidden shadow-2xl relative">
            <div className="absolute top-2 right-2">
              <button
                onClick={() => setPreviewUrl(null)}
                className="text-red-600 hover:text-red-800 font-bold text-xl"
              >
                ✕
              </button>
            </div>
            <iframe
              src={previewUrl}
              title="Resume Preview"
              className="w-full h-full"
              frameBorder="0"
            />
          </div>
        </div>
      )}
    </div>
  );
}
