import type { SelectOption } from '../components/common/SearchableSelect';

export const mapStockItemsToOptions = (items: any[]): SelectOption[] => {
    if (!Array.isArray(items)) return [];
    return items.map(s => {
        const id = s.id || s.stock_item_id;
        const code = s.stock_number || s.stock_item_code || s.code || '';
        const description = s.description || s.stock_item_name || s.name || `Item #${id}`;
        const uom = s.unit || s.uom || '';
        const balance = s.balance !== undefined && s.balance !== null ? `Stock: ${s.balance}` : '';
        const category = s.category_name || s.category || '';
        
        const detailsParts = [uom ? `UOM: ${uom}` : '', balance, category].filter(Boolean);

        return {
            value: id,
            label: description,
            subLabel: code ? String(code) : undefined,
            details: detailsParts.length > 0 ? detailsParts.join(' | ') : undefined,
            data: s
        };
    });
};

export const mapCustomersToOptions = (customers: any[]): SelectOption[] => {
    if (!Array.isArray(customers)) return [];
    return customers.map(c => {
        const id = c.id || c.customer_id;
        const name = c.customer_name || c.name || `Customer #${id}`;
        const code = c.customer_code || c.code || '';
        const address = [c.customer_address_line1, c.customer_address_line2]
            .map((p: any) => (p ? String(p).trim() : ''))
            .filter(Boolean)
            .join(', ') || c.address || '';
        const tin = c.tin_number || c.customer_vat_number || '';
        const phone = c.customer_mobile_number || c.customer_fixed_phone_number || c.mobile || '';

        const detailsParts = [address, tin ? `TIN: ${tin}` : '', phone ? `Tel: ${phone}` : ''].filter(Boolean);

        return {
            value: id,
            label: name,
            subLabel: code ? String(code) : undefined,
            details: detailsParts.length > 0 ? detailsParts.join(' | ') : undefined,
            data: c
        };
    });
};

export const mapSuppliersToOptions = (suppliers: any[]): SelectOption[] => {
    if (!Array.isArray(suppliers)) return [];
    return suppliers.map(s => {
        const id = s.id || s.supplier_id;
        const name = s.supplier_name || s.name || `Supplier #${id}`;
        const code = s.supplier_code || s.code || '';
        const contact = s.contact_person || s.email || '';

        return {
            value: id,
            label: name,
            subLabel: code ? String(code) : undefined,
            details: contact ? `Contact: ${contact}` : undefined,
            data: s
        };
    });
};

export const mapJobOrdersToOptions = (jobOrders: any[]): SelectOption[] => {
    if (!Array.isArray(jobOrders)) return [];
    return jobOrders.map(j => {
        const id = j.id || j.job_order_id;
        const joNumber = j.jo_number || j.reference_no || `JO #${id}`;
        const itemName = j.item_name || j.description || j.product_name || '';
        const status = j.status || '';

        return {
            value: id,
            label: joNumber,
            subLabel: itemName ? String(itemName) : undefined,
            details: status ? `Status: ${status}` : undefined,
            data: j
        };
    });
};

export const mapInvoicesToOptions = (invoices: any[]): SelectOption[] => {
    if (!Array.isArray(invoices)) return [];
    return invoices.map(inv => {
        const id = inv.id || inv.invoice_id;
        const number = inv.invoice_number || inv.inv_number || `INV #${id}`;
        const customer = inv.customer_name || '';
        const date = inv.invoice_date || inv.date || '';

        return {
            value: id,
            label: number,
            subLabel: customer ? String(customer) : undefined,
            details: date ? `Date: ${date}` : undefined,
            data: inv
        };
    });
};

export const mapSalesOrdersToOptions = (salesOrders: any[]): SelectOption[] => {
    if (!Array.isArray(salesOrders)) return [];
    return salesOrders.map(so => {
        const id = so.id || so.sales_order_id;
        const number = so.so_number || so.sales_order_number || `SO #${id}`;
        const customer = so.customer_name || '';

        return {
            value: id,
            label: number,
            subLabel: customer ? String(customer) : undefined,
            data: so
        };
    });
};

export const mapPurchaseOrdersToOptions = (purchaseOrders: any[]): SelectOption[] => {
    if (!Array.isArray(purchaseOrders)) return [];
    return purchaseOrders.map(po => {
        const id = po.id || po.po_id;
        const number = po.po_number || po.purchase_order_number || `PO #${id}`;
        const supplier = po.supplier_name || '';

        return {
            value: id,
            label: number,
            subLabel: supplier ? String(supplier) : undefined,
            data: po
        };
    });
};

export const mapEmployeesToOptions = (employees: any[]): SelectOption[] => {
    if (!Array.isArray(employees)) return [];
    return employees
        .filter(e => e && e.is_active !== 0 && !e.deleted_at)
        .map(e => {
            const id = e.id;
            const empNo = String(e.employee_reg_no || '').trim() || `EMP-${id}`;
            const empName = String(e.employee_fullname || e.employee_name_with_initial || '').trim() || `Employee #${id}`;
            const designation = e.designation ? String(e.designation).trim() : '';
            const phone = e.employee_mobile_number ? String(e.employee_mobile_number).trim() : '';
            const detailsParts = [designation, phone ? `Tel: ${phone}` : ''].filter(Boolean);

            return {
                value: id,
                label: `${empNo} | ${empName}`,
                details: detailsParts.length > 0 ? detailsParts.join(' | ') : undefined,
                data: { ...e, empNo, empName }
            };
        });
};
