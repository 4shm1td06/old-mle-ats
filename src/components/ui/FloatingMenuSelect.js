import React, { useEffect, useState } from 'react';
import Select from 'react-select';
import citiesByState from '../../utils/cities.json'; // adjust path if needed

const FloatingCitySelect = ({ value, onChange }) => {
  const [options, setOptions] = useState([]);

  useEffect(() => {
    const cityOptions = convertCitiesToOptions(citiesByState);
    setOptions(cityOptions);
  }, []);

  const convertCitiesToOptions = (citiesByCountry) => {
  const options = [];

  for (const country in citiesByCountry) {
    const states = citiesByCountry[country];
    for (const state in states) {
      const cities = states[state];
      if (Array.isArray(cities)) {
        cities.forEach((city) => {
          options.push({
            value: `${country}, ${state}, ${city}`,
            label: `${country}, ${state}, ${city}`,
          });
        });
      }
    }
  }

  return options;
};


  const customStyles = {
    control: (provided, state) => ({
      ...provided,
      backgroundColor: '#1f2937', // dark background
      borderColor: state.isFocused ? '#3b82f6' : '#374151', // focus blue or gray border
      color: 'white',
      boxShadow: state.isFocused ? '0 0 0 1px #3b82f6' : 'none',
      '&:hover': {
        borderColor: '#3b82f6',
      },
    }),
    input: (provided) => ({
      ...provided,
      color: 'white',
    }),
    singleValue: (provided) => ({
      ...provided,
      color: 'white',
    }),
    multiValue: (provided) => ({
      ...provided,
      backgroundColor: '#3b82f6', // tag background
      color: 'white',
    }),
    multiValueLabel: (provided) => ({
      ...provided,
      color: 'white',
    }),
    multiValueRemove: (provided) => ({
      ...provided,
      color: 'white',
      ':hover': {
        backgroundColor: '#2563eb', // darker blue on hover
        color: 'white',
      },
    }),
    menu: (provided) => ({
      ...provided,
      backgroundColor: '#1f2937', // dark menu
      zIndex: 9999,
    }),
    option: (provided, state) => ({
      ...provided,
      backgroundColor: state.isSelected
        ? '#3b82f6'
        : state.isFocused
        ? '#374151'
        : '#1f2937',
      color: 'white',
      cursor: 'pointer',
    }),
    placeholder: (provided) => ({
      ...provided,
      color: '#9ca3af', // light gray placeholder
    }),
  };

  return (
    <div className="relative z-50 w-full">
      <label className="block mb-1 text-sm font-medium text-gray-300">
      </label>
      <Select
        isMulti
        options={options}
        value={value}
        onChange={onChange}
        placeholder="Choose cities..."
        styles={customStyles}
      />
    </div>
  );
};

export default FloatingCitySelect;
