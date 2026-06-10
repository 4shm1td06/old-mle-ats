import React, { useEffect, useState } from 'react';
import {
  SunIcon,
  MoonIcon,
  ComputerDesktopIcon,
  CheckCircleIcon,
  TableCellsIcon,
  RectangleStackIcon,
} from '@heroicons/react/24/outline';

const colorOptions = [
  { name: 'blue', hex: '#3B82F6' },
  { name: 'green', hex: '#10B981' },
  { name: 'indigo', hex: '#6366F1' },
  { name: 'pink', hex: '#EC4899' },
  { name: 'violet', hex: '#8B5CF6' },
  { name: 'orange', hex: '#F97316' },
];

const Settings = () => {
  const [theme, setTheme] = useState('system');
  const [primaryColor, setPrimaryColor] = useState('blue');
  const [jobsView, setJobsView] = useState('table'); // 👈 new state

  useEffect(() => {
    const savedTheme = localStorage.getItem('theme') || 'system';
    const savedColor = localStorage.getItem('color') || 'blue';
    const savedJobsView = localStorage.getItem('jobsView') || 'table';
    setTheme(savedTheme);
    setPrimaryColor(savedColor);
    setJobsView(savedJobsView);

    applyTheme(savedTheme);
    applyColor(savedColor);
  }, []);

  const handleThemeChange = (selectedTheme) => {
    setTheme(selectedTheme);
    localStorage.setItem('theme', selectedTheme);
    applyTheme(selectedTheme);
  };

  const handleColorChange = (colorName) => {
    setPrimaryColor(colorName);
    localStorage.setItem('color', colorName);
    applyColor(colorName);
  };

  const handleJobsViewChange = (view) => {
    setJobsView(view);
    localStorage.setItem('jobsView', view);
  };

  const applyTheme = (mode) => {
    const root = document.documentElement;
    if (mode === 'dark') {
      root.classList.add('dark');
    } else if (mode === 'light') {
      root.classList.remove('dark');
    } else {
      if (window.matchMedia('(prefers-color-scheme: dark)').matches) {
        root.classList.add('dark');
      } else {
        root.classList.remove('dark');
      }
    }
  };

  const applyColor = (color) => {
    const body = document.body;
    colorOptions.forEach(({ name }) => body.classList.remove(`theme-${name}`));
    body.classList.add(`theme-${color}`);
  };

  return (
    <div className="bg-gray-100 dark:bg-gray-800 size-full">
      <div className="max-w-3xl bg-white dark:bg-gray-900 shadow-md rounded-xl p-6 mx-auto space-y-6">
        <h2 className="text-2xl font-semibold text-gray-800 dark:text-white">App Appearance</h2>

        {/* Theme Selector */}
        <div>
          <h3 className="text-sm font-medium text-gray-600 dark:text-gray-300 mb-2">Theme</h3>
          <div className="flex space-x-4">
            {[
              { id: 'light', icon: SunIcon, label: 'Light' },
              { id: 'dark', icon: MoonIcon, label: 'Dark' },
              { id: 'system', icon: ComputerDesktopIcon, label: 'System' },
            ].map(({ id, icon: Icon, label }) => (
              <button
                key={id}
                onClick={() => handleThemeChange(id)}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg border transition duration-200
                  ${
                    theme === id
                      ? 'border-primary bg-primary text-white'
                      : 'border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-200'
                  }`}
              >
                <Icon className="h-5 w-5" />
                <span>{label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Color Selector */}
        <div>
          <h3 className="text-sm font-medium text-gray-600 dark:text-gray-300 mb-2">Primary Color</h3>
          <div className="flex flex-wrap gap-3">
            {colorOptions.map(({ name, hex }) => (
              <button
                key={name}
                onClick={() => handleColorChange(name)}
                className={`relative w-10 h-10 rounded-full ring-2 transition duration-200 ${
                  primaryColor === name ? 'ring-primary' : 'ring-gray-300 dark:ring-gray-600'
                }`}
                style={{ backgroundColor: hex }}
              >
                {primaryColor === name && (
                  <CheckCircleIcon className="absolute -top-1 -right-1 h-5 w-5 dark:text-white text-black drop-shadow" />
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Jobs View Selector */}
        <div>
          <h3 className="text-sm font-medium text-gray-600 dark:text-gray-300 mb-2">Jobs Module View</h3>
          <div className="flex space-x-4">
            {[
              { id: 'table', icon: TableCellsIcon, label: 'Table View' },
              { id: 'card', icon: RectangleStackIcon, label: 'Card View' },
            ].map(({ id, icon: Icon, label }) => (
              <button
                key={id}
                onClick={() => handleJobsViewChange(id)}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg border transition duration-200
                  ${
                    jobsView === id
                      ? 'border-primary bg-primary text-white'
                      : 'border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-200'
                  }`}
              >
                <Icon className="h-5 w-5" />
                <span>{label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Settings;