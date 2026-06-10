import React, { useEffect, useState } from 'react';

export default function UpdateNoticeBanner({ update }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!update || !update.version) return;

    const dismissedVersion = localStorage.getItem('dismissedUpdateVersion');
    // Show banner only if it's a new version
    if (dismissedVersion !== update.version) {
      setVisible(true);
    }
  }, [update]);

  const handleClose = () => {
    setVisible(false);
    localStorage.setItem('dismissedUpdateVersion', update.version);
  };

  if (!visible || !update?.message) return null;

  return (
    <div className="relative bg-indigo-600 border border-indigo-400 text-white py-3 px-6 rounded-lg shadow-lg mb-6 animate-fade-in">
  <button
    onClick={handleClose}
    className="absolute -top-1 right-1.5 text-red-500 text-xl font-bold hover:text-gray-200"
    title="Dismiss"
  >
    ×
  </button>
  <p className="text-sm font-medium pr-10"> 
    <strong>Update {update.version}:</strong> {update.message}
  </p>
</div>

  );
}
