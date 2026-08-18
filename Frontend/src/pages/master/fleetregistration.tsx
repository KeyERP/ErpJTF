import React, { useState, useEffect } from 'react';
import { authenticatedFetch } from '../../utils/api';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { FiHome } from 'react-icons/fi';
import { useTheme } from '@/contexts/ThemeContext';
import DataTable from '@/components/subcomponents/tables/DataTable';

// Regex patterns
const ALPHANUMERIC_REGEX = /^[a-zA-Z0-9\s\-_\/.,#&'()]+$/;
const CHASSIS_REGEX = /^[a-zA-Z0-9\-\s]+$/;
// Comprehensive vehicle registration number regex matching all Sri Lankan and International plate formats:
// - Modern Province 3-Letter (e.g. NP-CAC-2001, WP CAC 1234)
// - Modern Province 2-Letter (e.g. NP-LL-2021, WP-AB-1234)
// - Non-Province 2/3 Letter (e.g. CAC-1234, AB-1234)
// - Vintage SRI Plates (e.g. 09-SRI-7576, 15-SRI-1234)
// - Numeric / Dash Plates (e.g. NP-172-3038, 64-3038, 172-3038)
// - Government / Commercial / Special Plates (e.g. SLG-1234, CD-1234, WP-B-1234)
const REG_NO_REGEX = /^(?:[A-Z]{1,3}[- ]?[A-Z]{1,3}[- ]?\d{1,4}|\d{1,3}[- ]?SRI[- ]?\d{1,4}|[A-Z0-9]{1,4}[- ]?[A-Z0-9]{1,4}[- ]?[A-Z0-9]{2,5})$/i;

// Define columns for Fleet Registration
const columns = [
  { id: 'id', label: 'ID', type: 'number' as const },
  { id: 'fleet_number', label: 'Fleet Number', type: 'string' as const, required: true },
  { id: 'fleet_name', label: 'Fleet Name', type: 'string' as const, required: true },
  { id: 'fleet_registration_number', label: 'Fleet Registration Number (e.g. NP-CAC-2001, NP-LL-2021, 09-SRI-7576, NP-172-3038)', type: 'string' as const, required: true },
  { id: 'fleet_model_manufacture', label: 'Model Manufacturer', type: 'string' as const },
  { id: 'category_of_fleet', label: 'Fleet Category', type: 'string' as const, required: true },
  { id: 'current_meter_reading', label: 'Current Meter Reading (in meters)', type: 'number' as const, min: 0 },
  {
    id: 'type_of_fuel_consumption',
    label: 'Fuel Type',
    type: 'enum' as const,
    options: [
      { value: 'Petrol', label: 'Petrol' },
      { value: 'Diesel', label: 'Diesel' },
      { value: 'Electric', label: 'Electric' },
      { value: 'Hybrid', label: 'Hybrid' },
    ],
    required: true,
  },
  {
    id: 'loading_capacity',
    label: 'Loading Capacity (in kg/tons)',
    type: 'number' as const,
    min: 0,
  },
  { id: 'fleet_type', label: 'Fleet Type', type: 'string' as const, required: true },
  { id: 'make', label: 'Make', type: 'string' as const },
  { id: 'model', label: 'Model', type: 'string' as const },
  { id: 'fleet_manufacture_year', label: 'Manufacture Year', type: 'number' as const },
  { id: 'colour', label: 'Colour', type: 'string' as const },
  { id: 'engine_capacity', label: 'Engine Capacity', type: 'string' as const },
  { id: 'engine_number', label: 'Engine Number', type: 'string' as const },
  { id: 'chassis_number', label: 'Chassis Number (e.g. CHS-998822-X)', type: 'string' as const },
  { id: 'tax_period_from', label: 'Tax Period Start Date', type: 'date' as const },
  { id: 'tax_period_to', label: 'Tax Period End Date', type: 'date' as const },
  { id: 'paid_amount', label: 'Paid Amount (RS.)', type: 'number' as const, min: 0 },
  { id: 'insured_company', label: 'Insured Company', type: 'string' as const },
  { id: 'insurance_policy', label: 'Insurance Policy', type: 'string' as const },
  { id: 'insurance_start_date', label: 'Insurance Start Date', type: 'date' as const },
  { id: 'insurance_expire_date', label: 'Insurance End Date', type: 'date' as const },
  { id: 'amount', label: 'Insurance Amount (RS.)', type: 'number' as const, min: 0 },
  {
    id: 'is_active',
    label: 'Status',
    type: 'boolean' as const,
    render: (val: any, row: any) => {
      const isActive = val === 1 || val === '1' || val === true || row.fleet_registration_status === 1 || row.fleet_registration_status === '1';
      return (
        <span className={`px-2.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider inline-block ${isActive
            ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20'
            : 'bg-red-500/10 text-red-500 border border-red-500/20'
          }`}>
          {isActive ? 'Active' : 'Inactive'}
        </span>
      );
    }
  },
];

const Fleet_Registration: React.FC = () => {
  const { theme } = useTheme();
  const navigate = useNavigate();
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchFleets = async () => {
    setLoading(true);
    try {
      const res = await authenticatedFetch('/api/master/fleet-registrations');
      if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
      const data = await res.json();
      const rowsArr = Array.isArray(data) ? data : (data.data || []);
      setRows(rowsArr);
    } catch (err: any) {
      console.error('Failed to fetch fleets:', err);
      toast.error(err.message || 'Failed to load fleets');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFleets();
  }, []);

  const handleRefresh = () => fetchFleets();

  // Custom Real-Time Form Validation
  const customValidate = (formData: Record<string, any>) => {
    const errors: Record<string, string> = {};

    // 1. Duplicate Fleet Number Check
    if (formData.fleet_number && String(formData.fleet_number).trim() !== '') {
      const code = String(formData.fleet_number).trim().toLowerCase();
      const duplicateFleet = rows.find(r =>
        r.fleet_number &&
        String(r.fleet_number).trim().toLowerCase() === code &&
        String(r.id) !== String(formData.id || '')
      );
      if (duplicateFleet) {
        errors.fleet_number = `Fleet Number '${formData.fleet_number}' already exists. Duplicate values are not allowed.`;
      } else if (!ALPHANUMERIC_REGEX.test(String(formData.fleet_number).trim())) {
        errors.fleet_number = 'Fleet Number must be alphanumeric.';
      }
    }

    // 2. Duplicate & Format Fleet Registration Number Check
    if (formData.fleet_registration_number && String(formData.fleet_registration_number).trim() !== '') {
      const reg = String(formData.fleet_registration_number).trim().toLowerCase();
      const duplicateReg = rows.find(r =>
        r.fleet_registration_number &&
        String(r.fleet_registration_number).trim().toLowerCase() === reg &&
        String(r.id) !== String(formData.id || '')
      );
      if (duplicateReg) {
        errors.fleet_registration_number = `Fleet Registration Number '${formData.fleet_registration_number}' already exists. Duplicate values are not allowed.`;
      } else if (!REG_NO_REGEX.test(String(formData.fleet_registration_number).trim())) {
        errors.fleet_registration_number = 'Fleet Registration Number must follow a valid vehicle registration format (e.g., NP-CAC-2001, NP-LL-2021, 09-SRI-7576, NP-172-3038).';
      }
    }

    // 3. Current Meter Reading (Positive in Meters)
    if (formData.current_meter_reading !== undefined && formData.current_meter_reading !== null && formData.current_meter_reading !== '') {
      const val = parseFloat(formData.current_meter_reading);
      if (isNaN(val) || val < 0) {
        errors.current_meter_reading = 'Current Meter Reading must be a positive number in meters.';
      }
    }

    // 4. Loading Capacity (Positive Numeric)
    if (formData.loading_capacity !== undefined && formData.loading_capacity !== null && formData.loading_capacity !== '') {
      const strVal = String(formData.loading_capacity);
      const val = parseFloat(formData.loading_capacity);
      if (/[eE]/.test(strVal) || isNaN(val) || val < 0) {
        errors.loading_capacity = 'Loading Capacity must be a non-negative number (0 or greater).';
      }
    }

    // 5. Duplicate & Alphanumeric Engine Number Check
    if (formData.engine_number && String(formData.engine_number).trim() !== '') {
      const eng = String(formData.engine_number).trim().toLowerCase();
      const duplicateEng = rows.find(r =>
        r.engine_number &&
        String(r.engine_number).trim().toLowerCase() === eng &&
        String(r.id) !== String(formData.id || '')
      );
      if (duplicateEng) {
        errors.engine_number = `Engine Number '${formData.engine_number}' already exists. Duplicate values are not allowed.`;
      } else if (!ALPHANUMERIC_REGEX.test(String(formData.engine_number).trim())) {
        errors.engine_number = 'Engine Number must be alphanumeric.';
      }
    }

    // 6. Duplicate & Alphanumeric Chassis Number Check
    if (formData.chassis_number && String(formData.chassis_number).trim() !== '') {
      const chas = String(formData.chassis_number).trim().toLowerCase();
      const duplicateChas = rows.find(r =>
        r.chassis_number &&
        String(r.chassis_number).trim().toLowerCase() === chas &&
        String(r.id) !== String(formData.id || '')
      );
      if (duplicateChas) {
        errors.chassis_number = `Chassis Number '${formData.chassis_number}' already exists. Duplicate values are not allowed.`;
      } else if (!CHASSIS_REGEX.test(String(formData.chassis_number).trim())) {
        errors.chassis_number = 'Chassis Number must be alphanumeric and may contain dashes (-).';
      }
    }

    // 7. Date Range Validations (Start prior to End Date)
    if (formData.tax_period_from && formData.tax_period_to) {
      if (new Date(formData.tax_period_from) > new Date(formData.tax_period_to)) {
        errors.tax_period_from = 'Tax Period Start Date must be prior to or equal to Tax Period End Date.';
      }
    }

    if (formData.insurance_start_date && formData.insurance_expire_date) {
      if (new Date(formData.insurance_start_date) > new Date(formData.insurance_expire_date)) {
        errors.insurance_start_date = 'Insurance Start Date must be prior to or equal to Insurance End Date.';
      }
    }

    // 8. Positive Amounts
    if (formData.paid_amount !== undefined && formData.paid_amount !== null && formData.paid_amount !== '') {
      const strVal = String(formData.paid_amount);
      const val = parseFloat(formData.paid_amount);
      if (/[eE]/.test(strVal) || isNaN(val) || val < 0) {
        errors.paid_amount = 'Paid Amount cannot be negative.';
      }
    }

    if (formData.amount !== undefined && formData.amount !== null && formData.amount !== '') {
      const strVal = String(formData.amount);
      const val = parseFloat(formData.amount);
      if (/[eE]/.test(strVal) || isNaN(val) || val < 0) {
        errors.amount = 'Insurance Amount cannot be negative.';
      }
    }

    return errors;
  };

  const handleFormSubmit = async (formData: any) => {
    const isEdit = !!formData.id;
    const url = isEdit ? `/api/master/fleet-registrations/${formData.id}` : '/api/master/fleet-registrations';
    const method = isEdit ? 'PUT' : 'POST';

    try {
      const payloadData = {
        fleet_number: String(formData.fleet_number).trim(),
        fleet_name: formData.fleet_name ? String(formData.fleet_name).trim() : null,
        fleet_registration_number: String(formData.fleet_registration_number).trim(),
        fleet_model_manufacture: formData.fleet_model_manufacture || null,
        category_of_fleet: formData.category_of_fleet || null,
        current_meter_reading: formData.current_meter_reading !== undefined && formData.current_meter_reading !== null && formData.current_meter_reading !== '' ? parseFloat(formData.current_meter_reading) : null,
        type_of_fuel_consumption: formData.type_of_fuel_consumption || 'Petrol',
        loading_capacity: formData.loading_capacity !== undefined && formData.loading_capacity !== null && formData.loading_capacity !== '' ? parseFloat(formData.loading_capacity) : null,
        fleet_type: formData.fleet_type || null,
        make: formData.make || null,
        model: formData.model || null,
        fleet_manufacture_year: formData.fleet_manufacture_year || null,
        colour: formData.colour || null,
        engine_capacity: formData.engine_capacity || null,
        engine_number: formData.engine_number || null,
        chassis_number: formData.chassis_number || null,
        tax_period_from: formData.tax_period_from || null,
        tax_period_to: formData.tax_period_to || null,
        paid_amount: formData.paid_amount !== undefined && formData.paid_amount !== null && formData.paid_amount !== '' ? parseFloat(formData.paid_amount) : null,
        insured_company: formData.insured_company || null,
        insurance_policy: formData.insurance_policy || null,
        insurance_start_date: formData.insurance_start_date || null,
        insurance_expire_date: formData.insurance_expire_date || null,
        amount: formData.amount !== undefined && formData.amount !== null && formData.amount !== '' ? parseFloat(formData.amount) : null,
        is_active: formData.is_active !== undefined ? (formData.is_active ? 1 : 0) : 1,
        fleet_registration_status: 'Active',
        ...(isEdit && { updated_by: formData.updated_by }),
      };

      const res = await authenticatedFetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payloadData),
      });

      const payload = await res.json();

      if (!res.ok || (payload && payload.ok === false)) {
        throw new Error(payload?.message || `HTTP ${res.status}`);
      }

      toast.success(`Fleet ${isEdit ? 'updated' : 'saved'} successfully!`);
      fetchFleets();
    } catch (err: any) {
      console.error('Failed to save fleet:', err);
      toast.error(err?.message || 'Fleet save failed.');
    }
  };

  const handleDelete = async (row: any) => {
    navigate('/login', {
      state: {
        intent: 'DELETE',
        url: `/api/master/fleet-registrations/${row.id}`,
        from: '/master/fleet-registration'
      }
    });
  };

  return (
    <div className={`${theme.textPrimary} space-y-6 p-6`}>
      <div className="flex justify-between items-center">
        <h2 className={`text-xl font-bold ${theme.headingText}`}>Fleet Registration</h2>
        <Link to="/dashboard" className={`${theme.textSecondary} hover:${theme.textPrimary} transition-colors p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700`} title="Back to Dashboard"><FiHome className="w-5 h-5" /></Link>
      </div>

      <DataTable
        title="Fleet Registration"
        columns={columns}
        rows={rows}
        loading={loading}
        onRefresh={handleRefresh}
        onAdd={() => { }}
        onEdit={() => { }}
        onDelete={(r) => handleDelete(r)}
        onSave={handleFormSubmit}
        customValidate={customValidate}
        formColumnsFilter={(col) => !['id', 'created_at', 'updated_at', 'deleted_at', 'created_by', 'updated_by', 'deleted_by', 'fleet_registration_status'].includes(col.id)}
      />
    </div>
  );
};

export default Fleet_Registration;
