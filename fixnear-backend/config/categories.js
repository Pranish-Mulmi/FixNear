// Fixed category set — matches the frontend exactly. Keep these in sync.
const CATEGORIES = [
  { key: 'plumbing', label: 'Plumbing' },
  { key: 'electrical', label: 'Electrical' },
  { key: 'computer_repair', label: 'Computer repair' },
  { key: 'mobile_repair', label: 'Mobile repair' },
  { key: 'vehicle_repair', label: 'Vehicle repair' },
  { key: 'cleaning', label: 'Cleaning' },
  { key: 'ac_repair', label: 'AC repair' },
  { key: 'furniture_repair', label: 'Furniture repair' }
];

const CATEGORY_KEYS = CATEGORIES.map(c => c.key);

module.exports = { CATEGORIES, CATEGORY_KEYS };
