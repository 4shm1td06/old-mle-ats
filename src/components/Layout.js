  import React, { useEffect, useState } from 'react';
  import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
  import {
    HomeIcon,
    BriefcaseIcon,
    UserIcon,
    UserGroupIcon,
    ChartBarIcon,
    ArrowRightOnRectangleIcon,
    PlusIcon,
    UserCircleIcon,
  } from '@heroicons/react/24/outline';
  import { ChevronDownIcon } from '@heroicons/react/20/solid';
  import { useTheme } from '../contexts/ThemeContext';
  import { Menu } from '@headlessui/react';
  import { useSupabase } from '../contexts/SupabaseContext';
  import UserPage from '../pages/users';
  import CandidateModal from '../components/CandidateModal';
  import JobModal from '../components/JobModal';
  import ClientModal from '../components/ClientModal';
  import ResumeModal from '../components/ResumeModal';
  import Loader from './Loading';
  import DeadlineWarningModal from '../components/DeadlineWarningModal';
  import { isToday, isTomorrow, parseISO } from 'date-fns';
  import ProfileDropdown from './ProfileDropdown';

  export default function Layout() {
    const location = useLocation();
    const navigate = useNavigate();
    const { supabase } = useSupabase();

    const [activeModule, setActiveModule] = useState('');
    const [showBanner, setShowBanner] = useState(false);
    const [openModal, setOpenModal] = useState(null);
    const [userRole, setUserRole] = useState(null);
    const [loading, setLoading] = useState(true);

    const [jobsWithDeadline, setJobsWithDeadline] = useState([]);
    const [showDeadlineModal, setShowDeadlineModal] = useState(false);
    

    // Loader on route change
    useEffect(() => {
      setLoading(true);
      const timer = setTimeout(() => setLoading(false), 1000);
      return () => clearTimeout(timer);
    }, [location.pathname]);

    // Fetch user role
    useEffect(() => {
      fetchUserRole();
    }, []);

    const fetchUserRole = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const { data, error } = await supabase
          .from('users')
          .select('role')
          .eq('id', user.id)
          .single();
        if (!error && data) {
          setUserRole(data.role);
        } else {
          console.error('Error fetching user role:', error);
        }
      }
    };

    const handleLogout = async () => {
      await supabase.auth.signOut();
      navigate('/login');
    };

    const triggerModuleBanner = (name) => {
      setActiveModule(name);
      setShowBanner(true);
      setTimeout(() => setShowBanner(false), 2000);
    };

    const fetchDeadlineJobs = async () => {
      const { data, error } = await supabase
        .from('jobs')
        .select('id, title, deadline, assigned_to')
        
      if (error) {
        console.error('Error fetching deadline jobs:', error);
        return;
      }

      const filteredJobs = data.filter(job => {
        const deadlineDate = parseISO(job.deadline);
        return isToday(deadlineDate) || isTomorrow(deadlineDate);
      });

      setJobsWithDeadline(filteredJobs);

      if (filteredJobs.length > 0) {
        setShowDeadlineModal(true);
      }
    };

    // Run once when Layout mounts
    useEffect(() => {
      if (userRole === 'admin' || userRole === 'recruiter') {
        fetchDeadlineJobs();
      }
    }, [userRole]);

    const navigation = [
      { name: 'Dashboard', href: '/dashboard', icon: HomeIcon },
      ...(userRole !== 'guest' ?[{ name: 'Jobs', href: '/jobs', icon: BriefcaseIcon }]:[]),
      ...(userRole === 'admin' || userRole === 'recruiter' ? [{ name: 'Search', href: '/search', icon: UserGroupIcon }] : []),
      ...(userRole === 'admin' || userRole === 'sales' ? [{ name: 'Clients', href: '/clients', icon: UserCircleIcon }] : []),
      ...(userRole === 'admin' ? [{ name: 'Reports', href: '/reports', icon: ChartBarIcon }] : []),
      // ...(userRole === 'admin' ? [{ name: 'Users', href: '/users', icon: UserIcon }] : [])
    ];

    return (
      <div className="relative flex flex-col h-screen font-sans dark:bg-gradient-to-br from-[#0f172a] via-[#1e293b] to-[#0f172a] text-white">
        {loading && <Loader />}

        {/* Deadline Alert Modal */}
        <DeadlineWarningModal
          isOpen={showDeadlineModal}
          jobs={jobsWithDeadline}
          onClose={() => setShowDeadlineModal(false)}
        />

        {/* Module Banner */}
        {showBanner && (
          <div className="absolute top-20 left-1/2 transform -translate-x-1/2 z-50 transition-opacity duration-500">
            <div className="px-6 py-2 rounded-full bg-primary text-black dark:text-white text-sm shadow-lg animate-fade-in-down">
              {activeModule}
            </div>
          </div>
        )}

        {/* Header */}
        <div className={`flex items-center justify-between px-6 py-4 backdrop-blur-xl bg-white/5 border-b border-blue-900 shadow-xl z-10 ${loading ? 'blur-sm pointer-events-none' : ''}`}>
          <div className="flex items-center space-x-4">
            <img src="/mle-logo-2023.png" alt="MLE Systems" className="h-10" />
            <h1 className="text-2xl font-bold tracking-wide text-blue-400">MLE ATS</h1>
          </div>

          <div className="flex items-center space-x-4">
            {navigation.map(({ name, href, icon: Icon }) => {
              const isActive = location.pathname === href;
              return (
                <Link
                  key={name}
                  to={href}
                  onClick={() => triggerModuleBanner(name)}
                  className={`group flex items-center justify-center p-2 rounded-xl transition-all ${
                    isActive
                      ? 'bg-primary text-black dark:text-white shadow-md shadow-current '
                      : 'hover:bg-gray-400/20 text-gray-800 dark:text-gray-300 hover:text-white'
                  }`}
                  title={name}
                >
                  <Icon className="w-6 h-6" />
                </Link>
              );
            })}

            {/* Add Dropdown */}
            <Menu as="div" className="relative">
              <Menu.Button className="flex items-center px-4 py-2 rounded-xl transition-all text-sm font-semibold hover:bg-gray-400/20 text-gray-300 hover:text-white">
                <PlusIcon className="w-5 h-5 mr-2 text-gray-800 dark:text-gray-300" />
                <ChevronDownIcon className="w-4 h-4 ml-1 text-gray-800 dark:text-gray-300" />
              </Menu.Button>
              <Menu.Items className="absolute right-0 mt-2 w-52 origin-top-right  bg-gradient-to-br from-[#0f172a] via-[#1e293b] to-[#0f172a] border rounded-e-6xl border-white/20 shadow-md z-50">
                <div className="py-1 text-sm bg-white dark:bg-gray-800 text-black dark:text-white">
                  {(userRole === 'admin' || userRole === 'sales') && (
                    <Menu.Item>
                      {({ active }) => (
                        <button 
                          onClick={() => setOpenModal('job')}
                          className={`block w-full text-left px-4 py-2 ${active ? 'bg-primary text-black dark:text-white' : 'text-gray-200'}`}
                        >
                          Add Job
                        </button>
                      )}
                    </Menu.Item>
                  )}
                  {(userRole === 'recruiter' || userRole === 'lead') && (
                    <Menu.Item>
                      {({ active }) => (
                        <button
                          onClick={() => setOpenModal('candidate')}
                          className={`block w-full text-left px-4 py-2 ${active ? 'bg-primary text-black dark:text-white' : 'text-gray-200'}`}
                        >
                          Upload Candidate
                        </button>
                      )}
                    </Menu.Item>
                  )}

                  {(userRole === 'admin' || userRole === 'sales') && (
                    <Menu.Item>
                      {({ active }) => (
                        <button
                          onClick={() => setOpenModal('client')}
                          className={`block w-full text-left px-4 py-2 ${active ? 'bg-primary text-black dark:text-white' : 'text-gray-200'}`}
                        >
                          Add Client
                        </button>
                      )}
                    </Menu.Item>
                  )}
                </div>
              </Menu.Items>
            </Menu>
          </div>

          <ProfileDropdown />
        </div>

        {/* Main content */}
        <main className={`flex-1 overflow-y-auto p-6 backdrop-blur-sm bg-white/5 border-t border-white/10 ${loading ? 'blur-sm pointer-events-none' : ''}`}>
          <Outlet />
        </main>

        {/* Modals */}
        {!loading && openModal === 'candidate' && <CandidateModal isOpen onClose={() => setOpenModal(null)} />}
        {!loading && openModal === 'job' && (
  <JobModal
    isOpen
    onClose={() => setOpenModal(null)}
    onSave={() => {
      setOpenModal(null); // ✅ Corrected this
    }}
  />
)}

        {!loading && openModal === 'client' && <ClientModal isOpen onClose={() => setOpenModal(null)} />}
        {!loading && openModal === 'resume' && <ResumeModal isOpen onClose={() => setOpenModal(null)} />}
      </div>
    );
  }
  
