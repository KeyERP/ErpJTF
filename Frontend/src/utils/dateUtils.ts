/**
 * VIS ERP - Standard Date Formatting Utility
 * All document dates across the system are standardized to MM/DD/YYYY.
 */

/**
 * Formats any date string, Date object, or timestamp into MM/DD/YYYY.
 * Handles ISO strings, YYYY-MM-DD, and Date instances reliably without timezone offsets.
 *
 * @param value - Date string, Date object, or timestamp
 * @returns Formatted date string "MM/DD/YYYY" (or empty string if invalid/null)
 */
export function formatDate(value?: string | Date | number | null): string {
    if (!value) return '';

    if (typeof value === 'string') {
        const trimmed = value.trim();
        // Handle standard YYYY-MM-DD or ISO formats (YYYY-MM-DDTHH:mm:ss...)
        if (/^\d{4}-\d{2}-\d{2}/.test(trimmed)) {
            const [y, m, d] = trimmed.slice(0, 10).split('-');
            return `${m}/${d}/${y}`;
        }
        // If already in MM/DD/YYYY format
        if (/^\d{2}\/\d{2}\/\d{4}$/.test(trimmed)) {
            return trimmed;
        }
    }

    const d = typeof value === 'string' || typeof value === 'number' ? new Date(value) : value;
    if (!(d instanceof Date) || isNaN(d.getTime())) {
        return String(value || '');
    }

    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    const year = d.getFullYear();
    return `${month}/${day}/${year}`;
}

/**
 * Formats any date/time into MM/DD/YYYY hh:mm A
 */
export function formatDateTime(value?: string | Date | number | null): string {
    if (!value) return '';
    const d = typeof value === 'string' || typeof value === 'number' ? new Date(value) : value;
    if (!(d instanceof Date) || isNaN(d.getTime())) {
        return formatDate(value);
    }
    const dateStr = formatDate(d);
    const timeStr = d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
    return `${dateStr} ${timeStr}`;
}
