import React from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer } from 'recharts';

const OfferAcceptanceChart = ({ accepted, provided }) => {
  const percentage = provided > 0 ? ((accepted / provided) * 100).toFixed(0) : 0;

  const data = [
    { name: 'Accepted', value: accepted },
    { name: 'Provided', value: provided - accepted },
  ];

  const COLORS = ['#0088FE', '#E0E0E0']; // Blue for accepted, light gray for the rest

  return (
    <div className="relative flex flex-col items-center justify-center w-full h-full">
      <ResponsiveContainer width="100%" height={200}>
        <PieChart>
          <Pie
            data={data}
            cx="50%"
            cy="50%"
            innerRadius={60}
            outerRadius={80}
            fill="#8884d8"
            paddingAngle={0}
            dataKey="value"
            startAngle={90}
            endAngle={-270}
          >
            {data.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
            ))}
          </Pie>
        </PieChart>
      </ResponsiveContainer>
      <div className="absolute text-2xl font-bold">
        {`${percentage}%`}
      </div>
      <div className="flex justify-around w-full mt-4 text-center">
        <div>
          <p className="text-lg font-bold">{accepted}</p>
          <p className="text-sm text-gray-500">Offer Accepted</p>
        </div>
        <div className="border-l border-gray-300"></div>
        <div>
          <p className="text-lg font-bold">{provided}</p>
          <p className="text-sm text-gray-500">Offer Provided</p>
        </div>
      </div>
    </div>
  );
};

export default OfferAcceptanceChart;