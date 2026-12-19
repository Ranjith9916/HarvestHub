export const CATEGORIES = [
  {
    id: 'vegetables',
    name: 'Vegetables',
    description: 'Seasonal greens, roots, and vine produce.',
    image: '/images/prod-tomatoes.jpg',
  },
  {
    id: 'fruits',
    name: 'Fruits',
    description: 'Orchard-ripened seasonal fruits.',
    image: '/images/prod-mangoes.jpg',
  },
  {
    id: 'grains',
    name: 'Grains',
    description: 'Rice, wheat, millets, and cereal grains.',
    image: '/images/prod-basmati.jpg',
  },
  {
    id: 'pulses',
    name: 'Pulses',
    description: 'Lentils, beans, and unpolished dals.',
    image: '/images/prod-lentils.jpg',
  },
  {
    id: 'spices',
    name: 'Spices',
    description: 'Whole and ground culinary spices.',
    image: '/images/prod-turmeric.jpg',
  },
  {
    id: 'dairy',
    name: 'Dairy',
    description: 'Farm milk, butter, paneer, and ghee.',
    image: '/images/prod-milk.jpg',
  },
  {
    id: 'organic-produce',
    name: 'Organic Produce',
    description: 'Certified organic and residue-free crops.',
    image: '/images/prod-spinach.jpg',
  },
];

export const SERVICE_CATEGORIES = [
  {
    id: 'srv-tractor',
    name: 'Tractor Rental',
    summary: 'Book tractors with operators and tillage attachments for land preparation and haulage.',
    image: '/images/srv-tractor.jpg',
  },
  {
    id: 'srv-equipment',
    name: 'Agricultural Equipment Rental',
    summary: 'Rent harvesters, seed drills, weeders, and post-harvest machinery on demand.',
    image: '/images/srv-tractor.jpg',
  },
  {
    id: 'srv-soil',
    name: 'Soil Testing',
    summary: 'Schedule soil nutrient, pH, and organic carbon testing with actionable reports.',
    image: '/images/hero-farm.jpg',
  },
  {
    id: 'srv-irrigation',
    name: 'Irrigation Repair',
    summary: 'Request drip line servicing, valve calibration, and agricultural pump repairs.',
    image: '/images/hero-farm.jpg',
  },
  {
    id: 'srv-spraying',
    name: 'Crop Spraying',
    summary: 'Arrange precision field or drone spraying for crop nutrition and protection.',
    image: '/images/prod-spinach.jpg',
  },
  {
    id: 'srv-transport',
    name: 'Transportation',
    summary: 'Coordinate farm-to-market produce transport and temperature-controlled delivery.',
    image: '/images/hero-farm.jpg',
  },
  {
    id: 'srv-maintenance',
    name: 'Equipment Maintenance',
    summary: 'On-farm servicing, blade sharpening, engine tune-ups, and machinery repairs.',
    image: '/images/srv-tractor.jpg',
  },
];

export const SERVICE_IMAGE_PRESETS = [
  { label: 'Tractor & Machinery', value: '/images/srv-tractor.jpg' },
  { label: 'Farm Field & Irrigation', value: '/images/hero-farm.jpg' },
  { label: 'Crop Care & Greens', value: '/images/prod-spinach.jpg' },
];

export const WHY_HARVESTHUB = [
  {
    id: 'direct',
    title: 'Direct Farmer Connections',
    description: 'Connect buyers directly with verified farmers and agricultural collectives without unnecessary intermediaries.',
  },
  {
    id: 'pricing',
    title: 'Transparent Pricing',
    description: 'Compare farm-gate prices and regional market benchmarks clearly before placing any order.',
  },
  {
    id: 'quality',
    title: 'Quality Information',
    description: 'Publish and review crop grade, harvest timing, origin, and specifications on every listing.',
  },
  {
    id: 'bulk',
    title: 'Bulk Purchasing',
    description: 'Support wholesale procurement, custom quotation requests, price negotiation, and group buying.',
  },
  {
    id: 'services',
    title: 'Agricultural Services',
    description: 'Access tractor and equipment rentals, soil testing, irrigation repair, crop spraying, and transport.',
  },
];

export const PRODUCT_IMAGE_PRESETS = [
  { label: 'Vegetables', value: '/images/prod-tomatoes.jpg' },
  { label: 'Fruits', value: '/images/prod-mangoes.jpg' },
  { label: 'Grains', value: '/images/prod-basmati.jpg' },
  { label: 'Pulses', value: '/images/prod-lentils.jpg' },
  { label: 'Spices (Turmeric)', value: '/images/prod-turmeric.jpg' },
  { label: 'Spices (Whole)', value: '/images/prod-spices.jpg' },
  { label: 'Dairy', value: '/images/prod-milk.jpg' },
  { label: 'Organic Produce', value: '/images/prod-spinach.jpg' },
];

export const FARMER_IMAGE_PRESETS = [
  { label: 'Vegetable Farm Portrait', value: '/images/farmer-1.jpg' },
  { label: 'Orchard Grower Portrait', value: '/images/farmer-2.jpg' },
  { label: 'Grain Field Portrait', value: '/images/farmer-3.jpg' },
];

export function getWholesalePrice(product) {
  const retail = Number(product?.price || 0);
  const explicit = Number(product?.wholesaleRate);
  if (Number.isFinite(explicit) && explicit > 0) return explicit;
  return retail > 0 ? Math.max(1, Math.round(retail * 0.85 * 100) / 100) : 0;
}

export function getBuyerUnitPrice(product, isWholesaler = false) {
  return isWholesaler ? getWholesalePrice(product) : Number(product?.price || 0);
}

export function getWholesaleMinQty(product) {
  const retailMin = Math.max(1, Number(product?.minOrderQty || 1));
  const explicit = Number(product?.minBulkQty);
  const targetMin = Number.isFinite(explicit) && explicit > 0 ? explicit : Math.max(10, retailMin * 5);
  const avail = Number(product?.availableQty);
  if (Number.isFinite(avail) && avail > 0 && avail < targetMin) {
    return Math.max(1, avail);
  }
  return targetMin;
}

export function getBuyerMinQty(product, isWholesaler = false) {
  return isWholesaler
    ? getWholesaleMinQty(product)
    : Math.max(1, Number(product?.minOrderQty || 1));
}

export function isNearbyLocation(serviceLocation, customerLocation) {
  const svc = String(serviceLocation || '').trim().toLowerCase();
  const cust = String(customerLocation || '').trim().toLowerCase();
  if (!cust || !svc) return false;
  if (svc.includes(cust) || cust.includes(svc)) return true;
  const svcPrimary = svc.split(',')[0].trim();
  const custPrimary = cust.split(',')[0].trim();
  if (
    svcPrimary &&
    custPrimary &&
    (svcPrimary.includes(custPrimary) || custPrimary.includes(svcPrimary))
  ) {
    return true;
  }
  const custTokens = custPrimary.split(/\s+/).filter((t) => t.length >= 3);
  return custTokens.some((token) => svc.includes(token));
}
