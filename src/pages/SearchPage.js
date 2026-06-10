import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

export default function SearchPage() {
  const [personalSearch, setPersonalSearch] = useState('');
  const [keyword, setKeyword] = useState('');
  const [keywords, setKeywords] = useState([]);
  const [experienceMin, setExperienceMin] = useState('');
  const [experienceMax, setExperienceMax] = useState('');
  const [salaryMin, setSalaryMin] = useState('');
  const [salaryMax, setSalaryMax] = useState('');
  const [location, setLocation] = useState('');
  const [mandatoryAll, setMandatoryAll] = useState(false); // NEW TOGGLE STATE

  const navigate = useNavigate();

  const addKeyword = () => {
    const trimmed = keyword.trim().toLowerCase();
    if (trimmed && !keywords.includes(trimmed)) {
      setKeywords([...keywords, trimmed]);
      setKeyword('');
    }
  };

  const removeKeyword = (kw) => {
    setKeywords(keywords.filter((k) => k !== kw));
  };

  const handleSearch = () => {
    if (mandatoryAll && keywords.length === 0) {
      alert('Please add at least one keyword — all keywords are mandatory!');
      return;
    }

    const queryParams = new URLSearchParams();
    if (keywords.length) queryParams.append('keywords', keywords.join(','));
    if (mandatoryAll) queryParams.append('strict', 'true');
    if (personalSearch.trim()) queryParams.append('personal', personalSearch.trim());
    if (experienceMin) queryParams.append('experienceMin', experienceMin);
    if (experienceMax) queryParams.append('experienceMax', experienceMax);
    if (salaryMin) queryParams.append('salaryMin', salaryMin);
    if (salaryMax) queryParams.append('salaryMax', salaryMax);
    if (location.trim()) queryParams.append('location', location.trim());

    navigate(`/candidates?${queryParams.toString()}`);
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      addKeyword();
    }
  };

  return (
    <div className="max-w-4xl mx-auto mt-10 p-8 bg-gray-100 dark:bg-gray-900  text-gray-100 shadow-xl rounded-2xl space-y-8">
      <h2 className="text-3xl font-semibold text-black dark:text-gray-200 tracking-tight text-center">Advanced Candidate Search</h2>

      {/* Skills / Keywords */}
      <div>
        <label className="block text-lg text-black dark:text-gray-200 font-medium mb-1">Skills / Keywords</label>
        <div className="flex gap-2">
          <input
            type="text"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Enter a skill and press Enter or Add"
            className="flex-1 border border-gray-300 dark:border-gray-700 dark:bg-gray-800 text-gray-800 dark:text-white rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <button
            onClick={addKeyword}
            className="bg-primary hover:bg-blue-700 text-white px-5 py-2 rounded-lg transition"
          >
            Add
          </button>
        </div>

        {/* Keyword Tags */}
        <div className="flex flex-wrap gap-2 mt-3">
          {keywords.map((kw, idx) => (
            <span
              key={idx}
              className="flex items-center bg-primary text-black border-gray border-2 px-3 py-1 rounded-full text-sm font-medium"
            >
              {kw}
              <button
                onClick={() => removeKeyword(kw)}
                className="ml-2 text-red-700 hover:text-red-700 text-lg font-bold"
              >
                &times;
              </button>
            </span>
          ))}
        </div>

      {/* <div className="mt-4 flex items-center gap-3">
        
          <span className="mr-3   text-sm font-medium text-gray-700 dark:text-gray-200">
            Mark all keywords mandatory
          </span></div>
          <div className="relative">
            <label htmlFor="mandatoryToggle" className="inline-flex items-center cursor-pointer">
      <input
        type="checkbox"
        id="mandatoryToggle"
        checked={mandatoryAll}
        onChange={(e) => setMandatoryAll(e.target.checked)}
        className="sr-only peer"
      />
      <div className="w-8 h-3 bg-gray-900 dark:bg-gray-300 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-blue-500 rounded-full peer peer-checked:bg-blue-600 transition-colors"></div>
      <div className="absolute top-1.5 left-0.5 bg-white w-3 h-3 rounded-full transition-transform peer-checked:translate-x-4"></div>
</label>
</div> */}

</div>

      {/* Experience Range */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label className="block text-lg text-black dark:text-gray-200 font-medium mb-1">Min Experience (Years)</label>
          <input
            type="number"
            value={experienceMin}
            onChange={(e) => setExperienceMin(e.target.value)}
            min="0"
            className="w-full border border-gray-300 dark:border-gray-700 dark:bg-gray-800  dark:text-white text-black rounded-lg px-4 py-2"
          />
        </div>
        <div>
          <label className="block text-lg text-black dark:text-gray-200 font-medium mb-1">Max Experience (Years)</label>
          <input
            type="number"
            value={experienceMax}
            onChange={(e) => setExperienceMax(e.target.value)}
            min="0"
            className="w-full border border-gray-300 dark:border-gray-700 dark:bg-gray-800  dark:text-white text-black rounded-lg px-4 py-2"
          />
        </div>
      </div>

      {/* Salary Range */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label className="block text-lg text-black dark:text-gray-200 font-medium mb-1">Min Expected CTC (LPA)</label>
          <input
            type="number"
            value={salaryMin}
            onChange={(e) => setSalaryMin(e.target.value)}
            min="0"
            className="w-full border border-gray-300 dark:border-gray-700 dark:bg-gray-800  dark:text-white text-black rounded-lg px-4 py-2"
          />
        </div>
        <div>
          <label className="block text-lg text-black dark:text-gray-200 font-medium mb-1">Max Expected CTC (LPA)</label>
          <input
            type="number"
            value={salaryMax}
            onChange={(e) => setSalaryMax(e.target.value)}
            min="0"
            className="w-full border border-gray-300 dark:border-gray-700 dark:bg-gray-800  dark:text-white text-black rounded-lg px-4 py-2"
          />
        </div>
      </div>

      {/* Location */}
      <div>
        <label className="block text-lg text-black dark:text-gray-200 font-medium mb-1">Current Location</label>
        <input
          type="text"
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          className="w-full border border-gray-300 dark:border-gray-700 dark:bg-gray-800  dark:text-white text-black rounded-lg px-4 py-2"
        />
      </div>

      {/* Name / Contact Search */}
      <div>
        <label className="block text-lg text-black dark:text-gray-200 font-medium mb-1">Candidate Name / Contact</label>
        <input
          type="text"
          value={personalSearch}
          onChange={(e) => setPersonalSearch(e.target.value)}
          placeholder="Enter name, email, or phone"
          className="w-full border border-gray-300 dark:border-gray-700 dark:bg-gray-800  dark:text-white text-black rounded-lg px-4 py-2"
        />
      </div>

      {/* Search Button */}
      <div className="text-center pt-4">
        <button
          onClick={handleSearch}
          className="bg-green-600 hover:bg-green-700 text-white px-8 py-3 text-lg rounded-lg transition"
        >
          Search Candidates
        </button>
      </div>
    </div>
  );
}
