import React, { useEffect, useState } from 'react';
import { useSupabase } from '../contexts/SupabaseContext';

const Interview = () => {
  const { supabase } = useSupabase();
  const [interviews, setInterviews] = useState([]);
  const [newInterview, setNewInterview] = useState({
    candidate_id: '',
    job_id: '',
    date: '',
    time: '',
    mode: 'Virtual',
    notes: '',
  });

  const fetchInterviews = async () => {
    const { data, error } = await supabase
      .from('interviews')
      .select('*')
      .order('date', { ascending: true });
    if (error) console.error(error);
    else setInterviews(data);
  };

  const handleChange = (e) => {
    setNewInterview({ ...newInterview, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const { error } = await supabase.from('interviews').insert([newInterview]);
    if (error) alert('Error scheduling interview');
    else {
      fetchInterviews();
      setNewInterview({ candidate_id: '', job_id: '', date: '', time: '', mode: 'Virtual', notes: '' });
    }
  };

  useEffect(() => {
    fetchInterviews();
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-black via-gray-900 to-gray-800 text-white p-6">
      <h2 className="text-3xl font-bold text-cyan-400 mb-6"> Interview Scheduler</h2>

      {/* Interview Form */}
      <form
        onSubmit={handleSubmit}
        className="bg-white/10 backdrop-blur-md border border-white/20 rounded-xl p-6 mb-8 shadow-lg grid gap-4 md:grid-cols-2"
      >
        <input
          type="text"
          name="candidate_id"
          placeholder=" Candidate ID"
          value={newInterview.candidate_id}
          onChange={handleChange}
          className="bg-white/5 border border-cyan-500 rounded-lg px-4 py-2 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-cyan-500"
          required
        />
        <input
          type="text"
          name="job_id"
          placeholder=" Job ID"
          value={newInterview.job_id}
          onChange={handleChange}
          className="bg-white/5 border border-cyan-500 rounded-lg px-4 py-2 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-cyan-500"
          required
        />
        <input
          type="date"
          name="date"
          value={newInterview.date}
          onChange={handleChange}
          className="bg-white/5 border border-cyan-500 rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-2 focus:ring-cyan-500"
          required
        />
        <input
          type="time"
          name="time"
          value={newInterview.time}
          onChange={handleChange}
          className="bg-white/5 border border-cyan-500 rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-2 focus:ring-cyan-500"
          required
        />
        <select
          name="mode"
          value={newInterview.mode}
          onChange={handleChange}
          className="bg-white/5 border border-cyan-500 rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-2 focus:ring-cyan-500"
        >
          <option value="Virtual">Virtual</option>
          <option value="In-Person"> In-Person</option>
        </select>
        <input
          type="text"
          name="notes"
          placeholder=" Notes"
          value={newInterview.notes}
          onChange={handleChange}
          className="bg-white/5 border border-cyan-500 rounded-lg px-4 py-2 text-white placeholder-gray-400 col-span-full focus:outline-none focus:ring-2 focus:ring-cyan-500"
        />
        <button
          type="submit"
          className="col-span-full bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-600 hover:to-blue-700 text-white font-semibold py-2 px-4 rounded-xl transition shadow-md"
        >
           Schedule Interview
        </button>
      </form>

      {/* Interview List */}
      <div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-xl p-6 shadow-lg">
        <h3 className="text-xl font-semibold text-cyan-300 mb-4">📆 Upcoming Interviews</h3>
        <ul className="space-y-3">
          {interviews.length === 0 ? (
            <li className="text-gray-400">No interviews scheduled.</li>
          ) : (
            interviews.map((int) => (
              <li
                key={int.id}
                className="border border-white/10 rounded-lg p-3 bg-white/5 hover:bg-white/10 transition text-sm"
              >
                <div className="font-semibold text-white">
                  Candidate #{int.candidate_id} – Job #{int.job_id}
                </div>
                <div className="text-gray-300">
                  🕓 {int.date} at {int.time} ({int.mode})
                </div>
                {int.notes && (
                  <div className="text-gray-400 text-xs mt-1">🗒 Notes: {int.notes}</div>
                )}
              </li>
            ))
          )}
        </ul>
      </div>
    </div>
  );
};

export default Interview;
