/**
 * Format location code to standard format: 01-02-03-04-05
 * @param warehouseNo - Warehouse number
 * @param bayNo - Bay number
 * @param rowNo - Row number
 * @param rackNo - Rack number
 * @param shelfNo - Shelf number
 * @returns Formatted location code string
 */
export const formatLocationCode = (
  warehouseNo?: number | string,
  bayNo?: number | string,
  rowNo?: number | string,
  rackNo?: number | string,
  shelfNo?: number | string
): string => {
  const pad = (num?: number | string) => {
    const n = num || 0;
    return String(n).padStart(2, '0');
  };

  return `${pad(warehouseNo)}-${pad(bayNo)}-${pad(rowNo)}-${pad(rackNo)}-${pad(shelfNo)}`;
};

/**
 * Parse location code back to components
 * @param locationCode - Location code string (01-02-03-04-05)
 * @returns Object with individual components
 */
export const parseLocationCode = (
  locationCode: string
): {
  warehouseNo: number;
  bayNo: number;
  rowNo: number;
  rackNo: number;
  shelfNo: number;
} | null => {
  const parts = locationCode.split('-');

  if (parts.length !== 5) {
    return null;
  }

  return {
    warehouseNo: parseInt(parts[0], 10),
    bayNo: parseInt(parts[1], 10),
    rowNo: parseInt(parts[2], 10),
    rackNo: parseInt(parts[3], 10),
    shelfNo: parseInt(parts[4], 10)
  };
};

/**
 * Format location hierarchy for display
 * @param hierarchy - Hierarchy object
 * @returns Formatted display string
 */
export const formatLocationDisplay = (hierarchy: any): string => {
  if (!hierarchy) return 'N/A';

  const code = formatLocationCode(
    hierarchy.warehouse_number,
    hierarchy.bay_number,
    hierarchy.row_number,
    hierarchy.rack_number,
    hierarchy.shelf_number
  );

  const names = [
    hierarchy.warehouse_name,
    hierarchy.bay_name,
    hierarchy.row_name,
    hierarchy.rack_name,
    hierarchy.shelf_name
  ].filter(Boolean).join(' > ');

  return `${code} - ${names}`;
};
