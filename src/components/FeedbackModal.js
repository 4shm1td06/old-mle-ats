import React, { useState, useEffect } from 'react';
import { useSupabase } from '../contexts/SupabaseContext';
import { XMarkIcon } from '@heroicons/react/24/outline';

const FeedbackModal = ({ candidateId, onClose }) => {
  const { supabase, session } = useSupabase();
  const [candidate, setCandidate] = useState(null);
  const [comment, setComment] = useState('');
  const [rating, setRating] = useState('');
  const [existingFeedback, setExistingFeedback] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (candidateId) {
      fetchCandidate();
      fetchFeedback();
    }
  }, [candidateId]);

  const fetchCandidate = async () => {
    const { data, error } = await supabase
      .from('candidates')
      .select('*')
      .eq('id', candidateId)
      .single();
    if (!error) setCandidate(data);
  };

  const fetchFeedback = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('feedback')
      .select('*')
      .eq('candidate_id', candidateId)
      .eq('sales_id', session.user.id)
      .single();

    if (!error && data) {
      setExistingFeedback(data);
      setComment(data.comment);
      setRating(data.rating);
    }
    setLoading(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);

    const payload = {
      candidate_id: candidateId,
      sales_id: session.user.id,
      comment,
      rating: rating ? parseInt(rating) : null,
    };

    const { error } = existingFeedback
      ? await supabase.from('feedback').update(payload).eq('id', existingFeedback.id)
      : await supabase.from('feedback').insert(payload);

    setSaving(false);
    if (!error) {
      onClose();
    } else {
      alert('Error saving feedback');
    }
  };

  if (loading || !candidate) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex justify-center items-center">
      <div className="bg-white p-6 rounded-lg w-full max-w-md">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-semibold text-gray-800">Feedback for {candidate.name}</h2>
          <button onClick={onClose}>
            <XMarkIcon className="w-6 h-6 text-gray-500 hover:text-gray-800" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-sm text-gray-700">Rating (1–5)</label>
            <input
              type="number"
              min="1"
              max="5"
              value={rating}
              onChange={(e) => setRating(e.target.value)}
              className="w-full border rounded-lg px-3 py-2 mt-1"
              placeholder="e.g. 4"
            />
          </div>
          <div>
            <label className="text-sm text-gray-700">Comment</label>
            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              rows="4"
              className="w-full border rounded-lg px-3 py-2 mt-1"
              placeholder="Write feedback here..."
            />
          </div>

          <div className="flex justify-end space-x-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
            >
              {saving ? 'Saving...' : existingFeedback ? 'Update Feedback' : 'Submit Feedback'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default FeedbackModal;
