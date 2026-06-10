import React from 'react';

const FilterPanel = ({ filters, setFilters, options, onResetFilters }) => {
  const handleFilterChange = (filterName, value) => {
    setFilters(prevFilters => ({
      ...prevFilters,
      [filterName]: value,
    }));
  };

  return (
    <div className="bg-white p-4 rounded-lg shadow-md mb-6">
      <h2 className="text-xl font-semibold mb-4">Filters</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {/* Client Filter */}
        <div>
          <label htmlFor="client" className="block text-sm font-medium text-gray-700">Client</label>
          <select
            id="client"
            className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm rounded-md"
            value={filters.client || ''}
            onChange={(e) => handleFilterChange('client', e.target.value)}
          >
            <option value="">All Clients</option>
            {options.clients.map(client => (
              <option key={client} value={client}>{client}</option>
            ))}
          </select>
        </div>

        {/* Sales POC Filter */}
        <div>
          <label htmlFor="salesPOC" className="block text-sm font-medium text-gray-700">Sales POC</label>
          <select
            id="salesPOC"
            className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm rounded-md"
            value={filters.salesPOC || ''}
            onChange={(e) => handleFilterChange('salesPOC', e.target.value)}
          >
            <option value="">All Sales POCs</option>
            {options.salesPOCs.map(poc => (
              <option key={poc} value={poc}>{poc}</option>
            ))}
          </select>
        </div>

        {/* Type Filter */}
        <div>
          <label htmlFor="type" className="block text-sm font-medium text-gray-700">Type</label>
          <select
            id="type"
            className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm rounded-md"
            value={filters.type || ''}
            onChange={(e) => handleFilterChange('type', e.target.value)}
          >
            <option value="">All Types</option>
            {options.types.map(type => (
              <option key={type} value={type}>{type}</option>
            ))}
          </select>
        </div>

        {/* Practice Filter */}
        <div>
          <label htmlFor="practice" className="block text-sm font-medium text-gray-700">Practice</label>
          <select
            id="practice"
            className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm rounded-md"
            value={filters.practice || ''}
            onChange={(e) => handleFilterChange('practice', e.target.value)}
          >
            <option value="">All Practices</option>
            {options.practices.map(practice => (
              <option key={practice} value={practice}>{practice}</option>
            ))}
          </select>
        </div>

        {/* Work Mode Filter */}
        <div>
          <label htmlFor="workMode" className="block text-sm font-medium text-gray-700">Work Mode</label>
          <select
            id="workMode"
            className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm rounded-md"
            value={filters.workMode || ''}
            onChange={(e) => handleFilterChange('workMode', e.target.value)}
          >
            <option value="">All Work Modes</option>
            {options.workModes.map(mode => (
              <option key={mode} value={mode}>{mode}</option>
            ))}
          </select>
        </div>
      </div>
      <div className="mt-4 flex justify-end">
        <button
          onClick={onResetFilters}
          className="px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
        >
          Reset Filters
        </button>
      </div>
    </div>
  );
};

export default FilterPanel;