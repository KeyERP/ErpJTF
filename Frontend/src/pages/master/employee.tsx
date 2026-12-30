import React, { useState, useEffect, useMemo } from 'react';
import { authenticatedFetch, buildApiUrl } from '../../utils/api';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { FiHome } from 'react-icons/fi';
import { useTheme } from '@/contexts/ThemeContext';
import DataTable from '@/components/subcomponents/tables/DataTable';


const EMPLOYEE_STATUS_OPTIONS = [
  { label: 'Active', value: 1 },
  { label: 'Inactive', value: 2 },
  { label: 'On Leave', value: 3 },
  { label: 'Terminated', value: 4 },
  { label: 'Probation', value: 5 }
];

const EMPLOYEE_STATUS_MAP: Record<string | number, { label: string; cls: string }> = {
  1: { label: 'Active', cls: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30' },
  2: { label: 'Inactive', cls: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/30' },
  3: { label: 'On Leave', cls: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30' },
  4: { label: 'Terminated', cls: 'bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/30' },
  5: { label: 'Probation', cls: 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/30' },
  'active': { label: 'Active', cls: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30' },
  'inactive': { label: 'Inactive', cls: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/30' },
  'on leave': { label: 'On Leave', cls: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30' },
  'terminated': { label: 'Terminated', cls: 'bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/30' },
  'probation': { label: 'Probation', cls: 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/30' },
};

const EMPLOYEE_TYPE_OPTIONS = [
  { label: 'Permanent', value: 1 },
  { label: 'Contract', value: 2 },
  { label: 'Temporary', value: 3 },
  { label: 'Casual', value: 4 },
  { label: 'Intern', value: 5 },
  { label: 'Probation', value: 6 },
];

const EMPLOYEE_TYPE_MAP: Record<string | number, { label: string; cls: string }> = {
  1: { label: 'Permanent', cls: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30' },
  2: { label: 'Contract', cls: 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/30' },
  3: { label: 'Temporary', cls: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30' },
  4: { label: 'Casual', cls: 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/30' },
  5: { label: 'Intern', cls: 'bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 border-cyan-500/30' },
  6: { label: 'Probation', cls: 'bg-orange-500/10 text-orange-600 dark:text-orange-400 border-orange-500/30' },
  'permanent': { label: 'Permanent', cls: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30' },
  'contract': { label: 'Contract', cls: 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/30' },
  'temporary': { label: 'Temporary', cls: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30' },
  'casual': { label: 'Casual', cls: 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/30' },
  'intern': { label: 'Intern', cls: 'bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 border-cyan-500/30' },
  'probation': { label: 'Probation', cls: 'bg-orange-500/10 text-orange-600 dark:text-orange-400 border-orange-500/30' },
};

const ROLE_OPTIONS = [
  { label: 'Admin', value: 1 },
  { label: 'Manager', value: 2 },
  { label: 'User', value: 3 },
  { label: 'Staff', value: 4 },
  { label: 'Supervisor', value: 5 }
];

const ROLE_MAP: Record<string | number, { label: string; cls: string }> = {
  1: { label: 'Admin', cls: 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/30' },
  2: { label: 'Manager', cls: 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/30' },
  3: { label: 'User', cls: 'bg-slate-500/10 text-slate-600 dark:text-slate-400 border-slate-500/30' },
  4: { label: 'Staff', cls: 'bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 border-cyan-500/30' },
  5: { label: 'Supervisor', cls: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30' },
  'admin': { label: 'Admin', cls: 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/30' },
  'manager': { label: 'Manager', cls: 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/30' },
  'user': { label: 'User', cls: 'bg-slate-500/10 text-slate-600 dark:text-slate-400 border-slate-500/30' },
  'staff': { label: 'Staff', cls: 'bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 border-cyan-500/30' },
  'supervisor': { label: 'Supervisor', cls: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30' },
};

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

  const calculateNetPayment = (data: Record<string, any>) => {
    const parseNumber = (key: string) => Number(data[key] ?? 0);
    const basic = parseNumber('basic_salary');
    const transport = parseNumber('allowance_transport');
    const food = parseNumber('allowance_food');
    const budget = parseNumber('allowance_budget');
    const incentive = parseNumber('incentive');
    const commission = parseNumber('commission');
    const fuel = parseNumber('fuel_allowance');
    const traveling = parseNumber('traveling_allowance');
    const stationary = parseNumber('stationary_allowance');
    const other1 = parseNumber('other_allowance_1');
    const other2 = parseNumber('other_allowance_2');
    const other3 = parseNumber('other_allowance_3');
    const tax = parseNumber('tax_deduction');
    const epf = parseNumber('epf_deduction');
    return basic + transport + food + budget + incentive + commission + fuel + traveling + stationary + other1 + other2 + other3 - tax - epf;
  };

  const salaryOnChangeHook = (_newValue: any, currentFormData: Record<string, any>) => {
    const updated = { ...currentFormData };
    if (currentFormData.basic_salary !== undefined) {
      updated.epf_deduction = Number(currentFormData.basic_salary || 0) * 0.08;
    }
    updated.net_payment = calculateNetPayment(updated);
    return updated;
  };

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
    { id: 'casual_leaves', label: 'Casual Leaves', type: 'number' as const, min: 0, hideInTable: true },
    { id: 'medical_leaves', label: 'Medical Leaves', type: 'number' as const, min: 0, hideInTable: true },
    { id: 'other_leave_1', label: 'Other Leave 1', type: 'number' as const, min: 0, hideInTable: true },
    { id: 'other_leave_2', label: 'Other Leave 2', type: 'number' as const, min: 0, hideInTable: true },
    { id: 'basic_salary', label: 'Basic Salary', type: 'number' as const, min: 0, onChangeHook: salaryOnChangeHook, hideInTable: true },
    { id: 'allowance_transport', label: 'Transport Allowance', type: 'number' as const, min: 0, onChangeHook: salaryOnChangeHook, hideInTable: true },
    { id: 'allowance_food', label: 'Food Allowance', type: 'number' as const, min: 0, onChangeHook: salaryOnChangeHook, hideInTable: true },
    { id: 'allowance_budget', label: 'Budget Allowance', type: 'number' as const, min: 0, onChangeHook: salaryOnChangeHook, hideInTable: true },
    { id: 'incentive', label: 'Incentive', type: 'number' as const, min: 0, onChangeHook: salaryOnChangeHook, hideInTable: true },
    { id: 'commission', label: 'Commission', type: 'number' as const, min: 0, onChangeHook: salaryOnChangeHook, hideInTable: true },
    { id: 'fuel_allowance', label: 'Fuel Allowance', type: 'number' as const, min: 0, onChangeHook: salaryOnChangeHook, hideInTable: true },
    { id: 'traveling_allowance', label: 'Traveling Allowance', type: 'number' as const, min: 0, onChangeHook: salaryOnChangeHook, hideInTable: true },
    { id: 'stationary_allowance', label: 'Stationary Allowance', type: 'number' as const, min: 0, onChangeHook: salaryOnChangeHook, hideInTable: true },
    { id: 'other_allowance_1', label: 'Other Allowance 1', type: 'number' as const, min: 0, onChangeHook: salaryOnChangeHook, hideInTable: true },
    { id: 'other_allowance_2', label: 'Other Allowance 2', type: 'number' as const, min: 0, onChangeHook: salaryOnChangeHook, hideInTable: true },
    { id: 'other_allowance_3', label: 'Other Allowance 3', type: 'number' as const, min: 0, onChangeHook: salaryOnChangeHook, hideInTable: true },
    { id: 'epf_deduction', label: 'EPF Deduction (8%)', type: 'number' as const, min: 0, required: true, hideInTable: true },
    { id: 'tax_deduction', label: 'Tax Deduction', type: 'number' as const, min: 0, onChangeHook: salaryOnChangeHook, hideInTable: true },
    { id: 'net_payment', label: 'Net Payment', type: 'number' as const, min: 0, required: true, hideInTable: true },
    {
      id: 'date_of_birth',
      label: 'Date of Birth',
      type: 'date' as const,
      required: true,
      disableFutureDates: true
    },
    { id: 'gender', label: 'Gender', type: 'enum' as const, enumValues: ['Male', 'Female', 'Other'], required: true },
    { id: 'civil_status', label: 'Civil Status', type: 'enum' as const, enumValues: ['Single', 'Married', 'Divorced', 'Widowed'], required: true },
    {
      id: 'employee_nic_no',
      label: 'Employee NIC No',
      type: 'string' as const,
      required: true,
      pattern: /^([0-9]{9}[vVxX]|[0-9]{12})$/,
      patternError: "NIC must be 9 digits followed by 'V' or 'X' (e.g. 901234567V) or 12 digits (e.g. 200126600109)"
    },
    {
      id: 'employee_mobile_number',
      label: 'Employee Mobile No (10 digits)',
      type: 'string' as const,
      required: true,
      pattern: /^\d{10}$/,
      minLength: 10,
      maxLength: 10
    },
    {
      id: 'employee_residential_phone_number',
      label: 'Employee Home No (10 digits)',
      type: 'string' as const,
      pattern: /^\d{10}$/,
      minLength: 10,
      maxLength: 10
    },
    { id: 'employee_email', label: 'Employee Email', type: 'email' as const },
    { id: 'blood_group', label: 'Blood Group', type: 'enum' as const, enumValues: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'] },
    { id: 'food_allergies', label: 'Food Allergies', type: 'string' as const, hideInTable: true },
    { id: 'special_medical_care', label: 'Special Medical Care', type: 'string' as const, hideInTable: true },
    { id: 'emergency_contact_name', label: 'Emergency Contact Name', type: 'string' as const, hideInTable: true },
    { id: 'emergency_contact_phone', label: 'Emergency Contact Phone (10 digits)', type: 'string' as const, pattern: /^\d{10}$/, minLength: 10, maxLength: 10, hideInTable: true },
    { id: 'emergency_contact_relation', label: 'Emergency Contact Relation', type: 'string' as const, hideInTable: true },
    { id: 'bank_name', label: 'Bank Name', type: 'string' as const, hideInTable: true },
    { id: 'bank_branch', label: 'Bank Branch', type: 'string' as const, hideInTable: true },
    { id: 'bank_account_type', label: 'Bank Account Type', type: 'enum' as const, enumValues: ['Savings', 'Current', 'Other'], hideInTable: true },
    { id: 'bank_account_number', label: 'Bank Account Number', type: 'string' as const, pattern: /^\d+$/, hideInTable: true },
    { 
      id: 'employee_photo', 
      label: 'Photo', 
      type: 'string' as const, 
      hideInTable: false,
      render: (val: any) => val ? <img src={val} alt="Photo" className="w-10 h-10 rounded-full object-cover border border-gray-300 dark:border-gray-600 bg-gray-100 dark:bg-gray-800 shadow-sm" /> : <span className="text-gray-400 italic text-xs">No Photo</span>
    },
    { id: 'academic_qualification_1', label: 'Academic Qualification 1', type: 'string' as const, hideInTable: true },
    { id: 'academic_qualification_2', label: 'Academic Qualification 2', type: 'string' as const, hideInTable: true },
    { id: 'academic_qualification_3', label: 'Academic Qualification 3', type: 'string' as const, hideInTable: true },
    { id: 'academic_qualification_4', label: 'Academic Qualification 4', type: 'string' as const, hideInTable: true },
    { id: 'academic_qualification_5', label: 'Academic Qualification 5', type: 'string' as const, hideInTable: true },
    { id: 'professional_qualification', label: 'Professional Qualification', type: 'string' as const, hideInTable: true },
    { id: 'contract_type', label: 'Contract Type', type: 'enum' as const, enumValues: ['Permanent', 'Contract', 'Temporary', 'Casual'], hideInTable: true },
    { id: 'previous_experience', label: 'Previous Experience', type: 'string' as const, hideInTable: true },
    {
      id: 'employee_type_id',
      label: 'Employee Type',
      type: 'number' as const,
      required: true,
      options: EMPLOYEE_TYPE_OPTIONS,
      render: (val: any) => {
        const key = typeof val === 'string' ? val.toLowerCase() : val;
        const typeItem = EMPLOYEE_TYPE_MAP[key] || { label: String(val ?? '—'), cls: 'bg-gray-500/10 text-gray-600 dark:text-gray-400 border-gray-500/30' };
        return (
          <span className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-full border ${typeItem.cls}`}>
            <span>{typeItem.label}</span>
          </span>
        );
      }
    },
    {
      id: 'section_id',
      label: 'Section',
      type: 'string' as const,
      required: true,
      options: sections,
      creatable: true,  // user can type a new section name or pick an existing one
      render: (val: any) => {
        const found = sections.find(s => String(s.value) === String(val));
        return <span>{found ? found.label : (val ? String(val) : '—')}</span>;
      }
    },
    {
      id: 'department_id',
      label: 'Department',
      type: 'string' as const,
      required: true,
      options: departments,
      render: (val: any) => {
        const found = departments.find(d => String(d.value) === String(val));
        return <span>{found ? found.label : (val ? String(val) : '—')}</span>;
      }
    },
    { id: 'join_date', label: 'Join Date', type: 'date' as const, required: true },
    { id: 'last_date', label: 'Last Date', type: 'date' as const },
    {
      id: 'designation',
      label: 'Designation',
      type: 'string' as const,
      required: true,
      pattern: /^[a-zA-Z\s]+$/,
      minLength: 2,
      maxLength: 150
    },
    { id: 'remark', label: 'Remark', type: 'string' as const },
    {
      id: 'role_id',
      label: 'Role',
      type: 'number' as const,
      required: true,
      options: ROLE_OPTIONS,
      render: (val: any) => {
        const key = typeof val === 'string' ? val.toLowerCase() : val;
        const role = ROLE_MAP[key] || { label: String(val ?? 'User'), cls: 'bg-gray-500/10 text-gray-600 dark:text-gray-400 border-gray-500/30' };
        return (
          <span className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-full border ${role.cls}`}>
            <span>{role.label}</span>
          </span>
        );
      }
    },
    { id: 'responsibility', label: 'Responsibility', type: 'string' as const },
    {
      id: 'fleet_number',
      label: 'Fleet Number',
      type: 'string' as const,
      pattern: /^[a-zA-Z0-9\-]*$/,
      patternError: "Fleet Number must be alphanumeric and can include '-' (e.g. FL-001 or 101-A)"
    },
    {
      id: 'is_active',
      label: 'Status',
      type: 'boolean' as const,
      render: (val: any) => {
        const active = val === true || val === 1 || val === '1' || val === undefined || val === null;
        return (
          <span className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-full border ${
            active
              ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30'
              : 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/30'
          }`}>
            <span>{active ? 'Active' : 'Inactive'}</span>
          </span>
        );
      }
    },
    {
      id: 'employee_status',
      label: 'Employee Status',
      type: 'number' as const,
      options: EMPLOYEE_STATUS_OPTIONS,
      render: (val: any) => {
        const key = typeof val === 'string' ? val.toLowerCase() : val;
        const status = EMPLOYEE_STATUS_MAP[key] || { label: String(val ?? 'Active'), cls: 'bg-gray-500/10 text-gray-600 dark:text-gray-400 border-gray-500/30' };
        return (
          <span className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-full border ${status.cls}`}>
            <span>{status.label}</span>
          </span>
        );
      }
    },
  ], [departments, sections]);


  const handleFormSubmit = async (formData: any) => {
    const isEdit = !!formData.id;
    const url = isEdit ? `/api/master/employees/${formData.id}` : '/api/master/employees';
    const method = isEdit ? 'PUT' : 'POST';

    try {
      const payloadData: any = {
        is_active: formData.is_active !== undefined && formData.is_active !== null ? formData.is_active : 1,
        employee_reg_no: formData.employee_reg_no,
        employee_epf_no: formData.employee_epf_no,
        employee_fullname: formData.employee_fullname,
        employee_name_with_initial: formData.employee_name_with_initial,
        residential_address_line1: formData.residential_address_line1,
        residential_address_line2: formData.residential_address_line2,
        postal_address_line1: formData.postal_address_line1,
        postal_address_line2: formData.postal_address_line2,
        casual_leaves: formData.casual_leaves,
        medical_leaves: formData.medical_leaves,
        other_leave_1: formData.other_leave_1,
        other_leave_2: formData.other_leave_2,
        basic_salary: formData.basic_salary,
        allowance_transport: formData.allowance_transport,
        allowance_food: formData.allowance_food,
        allowance_budget: formData.allowance_budget,
        incentive: formData.incentive,
        commission: formData.commission,
        fuel_allowance: formData.fuel_allowance,
        traveling_allowance: formData.traveling_allowance,
        stationary_allowance: formData.stationary_allowance,
        other_allowance_1: formData.other_allowance_1,
        other_allowance_2: formData.other_allowance_2,
        other_allowance_3: formData.other_allowance_3,
        epf_deduction: formData.epf_deduction,
        tax_deduction: formData.tax_deduction,
        net_payment: formData.net_payment,
        date_of_birth: formData.date_of_birth ? String(formData.date_of_birth).slice(0, 10) : undefined,
        gender: formData.gender,
        civil_status: formData.civil_status,
        employee_nic_no: formData.employee_nic_no,
        employee_mobile_number: formData.employee_mobile_number,
        blood_group: formData.blood_group,
        food_allergies: formData.food_allergies,
        special_medical_care: formData.special_medical_care,
        emergency_contact_name: formData.emergency_contact_name,
        emergency_contact_phone: formData.emergency_contact_phone,
        emergency_contact_relation: formData.emergency_contact_relation,
        bank_name: formData.bank_name,
        bank_branch: formData.bank_branch,
        bank_account_type: formData.bank_account_type,
        bank_account_number: formData.bank_account_number,
        employee_photo: formData.employee_photo,
        academic_qualification_1: formData.academic_qualification_1,
        academic_qualification_2: formData.academic_qualification_2,
        academic_qualification_3: formData.academic_qualification_3,
        academic_qualification_4: formData.academic_qualification_4,
        academic_qualification_5: formData.academic_qualification_5,
        professional_qualification: formData.professional_qualification,
        contract_type: formData.contract_type,
        previous_experience: formData.previous_experience,

        employee_residential_phone_number: formData.employee_residential_phone_number,
        employee_email: formData.employee_email,
        employee_type_id: formData.employee_type_id !== undefined && formData.employee_type_id !== '' && !isNaN(Number(formData.employee_type_id)) ? Number(formData.employee_type_id) : (formData.employee_type_id || undefined),
        section_id: formData.section_id,
        department_id: formData.department_id,
        join_date: formData.join_date ? String(formData.join_date).slice(0, 10) : undefined,
        last_date: formData.last_date ? String(formData.last_date).slice(0, 10) : undefined,
        designation: formData.designation,
        remark: formData.remark,
        role_id: formData.role_id !== undefined && formData.role_id !== '' ? Number(formData.role_id) : undefined,
        responsibility: formData.responsibility,
        fleet_number: formData.fleet_number ? String(formData.fleet_number).trim() : undefined,
        employee_status: formData.employee_status !== undefined && formData.employee_status !== '' ? Number(formData.employee_status) : 1,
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

  // Photo upload state & handler
  const [photoEmployeeId, setPhotoEmployeeId] = useState<number | ''>('');
  const [photoFile, setPhotoFile] = useState<File | null>(null);

  const handlePhotoUpload = async () => {
    if (!photoEmployeeId) return toast.error('Select an employee ID to upload photo');
    if (!photoFile) return toast.error('Select a photo file');

    try {
      const token = localStorage.getItem('token');
      const form = new FormData();
      form.append('photo', photoFile);

      const res = await fetch(buildApiUrl(`/api/master/employees/${photoEmployeeId}/photo`), {
        method: 'POST',
        body: form,
        headers: token ? { 'Authorization': `Bearer ${token}` } : undefined
      });

      const contentType = res.headers.get('content-type') || '';
      const payload = contentType.includes('application/json') ? await res.json() : await res.text();

      if (!res.ok) {
        throw new Error(typeof payload === 'string' ? payload : payload?.message || `HTTP ${res.status}`);
      }

      toast.success('Photo uploaded');
      setPhotoFile(null);
      setPhotoEmployeeId('');
      fetchEmployees();
    } catch (err: any) {
      console.error('Photo upload failed:', err);
      toast.error(err?.message || 'Photo upload failed');
    }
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

      {/* Photo upload panel */}
      <div className={`mt-6 p-4 rounded-lg border ${theme.borderColor} ${theme.cardBg} shadow-sm`}>
        <h3 className="font-semibold mb-3 text-slate-900 dark:text-slate-100">Upload Employee Photo</h3>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <select
            value={photoEmployeeId as any}
            onChange={(e) => setPhotoEmployeeId(e.target.value ? Number(e.target.value) : '')}
            className={`border ${theme.borderColor} ${theme.cardBg} ${theme.textPrimary} rounded px-3 py-2 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all`}
          >
            <option value="">Select Employee</option>
            {rows.map(r => (
              <option key={r.id} value={r.id}>{r.id} - {r.employee_fullname || r.employee_name_with_initial || r.employee_reg_no}</option>
            ))}
          </select>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <input
              type="file"
              accept="image/*"
              onChange={(e) => setPhotoFile(e.target.files && e.target.files[0] ? e.target.files[0] : null)}
              className={`border ${theme.borderColor} ${theme.cardBg} ${theme.textPrimary} rounded px-3 py-2 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all`}
            />
            {photoFile && (
              <span className={`text-sm ${theme.textSecondary}`}>{photoFile.name}</span>
            )}
          </div>

          <button
            onClick={handlePhotoUpload}
            className="px-4 py-2 bg-blue-600 text-white rounded shadow-sm hover:bg-blue-700 transition"
          >
            Upload
          </button>
        </div>
      </div>
    </div>
  );
};

export default Employee;



