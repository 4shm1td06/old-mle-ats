// Loader.jsx
import React from "react";
import logo from "../assets/mle-logo-2023.png";

const Loader = () => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-md">
      <div className="relative w-56 h-56 border-4 border-gray-700 rounded-full overflow-hidden">
        {/* Spinning ring */}
        <div className="absolute inset-0 border-4 border-transparent rounded-full animate-border-light"></div>

        {/* Logo */}
        <div className="absolute inset-4 flex items-center justify-center bg-gray-500 rounded-full">
          <img src={logo} alt="Company Logo" className="w-32 h-32 object-contain" />
        </div>
      </div>
    </div>
  );
};

export default Loader;
