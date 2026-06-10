import React, { useEffect, useState } from 'react';
import { useSupabase } from '../contexts/SupabaseContext';
import InterviewScheduler from './InterviewScheduler';
import { XMarkIcon } from '@heroicons/react/24/outline';

export default function ApplicationDetail({ application, onClose }) {
  const { supabase } = useSupabase();
  const [notes, setNotes] = useState([]);
  const [noteContent, setNoteContent] = useState('');

  useEffect(() => {
    const fetchNotes = async () => {
      const { data } = await supabase.from('notes').select('*').eq('application_id', application.id);
      setNotes(data || []);
    };
    fetchNotes();
  }, [application.id]);

  const addNote = async () => {
    if (!noteContent.trim()) return;
    const { error } = await supabase.from('notes').insert([{ application_id: application.id, content: noteContent, author_name: 'HR' }]);
    if (!error) {
      setNoteContent('');
      setNotes([...notes, { content: noteContent, author_name: 'HR' }]);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-40 flex justify-center items-center z-50">
      <div className="bg-white rounded-lg p-6 w-full max-w-3xl overflow-y-auto max-h-[90vh]">
        <div className="flex justify-between mb-4">
          <h2 className="text-xl font-bold">Application Detail</h2>
          <button onClick={onClose}><XMarkIcon className="w-6 h-6 text-gray-500" /></button>
        </div>

        <p><strong>Candidate:</strong> {application.candidates?.first_name} {application.candidates?.last_name}</p>
        <p><strong>Job:</strong> {application.jobs?.title}</p>
        <p><strong>Status:</strong> {application.status}</p>
        <p><strong>Cover Letter:</strong> {application.cover_letter}</p>

        <div className="mt-6">
          <h3 className="text-lg font-semibold mb-2">Notes</h3>
          {notes.map((n, idx) => (
            <div key={idx} className="border-t pt-2 text-sm">
              <p><strong>{n.author_name}</strong> — {new Date(n.created_at).toLocaleString()}</p>
              <p>{n.content}</p>
            </div>
          ))}
          <textarea value={noteContent} onChange={(e) => setNoteContent(e.target.value)} className="w-full border mt-2 p-2 rounded" placeholder="Add a note..." rows="3" />
          <button onClick={addNote} className="bg-blue-600 text-white px-4 py-2 rounded mt-2">Add Note</button>
        </div>

        <div className="mt-6">
          <h3 className="text-lg font-semibold mb-2">Schedule Interview</h3>
          <InterviewScheduler applicationId={application.id} />
        </div>
      </div>
    </div>
  );
}

