import React, { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';

// Composant pour les barres animées
export const AnimatedBar = ({ value, max, label, color = 'bg-blue-500', delay = 0 }) => {
  const percentage = (value / max) * 100;
  
  return (
    <motion.div
      className="flex flex-col items-center space-y-2"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.5 }}
    >
      <div className="w-full h-32 bg-gray-200 rounded-lg overflow-hidden relative">
        <motion.div
          className={`w-full ${color} rounded-lg`}
          initial={{ height: 0 }}
          animate={{ height: `${percentage}%` }}
          transition={{ delay: delay + 0.2, duration: 0.8, ease: "easeOut" }}
          style={{ originY: 1 }}
        />
        <motion.div
          className="absolute top-2 left-1/2 transform -translate-x-1/2 text-white font-bold text-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: delay + 0.5 }}
        >
          {value}
        </motion.div>
      </div>
      <span className="text-xs text-gray-600 font-medium">{label}</span>
    </motion.div>
  );
};

// Composant pour les pie charts animés
export const AnimatedPieChart = ({ data, size = 200 }) => {
  const svgRef = useRef(null);
  
  useEffect(() => {
    if (!svgRef.current || !data.length) return;
    
    const total = data.reduce((sum, item) => sum + item.value, 0);
    let currentAngle = 0;
    
    const colors = [
      '#3B82F6', '#EF4444', '#10B981', '#F59E0B', 
      '#8B5CF6', '#EC4899', '#06B6D4', '#84CC16'
    ];
    
    data.forEach((item, index) => {
      const percentage = (item.value / total) * 100;
      const angle = (percentage / 100) * 360;
      
      const path = svgRef.current.querySelector(`#slice-${index}`);
      if (path) {
        const radius = size / 2 - 10;
        const centerX = size / 2;
        const centerY = size / 2;
        
        const startAngle = (currentAngle * Math.PI) / 180;
        const endAngle = ((currentAngle + angle) * Math.PI) / 180;
        
        const x1 = centerX + radius * Math.cos(startAngle);
        const y1 = centerY + radius * Math.sin(startAngle);
        const x2 = centerX + radius * Math.cos(endAngle);
        const y2 = centerY + radius * Math.sin(endAngle);
        
        const largeArcFlag = angle > 180 ? 1 : 0;
        
        const pathData = [
          `M ${centerX} ${centerY}`,
          `L ${x1} ${y1}`,
          `A ${radius} ${radius} 0 ${largeArcFlag} 1 ${x2} ${y2}`,
          'Z'
        ].join(' ');
        
        path.setAttribute('d', pathData);
        path.setAttribute('fill', colors[index % colors.length]);
      }
      
      currentAngle += angle;
    });
  }, [data, size]);
  
  return (
    <motion.div
      className="flex flex-col items-center space-y-4"
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.6 }}
    >
      <svg ref={svgRef} width={size} height={size} className="transform -rotate-90">
        {data.map((_, index) => (
          <motion.path
            key={index}
            id={`slice-${index}`}
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ delay: index * 0.1, duration: 0.8 }}
            stroke="none"
          />
        ))}
      </svg>
      
      <div className="space-y-2">
        {data.map((item, index) => {
          const colors = [
            '#3B82F6', '#EF4444', '#10B981', '#F59E0B', 
            '#8B5CF6', '#EC4899', '#06B6D4', '#84CC16'
          ];
          return (
            <motion.div
              key={index}
              className="flex items-center space-x-2"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.5 + index * 0.1 }}
            >
              <div
                className="w-3 h-3 rounded-full"
                style={{ backgroundColor: colors[index % colors.length] }}
              />
              <span className="text-sm text-gray-600">
                {item.label}: {item.value}
              </span>
            </motion.div>
          );
        })}
      </div>
    </motion.div>
  );
};

// Composant pour les cartes de statistiques animées
export const StatCard = ({ title, value, icon: Icon, color = 'blue', trend, delay = 0 }) => {
  const colorClasses = {
    blue: 'bg-blue-500 text-blue-100',
    green: 'bg-green-500 text-green-100',
    red: 'bg-red-500 text-red-100',
    yellow: 'bg-yellow-500 text-yellow-100',
    purple: 'bg-purple-500 text-purple-100',
    indigo: 'bg-indigo-500 text-indigo-100'
  };
  
  return (
    <motion.div
      className="bg-white rounded-xl shadow-lg p-6 border border-gray-100 hover:shadow-xl transition-shadow duration-300"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.5 }}
      whileHover={{ scale: 1.02 }}
    >
      <div className="flex items-center justify-between">
        <div>
          <p className="text-gray-600 text-sm font-medium">{title}</p>
          <motion.p
            className="text-3xl font-bold text-gray-900 mt-2"
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: delay + 0.2, duration: 0.5 }}
          >
            {value}
          </motion.p>
          {trend && (
            <motion.div
              className={`flex items-center mt-2 text-sm ${
                trend.direction === 'up' ? 'text-green-600' : 'text-red-600'
              }`}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: delay + 0.4 }}
            >
              <span className="mr-1">
                {trend.direction === 'up' ? '↗' : '↘'}
              </span>
              {trend.value}%
            </motion.div>
          )}
        </div>
        <motion.div
          className={`p-3 rounded-lg ${colorClasses[color]}`}
          initial={{ scale: 0, rotate: -180 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ delay: delay + 0.3, duration: 0.6 }}
        >
          <Icon className="w-6 h-6" />
        </motion.div>
      </div>
    </motion.div>
  );
};

// Composant pour les graphiques linéaires animés
export const AnimatedLineChart = ({ data, width = 400, height = 200 }) => {
  const svgRef = useRef(null);
  
  useEffect(() => {
    if (!svgRef.current || !data.length) return;
    
    const svg = svgRef.current;
    const margin = { top: 20, right: 30, bottom: 40, left: 40 };
    const chartWidth = width - margin.left - margin.right;
    const chartHeight = height - margin.top - margin.bottom;
    
    const maxValue = Math.max(...data.map(d => d.value));
    const minValue = Math.min(...data.map(d => d.value));
    const valueRange = maxValue - minValue;
    
    const xScale = chartWidth / (data.length - 1);
    const yScale = chartHeight / valueRange;
    
    const pathData = data.map((point, index) => {
      const x = margin.left + index * xScale;
      const y = margin.top + chartHeight - ((point.value - minValue) * yScale);
      return `${index === 0 ? 'M' : 'L'} ${x} ${y}`;
    }).join(' ');
    
    const path = svg.querySelector('#line-path');
    if (path) {
      path.setAttribute('d', pathData);
    }
    
    // Animer les points
    data.forEach((point, index) => {
      const circle = svg.querySelector(`#point-${index}`);
      if (circle) {
        const x = margin.left + index * xScale;
        const y = margin.top + chartHeight - ((point.value - minValue) * yScale);
        circle.setAttribute('cx', x);
        circle.setAttribute('cy', y);
      }
    });
  }, [data, width, height]);
  
  return (
    <motion.div
      className="bg-white rounded-xl shadow-lg p-6"
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.6 }}
    >
      <svg ref={svgRef} width={width} height={height}>
        <defs>
          <linearGradient id="lineGradient" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#3B82F6" stopOpacity="0.8"/>
            <stop offset="100%" stopColor="#3B82F6" stopOpacity="0.2"/>
          </linearGradient>
        </defs>
        
        <motion.path
          id="line-path"
          fill="none"
          stroke="url(#lineGradient)"
          strokeWidth="3"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 1.5, ease: "easeInOut" }}
        />
        
        {data.map((point, index) => (
          <motion.circle
            key={index}
            id={`point-${index}`}
            r="4"
            fill="#3B82F6"
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: index * 0.1, duration: 0.3 }}
          />
        ))}
      </svg>
    </motion.div>
  );
};
