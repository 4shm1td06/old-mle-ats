import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSupabase } from '../contexts/SupabaseContext';

const Login = () => {
  const { supabase } = useSupabase();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const checkUser = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) navigate('/');
    };
    checkUser();
  }, [navigate, supabase]);

  const handleLogin = async (e) => {
  e.preventDefault();
  setError(null);
  setLoading(true);

  const { error, data } = await supabase.auth.signInWithPassword({
    email: email.trim().toLowerCase(),
    password,
  });

  setLoading(false);

  if (error) {
    setError(error.message);
  } else {
    const user = data?.user;

    // ✅ Check if default password was used
    if (password === 'mle@123#') {
      navigate('/change-password');  // Force user to change password
    } else {
      const mustChangePassword = user?.user_metadata?.must_change_password;
      if (mustChangePassword) {
        navigate('/change-password');
      } else {
        navigate('/');
      }
    }
  }
};


  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-white">
      <div className="w-full max-w-md bg-white shadow-xl rounded-lg p-8 border border-gray-200">
        <div className="text-center mb-6">
          <img
            src="/mle-logo-2023.png"
            alt="MLE Systems Logo"
            className="mx-auto h-12 mb-4"
          />
          <h1 className="text-2xl font-semibold text-gray-700">MLE-Systems ATS Login</h1>
          <p className="text-sm text-gray-500 mt-1">Sign in to continue</p>
        </div>

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-gray-600">Email Address</label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              className="w-full border border-gray-300 p-3 rounded focus:outline-none focus:ring focus:border-blue-400"
              placeholder="Email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div>
            <label htmlFor="password" className="block text-sm font-medium text-gray-600">Password</label>
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              className="w-full border border-gray-300 p-3 rounded focus:outline-none focus:ring focus:border-blue-400"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          {error && (
            <p className="text-red-500 text-sm text-center" aria-live="polite">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className={`w-full ${loading ? 'bg-gray-400' : 'bg-blue-600 hover:bg-blue-700'} text-white py-3 rounded transition duration-200`}
          >
            {loading ? 'Signing In...' : 'Sign In'}
          </button>
        </form>

        <p className="text-xs text-center text-gray-400 mt-6">
          © {new Date().getFullYear()} MLE Systems. All rights reserved.
        </p>
      </div>
    </div>
  );
};

export default Login;
