const fs = require('fs').promises;
const path = require('path');

const CATALOG_FILE = path.join(__dirname, '../../data/srm_catalog.json');
const OFFERS_FILE = path.join(__dirname, '../../data/srm_offers.json');
const STOCK_ITEMS_FILE = path.join(__dirname, '../../data/stock_items.json'); // Might not exist yet

async function ensureFile(filePath, defaultData = []) {
    try {
        await fs.access(filePath);
    } catch {
        await fs.mkdir(path.dirname(filePath), { recursive: true });
        await fs.writeFile(filePath, JSON.stringify(defaultData, null, 2));
    }
}

exports.getCatalog = async () => {
    await ensureFile(CATALOG_FILE, []);
    const data = await fs.readFile(CATALOG_FILE, 'utf8');
    return JSON.parse(data);
};

exports.submitOffer = async (offerData) => {
    await ensureFile(OFFERS_FILE, []);
    const data = await fs.readFile(OFFERS_FILE, 'utf8');
    const offers = JSON.parse(data);
    
    const newOffer = {
        id: Date.now(),
        ...offerData,
        status: 'Pending',
        created_at: new Date().toISOString()
    };
    
    offers.push(newOffer);
    await fs.writeFile(OFFERS_FILE, JSON.stringify(offers, null, 2));
    return newOffer;
};

exports.getOffersBySupplier = async (supplierId) => {
    await ensureFile(OFFERS_FILE, []);
    const data = await fs.readFile(OFFERS_FILE, 'utf8');
    const offers = JSON.parse(data);
    return offers.filter(o => o.supplier_id === supplierId);
};
