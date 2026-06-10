import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRightStartOnRectangleIcon } from '@heroicons/react/24/outline';
import { SettingsIcon } from 'lucide-react';
import { useSupabase } from '../contexts/SupabaseContext';

const ProfileDropdown = () => {
  const [open, setOpen] = useState(false);
  const [fullName, setFullName] = useState('');
  const dropdownRef = useRef(null);
  const navigate = useNavigate();
  const { supabase, user } = useSupabase();

  useEffect(() => {
    const fetchFullName = async () => {
      if (user) {
        const { data, error } = await supabase
          .from('users')
          .select('full_name')
          .eq('id', user.id)
          .single();

        if (data?.full_name) setFullName(data.full_name);
        else setFullName('User');

        if (error) console.error('Error fetching full_name:', error);
      }
    };

    fetchFullName();
  }, [user, supabase]);

  const getInitials = (name) => {
    if (!name) return 'U';
    const words = name.trim().split(' ');
    if (words.length >= 2) return (words[0][0] + words[1][0]).toUpperCase();
    return words[0][0].toUpperCase();
  };

  const initials = getInitials(fullName);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    localStorage.clear();
    navigate('/login');
  };

  return (
    <div className="relative inline-block text-left" ref={dropdownRef}>
      <button
        onClick={() => setOpen(!open)}
        className="w-10 h-10 rounded-full bg-primary text-white font-bold flex items-center justify-center"
      >
        {initials}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-48 bg-gray-800 border-black rounded-md shadow-lg z-50">
          <div
            className='px-4 py-2 text-white hover:bg-gray-500 flex items-center cursor-pointer'
            onClick={() => navigate('/settings')}
          >
            <SettingsIcon className='w-5 h-5 mr-2'/>
            settings 
          </div>
          <div
            className="px-4 py-2 text-red-600 hover:bg-gray-500 flex items-center cursor-pointer"
            onClick={handleLogout}
          >
            <ArrowRightStartOnRectangleIcon className="w-5 h-5 mr-2" />
            Logout
          </div>
        </div>
      )}
    </div>
  );
};

export default ProfileDropdown;
