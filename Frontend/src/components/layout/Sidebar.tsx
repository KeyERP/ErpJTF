import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTheme } from '../../contexts/ThemeContext';

const Sidebar: React.FC = () => {
  const { theme } = useTheme();
  const [isMasterOpen, setIsMasterOpen] = useState(false);

  return (
    <aside
      className={`w-64 h-screen ${theme.navbarBg} ${theme.textLight} flex flex-col fixed shadow-lg`}
    >
      {/* Header (Fixed) */}
      <div className="p-4 border-b border-gray-700 shrink-0">
        <h2 className="text-xl font-bold">ERP System</h2>
      </div>

      {/* Scrollable Navigation */}
      <nav className="flex-1 p-4 overflow-y-auto">
        <ul className="space-y-2">

          <li>
            <Link to="/dashboard" className="block py-2 px-4 rounded hover:bg-gray-800">
              Dashboard
            </Link>
          </li>

          {/* Master Dropdown */}
          <li>
            <button
              onClick={() => setIsMasterOpen(!isMasterOpen)}
              className="w-full text-left py-2 px-4 rounded hover:bg-gray-800 flex justify-between items-center"
            >
              <span>Master</span>
              <span className={`transform transition-transform ${isMasterOpen ? 'rotate-90' : ''}`}>
                ▶
              </span>
            </button>

            {isMasterOpen && (
              <ul className="ml-4 mt-2 space-y-1 text-sm">

                <li><Link to="/master/stock-item" className="block py-1 px-3 rounded hover:bg-gray-700">Stock Item</Link></li>
                <li><Link to="/master/customer" className="block py-1 px-3 rounded hover:bg-gray-700">Customer</Link></li>
                <li><Link to="/master/supplier" className="block py-1 px-3 rounded hover:bg-gray-700">Supplier</Link></li>
                <li><Link to="/master/fleet-registration" className="block py-1 px-3 rounded hover:bg-gray-700">Fleet Registration</Link></li>
                <li><Link to="/master/development" className="block py-1 px-3 rounded hover:bg-gray-700">Development</Link></li>
                <li><Link to="/master/section" className="block py-1 px-3 rounded hover:bg-gray-700">Section</Link></li>
                <li><Link to="/master/employee" className="block py-1 px-3 rounded hover:bg-gray-700">Employee</Link></li>
                <li><Link to="/master/tax-creation" className="block py-1 px-3 rounded hover:bg-gray-700">Tax Creation</Link></li>
                <li><Link to="/master/plant-registration" className="block py-1 px-3 rounded hover:bg-gray-700">Plant Registration</Link></li>
                <li><Link to="/master/equipment-registration" className="block py-1 px-3 rounded hover:bg-gray-700">Equipment Registration</Link></li>
                <li><Link to="/master/warehouse" className="block py-1 px-3 rounded hover:bg-gray-700">Warehouse</Link></li>
                <li><Link to="/master/location-bay" className="block py-1 px-3 rounded hover:bg-gray-700">Location Bay Design</Link></li>
                <li><Link to="/master/location-rack" className="block py-1 px-3 rounded hover:bg-gray-700">Location Rack Design</Link></li>
                <li><Link to="/master/location-row" className="block py-1 px-3 rounded hover:bg-gray-700">Location Row Design</Link></li>
                <li><Link to="/master/location-shelf" className="block py-1 px-3 rounded hover:bg-gray-700">Location Shelf Design</Link></li>
                <li><Link to="/master/users" className="block py-1 px-3 rounded hover:bg-gray-700">Users</Link></li>

              </ul>
            )}
          </li>

          <li>
            <Link to="/sales" className="block py-2 px-4 rounded hover:bg-gray-800">
              Sales
            </Link>
          </li>

          <li>
            <Link to="/inventory" className="block py-2 px-4 rounded hover:bg-gray-800">
              Inventory
            </Link>
          </li>

          <li>
            <Link to="/reports" className="block py-2 px-4 rounded hover:bg-gray-800">
              Reports
            </Link>
          </li>

        </ul>
      </nav>
    </aside>
  );
};

export default Sidebar;
