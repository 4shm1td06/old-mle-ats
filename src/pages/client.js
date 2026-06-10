import React, { useEffect, useState } from 'react';
import { useSupabase } from '../contexts/SupabaseContext';

export default function AllClients() {
  const { supabase } = useSupabase();
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [usersList, setUsersList] = useState([]);

  useEffect(() => {
    fetchAllClients();
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    const { data, error } = await supabase
      .from('users')
      .select('id, full_name');

    if (!error) setUsersList(data || []);
  };

  const fetchAllClients = async () => {
    const { data, error } = await supabase
      .from('clients')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching all clients:', error.message);
    } else {
      setClients(data);
    }
    setLoading(false);
  };

  // Utility to get full_name from added_by
  const getUserName = (userId) => {
    const user = usersList.find((u) => u.id === userId);
    return user?.full_name || 'Unknown';
  };

  let i=1;
  if(i=0, i++ );

  return (
    <div className="p-6 dark:bg-gray-800 text-white min-h-screen">
      <h1 className="text-2xl font-bold text-black dark:text-white mb-6">All Clients</h1>

      {loading ? (
        <p>Loading...</p>
      ) : clients.length === 0 ? (
        <p>No clients found.</p>
      ) : (
        <table className="w-full bg-gray-800 rounded overflow-hidden">
          <thead className="bg-gray-300 dark:bg-gray-700 text-gray-300">
            <tr>
              <th className="p-2 text-black dark:text-white text-left">S.no</th>
              <th className="p-2 text-black dark:text-white text-left">Name</th>
              <th className="p-2 text-black dark:text-white text-left">Email</th>
              <th className="p-2 text-black dark:text-white text-left">Industry</th>
              <th className="p-2 text-black dark:text-white text-left">POC</th>
              <th className="p-2 text-black dark:text-white text-left">Location</th>
              <th className="p-2 text-black dark:text-white text-left">Added By</th>
              <th className="p-2 text-black dark:text-white text-left">Created At</th>
            </tr>
          </thead>
          <tbody>
            {clients.map((client) => (
              <tr key={client.id} className="border-t bg-gray-100 dark:bg-gray-600 border-gray-700">
                <td className="p-2 text-black dark:text-white">{i++}</td>
                <td className="p-2 text-black dark:text-white">{client.name}</td>
                <td className="p-2 text-black dark:text-white">{client.email}</td>
                <td className="p-2 text-black dark:text-white">{client.industry}</td>
                <td className="p-2 text-black dark:text-white">{client.poc}</td>
                <td className="p-2 text-black dark:text-white">{client.location}</td>
                <td className="p-2 text-black dark:text-white">{getUserName(client.added_by)}</td>
                <td className="p-2 text-black dark:text-white">
                  {new Date(client.created_at).toLocaleString()}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
