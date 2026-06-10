import React, { useEffect, useState } from 'react';
import { useSupabase } from '../contexts/SupabaseContext';

export default function UserPage() {
  const { supabase, user, session } = useSupabase();
  const [users, setUsers] = useState([]);
  const [newUser, setNewUser] = useState({ email: '', full_name: '', role: 'recruiter' });
  const [loading, setLoading] = useState(false);

  // 1. Restrict access to admin only
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    const checkRole = async () => {
      const { data, error } = await supabase
        .from('users')
        .select('role')
        .eq('id', user?.id)
        .single();
      if (data?.role === 'admin') {
        setIsAdmin(true);
        fetchUsers();
      }
    };
    if (user) checkRole();
  }, [user]);

  // 2. Fetch existing users
  const fetchUsers = async () => {
    const { data, error } = await supabase.from('users').select('*').order('created_at', { ascending: false });
    if (data) setUsers(data);
  };

  // 3. Add new user logic
 const handleAddUser = async () => {
  setLoading(true);
  const { email, full_name, role } = newUser;

  if (!email || !full_name || !role) {
    alert('Please fill all fields');
    setLoading(false);
    return;
  }

  try {
    const response = await fetch(`${console.log("Function URL:", process.env.REACT_APP_SUPABASE_FUNCTION_URL)}/create-user`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email, full_name, role }),
    });

    const result = await response.json();

    if (!response.ok) {
      alert('Error: ' + result.error);
    } else {
      fetchUsers();
      setNewUser({ email: '', full_name: '', role: 'recruiter' });
    }
  } catch (err) {
    alert('Unexpected error: ' + err.message);
  }

  setLoading(false);
};

  return (
    <div className="max-w-4xl mx-auto px-4 py-10 space-y-8">
      <h1 className="text-3xl font-bold text-white mb-4">User Management</h1>

      {/* Add New User Form */}
      <div className="bg-gray-800 p-6 rounded-xl shadow space-y-4">
        <h2 className="text-xl font-semibold text-white">Add New User</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <input
            type="text"
            placeholder="Full Name"
            value={newUser.full_name}
            onChange={(e) => setNewUser({ ...newUser, full_name: e.target.value })}
            className="p-2 rounded bg-gray-700 text-white"
          />
          <input
            type="email"
            placeholder="Email"
            value={newUser.email}
            onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
            className="p-2 rounded bg-gray-700 text-white"
          />
          <select
            value={newUser.role}
            onChange={(e) => setNewUser({ ...newUser, role: e.target.value })}
            className="p-2 rounded bg-gray-700 text-white"
          >
            <option value="recruiter">Recruiter</option>
            <option value="sales">Sales</option>
            <option value="admin">Admin</option>
          </select>
        </div>
        <button
          onClick={handleAddUser}
          disabled={loading}
          className="mt-4 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50"
        >
          {loading ? 'Adding...' : 'Add User'}
        </button>
      </div>

      {/* User List */}
      <div className="bg-gray-800 p-6 rounded-xl shadow">
        <h2 className="text-xl font-semibold text-white mb-4">Existing Users</h2>
        <table className="w-full text-white">
          <thead className="text-left text-gray-400 border-b border-gray-600">
            <tr>
              <th className="py-2">Name</th>
              <th>Email</th>
              <th>Role</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className="border-b border-gray-700 hover:bg-gray-700 transition">
                <td className="py-2">{u.full_name}</td>
                <td>{u.email}</td>
                <td className="capitalize">{u.role}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
