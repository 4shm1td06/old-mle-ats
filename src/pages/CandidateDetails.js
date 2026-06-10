import React, { useEffect, useState } from 'react';
import { useParams, useLocation } from 'react-router-dom';
import * as pdfjsLib from 'pdfjs-dist';

pdfjsLib.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.js`;

export default function CandidateDetails() {
  const { id } = useParams();
  const location = useLocation();
  const { candidate, keywords = [] } = location.state || {};
  const [selectedCandidate, setSelectedCandidate] = useState(candidate);
  const [jdFile, setJdFile] = useState(null);
  const [jdKeywords, setJdKeywords] = useState([]);

  useEffect(() => {
    if (!candidate) {
      // Optional fetch from Supabase
    }
  }, [candidate]);

  const handleJDUpload = async (e) => {
    const file = e.target.files[0];
    setJdFile(file);

    if (file && file.type === 'application/pdf') {
      const reader = new FileReader();
      reader.onload = async () => {
        const typedarray = new Uint8Array(reader.result);
        const pdf = await pdfjsLib.getDocument(typedarray).promise;
        let fullText = '';
        for (let i = 1; i <= pdf.numPages; i++) {
          const page = await pdf.getPage(i);
          const content = await page.getTextContent();
          const text = content.items.map(item => item.str).join(' ');
          fullText += text + ' ';
        }
        const keywords = extractKeywordsFromJD(fullText);
        setJdKeywords(keywords);
      };
      reader.readAsArrayBuffer(file);
    } else {
      alert('Only PDF files are supported currently.');
    }
  };

  const extractKeywordsFromJD = (text) => {
    const stopwords = new Set([
      'and', 'or', 'the', 'with', 'a', 'to', 'for', 'in', 'of',
      'on', 'at', 'by', 'as', 'an', 'is', 'are', 'be', 'from'
    ]);
    return Array.from(
      new Set(
        text
          .toLowerCase()
          .replace(/[^a-zA-Z0-9\s]/g, '')
          .split(/\s+/)
          .filter(word => word.length > 2 && !stopwords.has(word))
      )
    ).slice(0, 50);
  };

  const calculateMatchScore = () => {
    if (!selectedCandidate || !jdKeywords.length) return 0;
    const allSkills = [
      ...(selectedCandidate.skills || []),
      ...(selectedCandidate.relevant_skills || [])
    ];
    const matchedCount = jdKeywords.filter(kw =>
      allSkills.some(skill => skill.toLowerCase().includes(kw.toLowerCase()))
    ).length;
    return Math.round((matchedCount / jdKeywords.length) * 100);
  };

  if (!selectedCandidate) {
    return <div className="p-8 text-gray-500 text-lg text-center">Candidate not found.</div>;
  }

  return (
    <div className="max-w-6xl mx-auto px-6 py-10 space-y-10">
      {/* Header */}
      <div className="border-b pb-6">
        <h1 className="text-4xl font-bold text-white">
          {selectedCandidate.first_name} {selectedCandidate.last_name}
        </h1>
        <div className="mt-2 text-white text-lg font-medium">{selectedCandidate.role || 'Candidate'}</div>
      </div>

      {/* Contact Info */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {[
          { label: 'Email', value: selectedCandidate.email },
          { label: 'Phone', value: selectedCandidate.phone }
        ].map((item, idx) => (
          <div key={idx} className="p-5 bg-gray-800 rounded-xl shadow-md hover:shadow-lg transition">
            <h2 className="text-sm font-medium text-gray-300 uppercase">{item.label}</h2>
            <p className="text-white text-lg mt-1">{item.value}</p>
          </div>
        ))}
      </div>

      {/* Resume Viewer */}
      <div className="bg-gray-800 rounded-xl shadow-md p-6">
        <h2 className="text-2xl font-semibold text-white mb-4">Resume</h2>
        {selectedCandidate.resume_url ? (
          <iframe
            src={selectedCandidate.resume_url}
            title="Resume"
            className="w-full h-[600px] rounded-lg border border-gray-600"
          />
        ) : (
          <p className="text-gray-400 italic">No resume available.</p>
        )}
      </div>

      {/* Deployment History */}
      <div className="bg-gray-800 rounded-xl shadow-md p-6">
        <h2 className="text-2xl font-semibold text-white mb-4">Deployment History</h2>
        {selectedCandidate.deployment_history?.length ? (
          <ul className="list-disc list-inside text-white space-y-2">
            {selectedCandidate.deployment_history.map((entry, idx) => (
              <li key={idx}>{entry}</li>
            ))}
          </ul>
        ) : (
          <p className="text-gray-400 italic">No deployment history available.</p>
        )}
      </div>

      {/* JD Upload */}
      <div className="bg-gray-800 rounded-xl shadow-md p-6 space-y-4">
        <h2 className="text-2xl font-semibold text-white">Upload JD</h2>
        <label className="flex items-center space-x-3 text-white cursor-pointer">
          <input
            type="file"
            accept=".pdf"
            onChange={handleJDUpload}
            className="hidden"
          />
          <span className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium shadow">
            Choose PDF
          </span>
          {jdFile && <span className="text-sm text-green-400">{jdFile.name}</span>}
        </label>
        {jdKeywords.length > 0 && (
          <div className="text-sm text-green-400">
            ✅ {jdKeywords.length} keywords extracted from JD.
          </div>
        )}
      </div>

      {/* JD Match Score */}
      <div className="bg-gray-800 rounded-xl shadow-md p-6 flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-semibold text-white">JD Matching Score</h2>
          <p className="text-gray-400 text-sm">Based on uploaded JD file</p>
        </div>
        <div className="text-5xl font-bold text-green-500">{calculateMatchScore()}%</div>
      </div>

      {/* Matched Keywords */}
      {jdKeywords.length > 0 && (
        <div className="bg-gray-800 rounded-xl shadow-md p-6">
          <h2 className="text-xl font-semibold text-white mb-4">Top Extracted JD Keywords</h2>
          <div className="flex flex-wrap gap-2">
            {jdKeywords.map((kw, i) => (
              <span
                key={i}
                className="px-3 py-1 bg-gray-700 text-white text-sm rounded-full border border-gray-600"
              >
                {kw}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
