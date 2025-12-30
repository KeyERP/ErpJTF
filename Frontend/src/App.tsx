import React, {useEffect} from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { ThemeProvider } from './contexts/ThemeContext';
import Layout from './components/layout/Layout';
import Dashboard from './pages/dashboard';
import Sales from './pages/sales';
import Customer from './pages/master/customer';
import Inventory from './pages/inventory';
import Reports from './pages/reports';
import Users from './pages/master/users';
import Supplier from './pages/master/supplier';
import Stockitem from './pages/master/stockitem';
import Fleetregistration from './pages/master/fleetregistration';
import Department from './pages/master/departments';
import Employee from './pages/master/employee';
import Taxcreation from './pages/master/taxcreation';
import Plantregistration from './pages/master/plantregistration';
import Equipmentregistration from './pages/master/equipmentregistarion';
import Warehouse from './pages/master/warehouse';
import Locationbay from './pages/master/locationbay';
import Locationrack from './pages/master/locationrack';
import Locationrow from './pages/master/locationrow';
import Locationshelf from './pages/master/locationshelf'; 
import Section from './pages/master/section';




const App: React.FC = () => {
   useEffect(() => {
    fetch("/api/health")
      .then(res => res.json())
      .then(data => console.log("Backend response:", data))
      .catch(err => console.error("API error:", err));
  }, []);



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
            <Route path="/master/fleet-registration" element={<Fleetregistration />} />
            <Route path="/master/departments" element={<Department />} /> 
            <Route path="/master/employee" element={<Employee />} />
            <Route path="/master/tax-creation" element={<Taxcreation />} />
            <Route path="/master/plant-registration" element={<Plantregistration />} />
            <Route path="/master/equipment-registration" element={<Equipmentregistration />} />
            <Route path="/master/warehouse" element={<Warehouse />} />
            <Route path="/master/location-bay" element={<Locationbay />} />
            <Route path="/master/location-rack" element={<Locationrack />} />
            <Route path="/master/location-row" element={<Locationrow />} />
            <Route path="/master/location-shelf" element={<Locationshelf />} />
            <Route path="/master/section" element={<Section />} />


          </Routes>
        </Layout>
      </Router>
    </ThemeProvider>
  );
};

export default App;
