import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { ThemeProvider } from './contexts/ThemeContext';
import Layout from './components/layout/Layout';
import Dashboard from './pages/dashboard';
import Sales from './pages/sales';
import Customer from './pages/customer';
import Inventory from './pages/inventory';
import Reports from './pages/reports';
import Users from './pages/master/users';
import Supplier from './pages/master/supplier';
import Stockitem from './pages/master/stockitem';



const App: React.FC = () => {
  return (
    <ThemeProvider>
      <Router>
        <Layout>
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/sales" element={<Sales />} />
            <Route path="/inventory" element={<Inventory />} />
            <Route path="/reports" element={<Reports />} />
            <Route path="/master/stock-item" element={<Stockitem />} />
            <Route path="/master/users" element={<Users />} />
            <Route path="/master/supplier" element={<Supplier />} />
            <Route path="/master/customer" element={<Customer />} />


          </Routes>
        </Layout>
      </Router>
    </ThemeProvider>
  );
};

export default App;
