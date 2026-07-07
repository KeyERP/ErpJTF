import React, { useState, useEffect, useMemo } from 'react';
import { authenticatedFetch } from '../../utils/api';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { FiHome } from 'react-icons/fi';
import { useTheme } from '@/contexts/ThemeContext';
import DataTable from '@/components/subcomponents/tables/DataTable';


const Employee: React.FC = () => {
  const { theme } = useTheme();
  const navigate = useNavigate();
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [departments, setDepartments] = useState<{ label: string, value: number }[]>([]);
  const [sections, setSections] = useState<{ label: string, value: number }[]>([]);

  // Fetch Employees
  const fetchEmployees = async () => {
    setLoading(true);
    try {
      const res = await authenticatedFetch('/api/master/employees');
      if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
      const data = await res.json();
      const rowsArr = Array.isArray(data) ? data : (data.data || []);
      setRows(rowsArr);
    } catch (err: any) {
      console.error('Failed to fetch employees:', err);
      toast.error(err.message || 'Failed to load employees');
    } finally {
      setLoading(false);
    }
  };

  // Fetch Dropdown Data
  useEffect(() => {
    const fetchMasterData = async () => {
      try {
        const [deptRes, sectRes] = await Promise.all([
          authenticatedFetch('/api/master/departments'),
          authenticatedFetch('/api/master/sections')
        ]);

        if (deptRes.ok) {
          const data = await deptRes.json();
          const items = Array.isArray(data) ? data : data.data || [];
          setDepartments(items.map((d: any) => ({ label: d.department_name, value: d.id })));
        }

        if (sectRes.ok) {
          const data = await sectRes.json();
          const items = Array.isArray(data) ? data : data.data || [];
          setSections(items.map((s: any) => ({ label: s.section_name, value: s.id })));
        }
      } catch (err) {
        console.error('Failed to fetch master data:', err);
      }
    };
    fetchMasterData();
    fetchEmployees();
  }, []);

  const handleRefresh = () => fetchEmployees();

  // Define columns dynamically to include fetched options
  const columns = useMemo(() => [
    { id: 'id', label: 'ID', type: 'number' as const },
    // employee_reg_no is hidden in form but shown in table
    { id: 'employee_reg_no', label: 'Employee Reg No', type: 'string' as const },
    { id: 'employee_epf_no', label: 'Employee EPF No', type: 'string' as const },
    { id: 'employee_fullname', label: 'Employee Full Name', type: 'string' as const, required: true, pattern: /^[a-zA-Z\s&.,'()\-]*$/ },
    { id: 'employee_name_with_initial', label: 'Employee Name With Initial', type: 'string' as const, required: true, pattern: /^[a-zA-Z\s&.,'()\-.]*$/ },
    { id: 'residential_address_line1', label: 'Residential Address Line 1', type: 'string' as const, required: true },
    { id: 'residential_address_line2', label: 'Residential Address Line 2', type: 'string' as const },
    { id: 'postal_address_line1', label: 'Postal Address Line 1', type: 'string' as const },
    { id: 'postal_address_line2', label: 'Postal Address Line 2', type: 'string' as const },
    { id: 'date_of_birth', label: 'Date of Birth', type: 'date' as const, required: true },
    { id: 'gender', label: 'Gender', type: 'enum' as const, enumValues: ['Male', 'Female', 'Other'], required: true },
    { id: 'civil_status', label: 'Civil Status', type: 'enum' as const, enumValues: ['Single', 'Married', 'Divorced', 'Widowed'], required: true },
    { id: 'employee_nic_no', label: 'Employee NIC No', type: 'string' as const, required: true, pattern: /^\d+$/ },
    {
      id: 'employee_mobile_number',
      label: 'Employee Mobile No',
      type: 'string' as const, // Changed to string to support regex clearly, though number input works too
      required: true,
      pattern: /^\d{10}$/,
      minLength: 10,
      maxLength: 10
    },
    { id: 'employee_residential_phone_number', label: 'Employee Home No', type: 'string' as const, pattern: /^\d+$/ },
    { id: 'employee_email', label: 'Employee Email', type: 'email' as const },
    { id: 'employee_type_id', label: 'Employee Type', type: 'number' as const, required: true },
    {
      id: 'section_id',
      label: 'Section',
      type: 'number' as const,
      required: true,
      options: sections
    },
    {
      id: 'department_id',
      label: 'Department',
      type: 'number' as const,
      required: true,
      options: departments
    },
    { id: 'join_date', label: 'Join Date', type: 'date' as const, required: true },
    { id: 'last_date', label: 'Last Date', type: 'date' as const },
    {
      id: 'designation',
      label: 'Designation',
      type: 'string' as const,
      required: true,
      pattern: /^[a-zA-Z\s]+$/
    },
    { id: 'remark', label: 'Remark', type: 'string' as const },
    {
      id: 'role_id',
      label: 'Role',
      type: 'number' as const,
      required: true,
      options: [
        { label: 'Admin', value: 1 },
        { label: 'Manager', value: 2 },
        { label: 'User', value: 3 }
      ]
    },
    { id: 'responsibility', label: 'Responsibility', type: 'string' as const },
    { id: 'fleet_number', label: 'Fleet Number', type: 'number' as const },
    { id: 'employee_status', label: 'Employee Status', type: 'number' as const },
  ], [departments, sections]);


  const handleFormSubmit = async (formData: any) => {
    const isEdit = !!formData.id;
    const url = isEdit ? `/api/master/employees/${formData.id}` : '/api/master/employees';
    const method = isEdit ? 'PUT' : 'POST';

    try {
      const payloadData: any = {
        employee_reg_no: formData.employee_reg_no,
        employee_epf_no: formData.employee_epf_no,
        employee_fullname: formData.employee_fullname,
        employee_name_with_initial: formData.employee_name_with_initial,
        residential_address_line1: formData.residential_address_line1,
        residential_address_line2: formData.residential_address_line2,
        postal_address_line1: formData.postal_address_line1,
        postal_address_line2: formData.postal_address_line2,
        date_of_birth: formData.date_of_birth,
        gender: formData.gender,
        civil_status: formData.civil_status,
        employee_nic_no: formData.employee_nic_no,
        employee_mobile_number: formData.employee_mobile_number,
        employee_residential_phone_number: formData.employee_residential_phone_number,
        employee_email: formData.employee_email,
        employee_type_id: formData.employee_type_id,
        section_id: formData.section_id,
        department_id: formData.department_id,
        join_date: formData.join_date,
        last_date: formData.last_date,
        designation: formData.designation,
        remark: formData.remark,
        role_id: formData.role_id,
        responsibility: formData.responsibility,
        fleet_number: formData.fleet_number,
        employee_status: formData.employee_status,
      };

      // Remove undefined fields
      Object.keys(payloadData).forEach(key => payloadData[key] === undefined && delete payloadData[key]);

      const res = await authenticatedFetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payloadData),
      });

      const contentType = res.headers.get('content-type') || '';
      const payload = contentType.includes('application/json')
        ? await res.json()
        : await res.text();

      if (!res.ok) {
        throw new Error(typeof payload === 'string' ? payload : payload?.message || `HTTP ${res.status}`);
      }

      let saved = null;
      if (payload && typeof payload === 'object') saved = payload.data ?? payload;
      if (!saved && res.status >= 200 && res.status < 300) saved = { ...formData }; // Fallback

      if (isEdit) {
        setRows(prev => prev.map(r => r.id === saved.id ? saved : r));
        toast.success('Employee updated successfully!');
      } else {
        setRows((prev) => [...prev, saved]);
        toast.success('Employee created successfully!');
      }
    } catch (err: any) {
      console.error('Failed to save employee:', err);
      toast.error(err?.message || 'Employee save failed.');
    }
  };

  const handleDelete = async (row: any) => {
    navigate('/login', {
      state: {
        intent: 'DELETE',
        url: `/api/master/employees/${row.id}`,
        from: '/master/employee'
      }
    });
  };

  return (
    <div className={`${theme.textPrimary} space-y-6 p-6`}>
      <div className="flex justify-between items-center">
        <h2 className={`text-xl font-bold ${theme.headingText}`}>Employee Management</h2>
        <Link to="/dashboard" className={`${theme.textSecondary} hover:${theme.textPrimary} transition-colors p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700`} title="Back to Dashboard"><FiHome className="w-5 h-5" /></Link>
      </div>

      <DataTable
        title="Employee List"
        columns={columns}
        rows={rows}
        loading={loading}
        onRefresh={handleRefresh}
        onAdd={() => { }}
        onEdit={() => { }}
        onDelete={(r) => handleDelete(r)}
        onSave={handleFormSubmit}
        formColumnsFilter={(col) => !['id', 'employee_reg_no', 'created_at', 'updated_at', 'deleted_at', 'created_by', 'updated_by', 'deleted_by'].includes(col.id)}
      />
    </div>
  );
};

export default Employee;

