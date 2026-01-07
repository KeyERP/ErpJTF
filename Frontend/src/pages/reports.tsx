import React from 'react';
import { useTheme } from '@/contexts/ThemeContext';
import { Link } from 'react-router-dom';
import { FiHome, FiBarChart2 } from 'react-icons/fi';

const Reports: React.FC = () => {
  const { theme } = useTheme();

  return (
    <div className={`min-h-screen p-6 ${theme.mainBg}`}>
      <div className="flex justify-between items-center mb-8">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 bg-blue-600 rounded-2xl flex items-center justify-center shadow-lg shadow-blue-500/20">
            <FiBarChart2 className="text-white text-2xl" />
          </div>
          <h2 className={`text-2xl font-bold ${theme.headingText}`}>Operational Reports</h2>
        </div>
        <Link
          to="/dashboard"
          className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
          title="Back to Dashboard"
        >
          <FiHome className={`w-6 h-6 ${theme.textSecondary}`} />
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {[
          { title: 'Sales Summary', description: 'Monthly and yearly sales performance reports.', icon: FiBarChart2 },
          { title: 'Inventory Valuation', description: 'Current stock levels and asset valuation.', icon: FiBarChart2 },
          { title: 'Customer Activity', description: 'Detailed breakdown of customer transactions.', icon: FiBarChart2 },
        ].map((report, i) => (
          <div key={i} className={`${theme.cardBg} p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800 hover:shadow-md transition-shadow cursor-not-allowed opacity-70`}>
            <div className={`w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center mb-4`}>
              <report.icon className="text-blue-500" />
            </div>
            <h3 className={`font-bold mb-2 ${theme.textPrimary}`}>{report.title}</h3>
            <p className={`text-sm ${theme.textSecondary}`}>{report.description}</p>
            <div className="mt-4 text-[10px] font-bold uppercase tracking-widest text-blue-500">Coming Soon</div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default Reports;