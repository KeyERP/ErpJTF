import React, { useState, useEffect, useMemo } from 'react';
import { useTheme } from '@/contexts/ThemeContext';
import DynamicForm from '@/components/subcomponents/forms/DynamicForm';
import './../CustomerTable.css';

// Define the column types
type ColumnType = 'number' | 'string';

// Column definition interface
interface Column {
  id: string;
  label: string;
  type: ColumnType;
}

// Columns as provided
export const columns: Column[] = [
  { id: 'id', label: 'ID', type: 'number' },
  { id: 'customer_code', label: 'Customer Code', type: 'string' },
  { id: 'customer_name', label: 'Customer Name', type: 'string' },
  { id: 'customer_vat_number', label: 'VAT Number', type: 'string' },
  { id: 'customer_svat_number', label: 'SVAT Number', type: 'string' },
  { id: 'customer_address_line1', label: 'Address Line 1', type: 'string' },
  { id: 'customer_address_line2', label: 'Address Line 2', type: 'string' },
  { id: 'customer_type_of_customer', label: 'Customer Type', type: 'string' },
  { id: 'customer_mobile_number', label: 'Mobile Number', type: 'string' },
  { id: 'customer_fixed_phone_number', label: 'Fixed Phone Number', type: 'string' },
  { id: 'customer_email', label: 'Email', type: 'string' },
  { id: 'customer_payment_terms', label: 'Payment Terms', type: 'string' },
  { id: 'customer_credit_limit', label: 'Credit Limit', type: 'number' },
  { id: 'customer_credit_period', label: 'Credit Period', type: 'string' },
  { id: 'customer_status', label: 'Status', type: 'number' },
  { id: 'created_by', label: 'Created By', type: 'number' },
  { id: 'updated_by', label: 'Updated By', type: 'number' },
  { id: 'deleted_by', label: 'Deleted By', type: 'number' },
  { id: 'deleted_at', label: 'Deleted At', type: 'string' },
  { id: 'created_at', label: 'Created At', type: 'string' },
  { id: 'updated_at', label: 'Updated At', type: 'string' },
];

// Mock customer data (in a real ERP, this would be fetched from an API)
interface Customer {
  [key: string]: string | number | null;
}

const mockData: Customer[] = [
  {
    id: 1,
    customer_code: 'CUST001',
    customer_name: 'John Doe Enterprises',
    customer_vat_number: 'VAT123456789',
    customer_svat_number: 'SVAT987654321',
    customer_address_line1: '123 Main St',
    customer_address_line2: 'Suite 100',
    customer_type_of_customer: 'Business',
    customer_mobile_number: '+1-555-0123',
    customer_fixed_phone_number: '+1-555-0124',
    customer_email: 'john@doe.com',
    customer_payment_terms: 'Net 30',
    customer_credit_limit: 50000,
    customer_credit_period: '30 days',
    customer_status: 1,
    created_by: 1,
    updated_by: 1,
    deleted_by: null,
    deleted_at: '',
    created_at: '2025-01-01T10:00:00Z',
    updated_at: '2025-01-01T10:00:00Z',
  },
  // Add more mock rows as needed (e.g., 20-50 for testing pagination)
  ...Array.from({ length: 19 }, (_, index) => ({
    id: index + 2,
    customer_code: `CUST00${index + 2}`,
    customer_name: `Customer ${index + 2}`,
    customer_vat_number: `VAT${index + 2}000000`,
    customer_svat_number: `SVAT${index + 2}000000`,
    customer_address_line1: `Address ${index + 2}`,
    customer_address_line2: '',
    customer_type_of_customer: 'Individual',
    customer_mobile_number: `+1-555-0${index + 2}`,
    customer_fixed_phone_number: '',
    customer_email: `customer${index + 2}@example.com`,
    customer_payment_terms: 'Net 15',
    customer_credit_limit: 25000 + index * 1000,
    customer_credit_period: '15 days',
    customer_status: 1,
    created_by: 1,
    updated_by: 1,
    deleted_by: null,
    deleted_at: '',
    created_at: `2025-01-0${index + 2}T10:00:00Z`,
    updated_at: `2025-01-0${index + 2}T10:00:00Z`,
  })),
];

const CustomerTable: React.FC = () => {
  const { theme } = useTheme(); // Assuming ThemeContext provides { theme: 'light' | 'dark' }
  const [data, setData] = useState<Customer[]>(mockData);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [filterColumn, setFilterColumn] = useState<string>('');
  const [filterValue, setFilterValue] = useState<string>('');
  const [showFilterDropdown, setShowFilterDropdown] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [showAddForm, setShowAddForm] = useState<boolean>(false);
  const [sortBy, setSortBy] = useState<string>('');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [itemsPerPage] = useState<number>(10);

  // Reset page on search/filter changes
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, filterColumn, filterValue]);

  // Processed data: filter and sort using useMemo to avoid setState in effects
  const processedData = useMemo(() => {
    let filtered = [...data];

    // General search across all columns
    if (searchTerm) {
      filtered = filtered.filter((row) =>
        Object.values(row).some((value) =>
          value?.toString().toLowerCase().includes(searchTerm.toLowerCase())
        )
      );
    }

    // Column-specific filter
    if (filterColumn && filterValue) {
      filtered = filtered.filter((row) =>
        row[filterColumn]?.toString().toLowerCase().includes(filterValue.toLowerCase())
      );
    }

    // Sorting
    if (sortBy) {
      filtered.sort((a, b) => {
        const aVal = a[sortBy];
        const bVal = b[sortBy];
        if (aVal == null) return 1;
        if (bVal == null) return -1;
        if (aVal < bVal) return sortDirection === 'asc' ? -1 : 1;
        if (aVal > bVal) return sortDirection === 'asc' ? 1 : -1;
        return 0;
      });
    }

    return filtered;
  }, [data, searchTerm, filterColumn, filterValue, sortBy, sortDirection]);

  const paginatedData = processedData.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const totalPages = Math.ceil(processedData.length / itemsPerPage);

  const handleRefresh = () => {
    setIsLoading(true);
    // Simulate API refresh delay
    setTimeout(() => {
      setData(mockData); // In real app, fetch from API
      setIsLoading(false);
    }, 1500);
  };

  const handleAddNew = () => {
    setShowAddForm(true);
  };

  const handleFormSubmit = (newCustomer: Partial<Customer>) => {
    // In real app, submit to API
    const id = (Math.max(...data.map(d => d.id as number), 0) || 0) + 1;
    const createdAt = new Date().toISOString();
    const fullCustomer: Customer = {
      id,
      ...newCustomer,
      created_by: 1, // Assume current user ID
      updated_by: 1,
      created_at: createdAt,
      updated_at: createdAt,
      deleted_by: null,
      deleted_at: '',
      customer_status: 1, // Default active
    } as Customer;
    // Ensure number fields are numbers (assuming DynamicForm returns strings for numbers, parse if needed)
    columns.forEach(col => {
      if (col.type === 'number' && fullCustomer[col.id] !== undefined && typeof fullCustomer[col.id] === 'string') {
        fullCustomer[col.id] = parseFloat(fullCustomer[col.id] as string) || 0;
      }
    });
    setData([fullCustomer, ...data]);
    setShowAddForm(false);
  };

  const handleFormCancel = () => {
    setShowAddForm(false);
  };

  const handleSortChange = (columnId: string) => {
    if (sortBy === columnId) {
      setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(columnId);
      setSortDirection('asc');
    }
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  return (
    <div className={`customer-table-container ${theme}`}>
      {/* Add New Customer Modal */}
      {showAddForm && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h2>Add New Customer</h2>
              <button onClick={handleFormCancel} className="close-button">&times;</button>
            </div>
            <DynamicForm
              columns={columns.filter(col => col.id !== 'id' && col.id !== 'created_at' && col.id !== 'updated_at' && col.id !== 'deleted_at' && col.id !== 'created_by' && col.id !== 'updated_by' && col.id !== 'deleted_by')} // Exclude auto-generated fields
              onSubmit={handleFormSubmit}
              onCancel={handleFormCancel}
              initialValues={{}} // Empty for new
            />
          </div>
        </div>
      )}

      {/* Top Controls */}
      <div className="top-controls">
        <div className="left-controls">
          <input
            type="text"
            placeholder="Search customers..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="search-input"
          />
          <div className="filter-wrapper">
            <button
              onClick={() => setShowFilterDropdown(!showFilterDropdown)}
              className="filter-button"
            >
              Filter
            </button>
            {showFilterDropdown && (
              <div className="filter-dropdown">
                <select
                  value={filterColumn}
                  onChange={(e) => setFilterColumn(e.target.value)}
                >
                  <option value="">Select Column</option>
                  {columns.map((col) => (
                    <option key={col.id} value={col.id}>
                      {col.label}
                    </option>
                  ))}
                </select>
                {filterColumn && (
                  <input
                    type="text"
                    placeholder={`Search in ${columns.find(c => c.id === filterColumn)?.label}...`}
                    value={filterValue}
                    onChange={(e) => setFilterValue(e.target.value)}
                    className="filter-input"
                  />
                )}
              </div>
            )}
          </div>
        </div>
        <div className="right-controls">
          <button onClick={handleRefresh} className="refresh-button" disabled={isLoading}>
            {isLoading ? 'Loading...' : 'Refresh'}
          </button>
          <button onClick={handleAddNew} className="add-new-button">
            Add New
          </button>
        </div>
      </div>

      {/* Spacing */}
      <div className="section-spacing"></div>

      {/* Table */}
      <div className="table-wrapper">
        {isLoading ? (
          <div className="loading-message">Loading...</div>
        ) : (
          <table className="customer-table">
            <thead>
              <tr>
                {columns.map((col) => (
                  <th
                    key={col.id}
                    onClick={() => handleSortChange(col.id)}
                    className={sortBy === col.id ? `sortable sorted-${sortDirection}` : 'sortable'}
                  >
                    {col.label}
                    {sortBy === col.id && (
                      <span className="sort-indicator">
                        {sortDirection === 'asc' ? ' ↑' : ' ↓'}
                      </span>
                    )}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {paginatedData.length > 0 ? (
                paginatedData.map((row, index) => (
                  <tr key={row.id || index}>
                    {columns.map((col) => (
                      <td key={col.id}>
                        {row[col.id] ?? ''}
                      </td>
                    ))}
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={columns.length} className="no-data">
                    No customers found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>

      {/* Spacing */}
      <div className="section-spacing"></div>

      {/* Bottom Controls: Sorting and Pagination */}
      <div className="bottom-controls">
        <div className="sorting-controls">
          <label>Sort by: </label>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
          >
            <option value="">None</option>
            {columns.map((col) => (
              <option key={col.id} value={col.id}>
                {col.label}
              </option>
            ))}
          </select>
          <select
            value={sortDirection}
            onChange={(e) => setSortDirection(e.target.value as 'asc' | 'desc')}
            disabled={!sortBy}
          >
            <option value="asc">Ascending</option>
            <option value="desc">Descending</option>
          </select>
        </div>
        <div className="pagination-controls">
          <button
            onClick={() => handlePageChange(Math.max(1, currentPage - 1))}
            disabled={currentPage === 1}
          >
            Previous
          </button>
          <span>
            Page {currentPage} of {totalPages}
          </span>
          <button
            onClick={() => handlePageChange(Math.min(totalPages, currentPage + 1))}
            disabled={currentPage === totalPages}
          >
            Next
          </button>
          <span>Showing {paginatedData.length} of {processedData.length} customers</span>
        </div>
      </div>
    </div>
  );
};

export default CustomerTable;