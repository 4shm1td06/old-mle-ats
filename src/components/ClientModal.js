import React, { useState, useEffect } from 'react';
import { useSupabase } from '../contexts/SupabaseContext';
import { XMarkIcon } from '@heroicons/react/24/outline';
import FloatingCitySelect from './ui/FloatingMenuSelect'; // Adjust path if needed

const ClientModal = ({ client = null, onClose, onSave }) => {
  const { supabase } = useSupabase();

  const [formData, setFormData] = useState({
    name: '',
    industry: '',
    email: '',
    poc: '',
  });

  const [selectedCities, setSelectedCities] = useState([]);

  useEffect(() => {
    if (client) {
      setFormData({
        name: client.name || '',
        industry: client.industry || '',
        email: client.email || '',
        poc: client.poc || '',
      });

      // Pre-fill selected cities
      if (client.location) {
        const cities = client.location.split(';').map((loc) => loc.trim());
        const cityObjects = cities.map((loc) => ({
          value: loc,
          label: loc,
        }));
        setSelectedCities(cityObjects);
      }
    }
  }, [client]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleCitiesChange = (selectedOptions) => {
    setSelectedCities(selectedOptions || []);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const locationString = selectedCities.map((c) => c.value).join('; ');

    const payload = {
      ...formData,
      location: locationString,
    };

    let result;

    if (client?.id) {
      // Update existing client (do not update added_by)
      result = await supabase
        .from('clients')
        .update(payload)
        .eq('id', client.id);
    } else {
      // Create new client with added_by
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        alert('User not authenticated.');
        return;
      }

      payload.added_by = user.id;

      result = await supabase.from('clients').insert([payload]);
    }

    if (result.error) {
      console.error('Error saving client:', result.error.message);
      alert('Failed to save client.');
    } else {
      onSave?.(); // Refresh parent list
      onClose();  // Close modal
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center">
      <div className="bg-gray-900 p-6 rounded-xl w-full max-w-lg relative shadow-xl">
        <button
          className="absolute top-4 right-4 text-gray-400 hover:text-white"
          onClick={onClose}
        >
          <XMarkIcon className="w-6 h-6" />
        </button>

        <h2 className="text-2xl font-bold mb-4 text-blue-400">
          {client ? 'Edit Client' : 'Add Client'}
        </h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            name="name"
            value={formData.name}
            onChange={handleChange}
            placeholder="Client Name"
            className="w-full p-2 rounded bg-white/10 text-white border border-white/20"
            required
          />
          <input
            name="poc"
            value={formData.poc}
            onChange={handleChange}
            placeholder="Point of Contact"
            className="w-full p-2 rounded bg-white/10 text-white border border-white/20"
            required
          />
          <input
            name="email"
            value={formData.email}
            onChange={handleChange}
            placeholder="Email"
            type="email"
            className="w-full p-2 rounded bg-white/10 text-white border border-white/20"
            required
          />
          <FloatingCitySelect
            value={selectedCities}
            onChange={handleCitiesChange}
          />
          <input
            name="industry"
            value={formData.industry}
            onChange={handleChange}
            placeholder="Industry"
            className="w-full p-2 rounded bg-white/10 text-white border border-white/20"
          />

          <div className="text-right">
            <button
              type="submit"
              className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded"
            >
              {client ? 'Update Client' : 'Add Client'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ClientModal;
