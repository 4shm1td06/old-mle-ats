import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSupabase } from '../contexts/SupabaseContext';
import { EyeIcon,
  EyeOffIcon

 } from 'lucide-react';

const ChangePassword = () => {
  const { supabase } = useSupabase();
  const navigate = useNavigate();

  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const handleSubmit = async () => {
    setError('');
    setSuccess('');

    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    const strongPassword = /^(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*]).{6,}$/;
    if (!strongPassword.test(password)) {
      setError('Password must include uppercase, number, and special character.');
      return;
    }

    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);

    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (!user || userError) {
      setError('User session expired. Please log in again.');
      setLoading(false);
      return;
    }

    const { error: updateError } = await supabase.auth.updateUser({
      password: password,
    });

    if (updateError) {
      setError(updateError.message);
      setLoading(false);
      return;
    }

    await supabase
      .from('users')
      .update({ must_change_password: false })
      .eq('id', user.id);

    setSuccess('Password updated. Redirecting...');
    setLoading(false);

    setTimeout(() => {
      navigate('/dashboard', { replace: true });
    }, 1500);
  };

  // Password strength evaluation
  const getPasswordStrength = (pwd) => {
    if (!pwd) return { label: '', color: '' };
    const length = pwd.length >= 8;
    const hasUpper = /[A-Z]/.test(pwd);
    const hasNumber = /\d/.test(pwd);
    const hasSymbol = /[!@#$%^&*]/.test(pwd);

    const score = [length, hasUpper, hasNumber, hasSymbol].filter(Boolean).length;

    switch (score) {
      case 0:
      case 1:
        return { label: 'Weak', color: 'bg-red-500' };
      case 2:
        return { label: 'Fair', color: 'bg-yellow-500' };
      case 3:
        return { label: 'Good', color: 'bg-blue-500' };
      case 4:
        return { label: 'Strong', color: 'bg-green-500' };
      default:
        return { label: '', color: '' };
    }
  };

  const strength = getPasswordStrength(password);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-900 text-white">
      <div className="bg-white/10 p-6 rounded-lg shadow-lg max-w-md w-full">
        <h2 className="text-2xl font-bold mb-4">Change Your Password</h2>

        <div className="mb-3">
          <label htmlFor="password" className="block text-sm mb-1">New Password</label>
          <div className="relative">
            <input
              id="password"
              type={showConfirm ? 'text' : 'password'}
              autoComplete="new-password"
              placeholder="New Password"
              className="w-full p-2 pr-10 rounded bg-white/5 border border-white/10"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
           
          </div>
          {strength.label && (
            <div className="mt-2 text-sm flex items-center gap-2">
              <div className={`w-3 h-3 rounded-full ${strength.color}`}></div>
              <span className="text-white">{strength.label} Password</span>
            </div>
          )}
        </div>

        <div className="mb-3">
          <label htmlFor="confirm" className="block text-sm mb-1">Confirm Password</label>
          <div className="relative">
            <input
              id="confirm"
              type={showConfirm ? 'text' : 'password'}
              autoComplete="new-password"
              placeholder="Confirm Password"
              className="w-full p-2 pr-10 rounded bg-white/5 border border-white/10"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
            />
          </div>
          <div className='mb-1'> 
            <label className='block text-sm mb-1'>show password
              <span
               onClick={() => setShowConfirm(!showConfirm)}
               className="absolute cursor-pointer left-80 text-sm text-gray-300 "
              >
               {showConfirm ? <EyeOffIcon /> : <EyeIcon />}
              </span>
            </label>
            </div>
        </div>

        {error && <p className="text-red-500 mb-2" aria-live="polite">{error}</p>}
        {success && <p className="text-green-500 mb-2" aria-live="polite">{success}</p>}

        <button
          onClick={handleSubmit}
          disabled={loading}
          className={`w-full px-4 py-2 rounded ${loading ? 'bg-gray-500' : 'bg-blue-600 hover:bg-blue-700'} transition duration-200`}
        >
          {loading ? 'Updating...' : 'Update Password'}
        </button>
      </div>
    </div>
  );
};

export default ChangePassword;
