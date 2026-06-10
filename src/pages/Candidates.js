import React, { use, useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useSupabase } from '../contexts/SupabaseContext';
import { FunnelIcon } from '@heroicons/react/24/outline';
import CandidateModal from '../components/CandidateModal'; // adjust path if needed
import CandidateDetails from './CandidateDetails';

export default function Candidates() {
  const navigate = useNavigate();
  const { supabase } = useSupabase();
  const [candidates, setCandidates] = useState([]);
  const [filteredCandidates, setFilteredCandidates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchParams] = useSearchParams();
  const [keywords, setKeywords] = useState([]);
  const [expandedSkills, setExpandedSkills] = useState({});
  const [filterExpMin, setFilterExpMin] = useState('');
  const [filterExpMax, setFilterExpMax] = useState('');
  const [filterSalaryMin, setFilterSalaryMin] = useState('');
  const [filterSalaryMax, setFilterSalaryMax] = useState('');
  const [filterLocation, setFilterLocation] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [showDetails, setshowDetails] = useState();

  // Modal states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedCandidate, setSelectedCandidate] = useState(null);

  // Comment states
  const [activeCommentId, setActiveCommentId] = useState(null);
  const [commentValues, setCommentValues] = useState({});

  const personal = searchParams.get('personal')?.toLowerCase() || '';

  const getSkillArray = (skillsText) => {
    if (!skillsText || typeof skillsText !== 'string') return [];
    return skillsText.replace(/[\[\]" ]/g, '').split(',').map(s => s.trim()).filter(Boolean);
  };

  useEffect(() => {
    const fetchCandidates = async () => {
      setLoading(true);
      const kwList = searchParams.get('keywords')?.split(',') || [];
      const cleanedKeywords = kwList.map(k => k.trim().toLowerCase()).filter(Boolean);
      setKeywords(cleanedKeywords);

      const experienceMin = searchParams.get('experienceMin');
      const experienceMax = searchParams.get('experienceMax');
      const salaryMin = searchParams.get('salaryMin');
      const salaryMax = searchParams.get('salaryMax');
      const location = searchParams.get('location')?.toLowerCase() || '';

      setFilterExpMin(experienceMin || '');
      setFilterExpMax(experienceMax || '');
      setFilterSalaryMin(salaryMin || '');
      setFilterSalaryMax(salaryMax || '');
      setFilterLocation(location || '');

      let query = supabase.from('candidates').select('*');

      if (cleanedKeywords.length) {
        query = query.or(
          cleanedKeywords.map(kw =>
            `skills.ilike.%${kw}%,relevant_skills.ilike.%${kw}%`
          ).join(',')
        );
      }

      if (experienceMin) query = query.gte('experience_years', experienceMin);
      if (experienceMax) query = query.lte('experience_years', experienceMax);
      if (salaryMin) query = query.gte('expected_ctc', salaryMin);
      if (salaryMax) query = query.lte('expected_ctc', salaryMax);
      if (location) query = query.ilike('location', `%${location}%`);
      if (personal) {
        query = query.or(
          `first_name.ilike.%${personal}%,last_name.ilike.%${personal}%,email.ilike.%${personal}%,phone.ilike.%${personal}%`
        );
      }

      const { data, error } = await query;

      if (error) {
        console.error('Search error:', error.message);
        setCandidates([]);
        setFilteredCandidates([]);
      } else {
        const ranked = data.sort((a, b) => {
          const aSkills = [...getSkillArray(a.skills), ...getSkillArray(a.relevant_skills)].join(' ').toLowerCase();
          const bSkills = [...getSkillArray(b.skills), ...getSkillArray(b.relevant_skills)].join(' ').toLowerCase();
          const aCount = cleanedKeywords.filter(kw => aSkills.includes(kw)).length;
          const bCount = cleanedKeywords.filter(kw => bSkills.includes(kw)).length;
          return bCount - aCount;
        });

        setCandidates(ranked);
        setFilteredCandidates(ranked);

        // Pre-fill commentValues state
        const commentMap = {};
        ranked.forEach(c => {
          commentMap[c.id] = c.comment || '';
        });
        setCommentValues(commentMap);
      }

      setLoading(false);
    };

    fetchCandidates();
  }, [searchParams, supabase]);

  useEffect(() => {
    const applyClientFilters = () => {
      let filtered = [...candidates];
      if (filterExpMin) filtered = filtered.filter(c => c.experience_years >= parseFloat(filterExpMin));
      if (filterExpMax) filtered = filtered.filter(c => c.experience_years <= parseFloat(filterExpMax));
      if (filterSalaryMin) filtered = filtered.filter(c => c.expected_ctc >= parseFloat(filterSalaryMin));
      if (filterSalaryMax) filtered = filtered.filter(c => c.expected_ctc <= parseFloat(filterSalaryMax));
      if (filterLocation) filtered = filtered.filter(c => c.location?.toLowerCase().includes(filterLocation.toLowerCase()));
      setFilteredCandidates(filtered);
    };

    applyClientFilters();
  }, [filterExpMin, filterExpMax, filterSalaryMin, filterSalaryMax, filterLocation, candidates]);

  const toggleSkillView = (id) => {
    setExpandedSkills((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const highlightIfMatch = (text, searchValues = []) => {
    if (!text) return 'N/A';
    const str = text.toString();
    if (!searchValues.length) return str;

    const regex = new RegExp(`(${searchValues.filter(Boolean).join('|')})`, 'gi');
    const parts = str.split(regex);

    return parts.map((part, index) =>
      searchValues.some(val => val && part.toLowerCase() === val.toLowerCase()) ? (
        <span key={index} className="bg-yellow-300 text-black font-semibold px-1 rounded">{part}</span>
      ) : part
    );
  };

  const handleCommentSave = async (id) => {
    const newComment = commentValues[id];
    const { error } = await supabase
      .from('candidates')
      .update({ comment: newComment })
      .eq('id', id);

    if (error) {
      console.error('Error saving comment:', error.message);
    } else {
      setActiveCommentId(null);
    }
  };

  return (
    <div className="max-w-7xl mx-auto mt-10 px-4">
      <h2 className="text-3xl font-bold mb-6 text-white text-center">Candidate Search Results</h2>

      {/* Toggle Filter Button */}
      <div className="flex justify-end mb-4">
        <button
          onClick={() => setShowFilters(!showFilters)}
          className="flex items-center gap-2 text-white bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded-lg shadow"
        >
          <FunnelIcon className="h-5 w-5" />
          {showFilters ? 'Hide Filters' : 'Show Filters'}
        </button>
      </div>

      {/* Candidate List */}
      {loading ? (
        <div className="text-center py-12 text-gray-300">Loading candidates...</div>
      ) : filteredCandidates.length === 0 ? (
        <div className="text-center text-red-600">No candidates match your filter.</div>
      ) : (
        <ul className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filteredCandidates.map((candidate) => {
            const isExpanded = expandedSkills[candidate.id] || false;
            const allSkills = [
              ...getSkillArray(candidate.skills),
              ...getSkillArray(candidate.relevant_skills),
            ];
            const matchedSkills = allSkills.filter(skill =>
              keywords.some(kw => skill.toLowerCase().includes(kw))
            );
            const unmatchedSkills = allSkills.filter(skill =>
              !keywords.some(kw => skill.toLowerCase().includes(kw))
            );
            const displayedSkills = isExpanded
              ? [...matchedSkills, ...unmatchedSkills]
              : [...matchedSkills, ...unmatchedSkills].slice(0, 5);

            return (
              <li 
                key={candidate.id} 
                className="bg-gray-50 dark:bg-gray-800 p-6 rounded-xl shadow-md hover:shadow-xl transition"
                onClick={() => setshowDetails(candidate.id)}
              >
                <h3 className="text-xl dark:font-semibold text-black dark:text-white mb-2">
                  {highlightIfMatch(candidate.first_name, [personal])} {highlightIfMatch(candidate.last_name, [personal])}
                </h3>
                <p className="text-gray-800 dark:text-gray-300"><strong>Position:</strong> {candidate.current_position || 'N/A'}</p>
                <p className="text-gray-800 dark:text-gray-300"><strong>Experience:</strong> {highlightIfMatch(candidate.experience_years, [filterExpMin, filterExpMax])} yrs</p>
                <p className="text-gray-800 dark:text-gray-300"><strong>Expected CTC:</strong> {highlightIfMatch(candidate.expected_ctc, [filterSalaryMin, filterSalaryMax])}</p>
                <p className="text-gray-800 dark:text-gray-300"><strong>Location:</strong> {highlightIfMatch(candidate.location, [filterLocation])}</p>
                <p className="text-gray-800 dark:text-gray-300"><strong>Email:</strong> {highlightIfMatch(candidate.email, [personal])}</p>
                <p className="text-gray-800 dark:text-gray-300"><strong>Phone:</strong> {highlightIfMatch(candidate.phone, [personal])}</p>
                <p className="text-gray-800 dark:text-gray-300"><strong>Comment:</strong> {candidate.comment || 'N/A'}</p>

                {/* Skills */}
                <div className="mt-3">
                  <strong className="text-gray-800 dark:text-gray-200">Skills:</strong>
                  <div className="flex flex-wrap gap-2 mt-1">
                    {displayedSkills.map((skill, idx) => {
                      const isMatch = keywords.some(kw => skill.toLowerCase().includes(kw));
                      return (
                        <span key={idx} className={`px-2 py-1 text-sm rounded-full ${isMatch ? 'bg-yellow-300 text-black' : 'bg-gray-700 text-white'}`}>
                          {skill}
                        </span>
                      );
                    })}
                  </div>
                  {allSkills.length > 5 && (
                    <button onClick={() => toggleSkillView(candidate.id)} className="text-sm text-blue-600 dark:text-blue-400 mt-2 hover:underline">
                      {isExpanded ? 'Show Less' : 'Show More'}
                    </button>
                  )}
                </div>

                {/* Action Buttons */}
                <div className="mt-4 flex gap-3">
                  <button
                    onClick={() => {
                      setSelectedCandidate(candidate);
                      setIsModalOpen(true);
                    }}
                    className="px-3 py-1 bg-green-600 hover:bg-green-700 text-white text-sm rounded"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => {
                      setActiveCommentId(candidate.id);
                    }}
                    className="px-3 py-1 bg-indigo-600 hover:bg-indigo-700 text-white text-sm rounded"
                  >
                    Comment
                  </button>
                </div>

                {/* Comment Input */}
                {activeCommentId === candidate.id && (
                  <div className="mt-3 flex gap-2">
                    <input
                      type="text"
                      value={commentValues[candidate.id] || ''}
                      onChange={(e) =>
                        setCommentValues((prev) => ({
                          ...prev,
                          [candidate.id]: e.target.value
                        }))
                      }
                      className="flex-1 border rounded px-2 py-1 text-black"
                      placeholder="Enter comment..."
                    />
                    <button
                      onClick={() => handleCommentSave(candidate.id)}
                      className="px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white text-sm rounded"
                    >
                      Save
                    </button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {/* Candidate Modal */}
      {isModalOpen && selectedCandidate && (
        <CandidateModal
          candidate={selectedCandidate}
          onClose={() => {
            setIsModalOpen(false);
            setSelectedCandidate(null);
          }}
          editMode={true}
        />
      )}
    </div>
  );
}
