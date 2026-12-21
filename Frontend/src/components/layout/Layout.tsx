import React from 'react';
import { Outlet } from 'react-router-dom';
import { useTheme } from '../../contexts/ThemeContext';
import Sidebar from './Sidebar';
import ForceChangePasswordModal from '../subcomponents/auth/ForceChangePasswordModal';

interface LayoutProps {
  children?: React.ReactNode;
}

const Layout: React.FC<LayoutProps> = ({ children }) => {
  const { theme } = useTheme();

  return (
    <div className={`${theme.mainBg} min-h-screen flex`}>
      <aside className={`w-64 ${theme.navbarBg} ${theme.textLight} flex flex-col main-h-screen overflow-auto shadow-lg`}>
        <Sidebar />
      </aside>

      <main className="flex-1 p-6 overflow-auto">
        {children || <Outlet />}
      </main>

      {/* Mandatory First-Login Password Change Modal */}
      <ForceChangePasswordModal />
    </div>

  );
};

export default Layout;
