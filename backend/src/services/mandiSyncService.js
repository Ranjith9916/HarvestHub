const MarketPrice = require('../../../database/models/MarketPrice');
const { Product } = require('../../../database/models/Product');

const DEFAULT_AGMARKNET_URL =
  'https://api.data.gov.in/resource/9ef84268-d588-465a-a308-a864a43d0070';

function slugifyPart(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function escapeRegex(text) {
  return String(text || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function normalizeArrivalDate(rawDate) {
  const value = String(rawDate || '').trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const ddmmyyyy = value.match(/^(\d{1,2})[/\-](\d{1,2})[/\-](\d{4})$/);
  if (ddmmyyyy) {
    const [, dd, mm, yyyy] = ddmmyyyy;
    return `${yyyy}-${mm.padStart(2, '0')}-${dd.padStart(2, '0')}`;
  }
  return new Date().toISOString().slice(0, 10);
}

function inferCategory(commodityName) {
  const name = String(commodityName || '').toLowerCase();
  if (/(milk|ghee|butter|paneer|curd)/.test(name)) return 'Dairy';
  if (/(turmeric|pepper|chilli|chili|cumin|coriander|cardamom|ginger|garlic|spice|clove)/.test(name)) {
    return 'Spices';
  }
  if (/(dal|lentil|gram|tur|arhar|moong|urad|chana|masoor|peas|bean)/.test(name)) {
    return 'Pulses';
  }
  if (/(rice|basmati|wheat|maize|corn|millet|jowar|bajra|ragi|barley|oats|paddy)/.test(name)) {
    return 'Grains';
  }
  if (/(mango|apple|banana|grape|orange|papaya|pomegranate|guava|melon|lime|lemon|fruit)/.test(name)) {
    return 'Fruits';
  }
  return 'Vegetables';
}

function convertProductPriceToQuintal(product) {
  if (!product || !Number.isFinite(Number(product.price))) return 0;
  const raw = Number(product.price);
  if (product.unit === 'kg') return Math.round(raw * 100);
  if (product.unit === 'ton' || product.unit === 'tonne') return Math.round(raw / 10);
  if (product.unit === 'quintal') return Math.round(raw);
  return Math.round(raw);
}

function mergePriceHistory(existingHistory = [], date, mandiAvg, farmPrice) {
  const byDate = new Map();
  if (Array.isArray(existingHistory)) {
    existingHistory.forEach((pt) => {
      if (pt && pt.date) {
        byDate.set(pt.date, {
          date: pt.date,
          mandiAvg: Number(pt.mandiAvg || 0),
          farmPrice: Number(pt.farmPrice || 0),
        });
      }
    });
  }
  byDate.set(date, { date, mandiAvg, farmPrice });
  return Array.from(byDate.values())
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-30);
}

async function resolveFarmPrice(commodityName, existingFarmPrice = 0) {
  const cleanName = String(commodityName || '').trim();
  if (!cleanName) return existingFarmPrice || 0;

  const token = cleanName.split(/[\s(]/)[0];
  const pattern = new RegExp(escapeRegex(token || cleanName), 'i');
  const matchingProduct = await Product.findOne({
    name: pattern,
    status: { $ne: 'paused' },
    moderationStatus: { $ne: 'Flagged' },
  }).sort({ createdAt: -1 });

  if (matchingProduct) {
    return convertProductPriceToQuintal(matchingProduct);
  }
  return Number(existingFarmPrice || 0);
}

/**
 * Sync daily APMC mandi prices from data.gov.in AGMARKNET API.
 * Returns structured fallback metadata if API key is missing or upstream fails;
 * never labels fallback or cached data as "Live APMC Feed".
 */
async function syncMandiPrices({ limit = 25, fetchImpl = global.fetch } = {}) {
  const apiKey = String(process.env.DATA_GOV_API_KEY || '').trim();
  if (!apiKey) {
    const reason =
      'DATA_GOV_API_KEY is not configured. Using existing database and illustrative benchmark records.';
    console.warn(`[MandiSync] ${reason}`);
    return {
      ok: true,
      synced: 0,
      inserted: 0,
      updated: 0,
      skipped: 0,
      mode: 'fallback',
      reason,
      syncedAt: null,
    };
  }

  if (typeof fetchImpl !== 'function') {
    const reason = 'Fetch API is unavailable in this Node runtime.';
    console.error(`[MandiSync] ${reason}`);
    return {
      ok: false,
      synced: 0,
      inserted: 0,
      updated: 0,
      skipped: 0,
      mode: 'fallback',
      reason,
      syncedAt: null,
    };
  }

  const baseUrl = String(process.env.DATA_GOV_RESOURCE_URL || DEFAULT_AGMARKNET_URL).trim();
  const url = new URL(baseUrl);
  url.searchParams.set('api-key', apiKey);
  url.searchParams.set('format', 'json');
  url.searchParams.set('limit', String(limit));

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);

  let payload;
  try {
    const response = await fetchImpl(url.toString(), {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });

    if (!response.ok) {
      const reason =
        response.status === 429
          ? 'data.gov.in API rate limit exceeded (HTTP 429). Try again later.'
          : `data.gov.in APMC API responded with HTTP ${response.status}.`;
      console.error(`[MandiSync] ${reason}`);
      return {
        ok: false,
        synced: 0,
        inserted: 0,
        updated: 0,
        skipped: 0,
        mode: 'fallback',
        reason,
        syncedAt: null,
      };
    }

    payload = await response.json();
  } catch (err) {
    const reason = `Failed to reach data.gov.in APMC API: ${err.message}`;
    console.error(`[MandiSync] ${reason}`);
    return {
      ok: false,
      synced: 0,
      inserted: 0,
      updated: 0,
      skipped: 0,
      mode: 'fallback',
      reason,
      syncedAt: null,
    };
  } finally {
    clearTimeout(timeout);
  }

  const records = Array.isArray(payload?.records) ? payload.records : [];
  if (records.length === 0) {
    return {
      ok: true,
      synced: 0,
      inserted: 0,
      updated: 0,
      skipped: 0,
      mode: 'live',
      reason: 'AGMARKNET API returned 0 records for this sync window.',
      syncedAt: new Date().toISOString(),
    };
  }

  const syncedAt = new Date();
  let inserted = 0;
  let updated = 0;
  let skipped = 0;

  for (const record of records) {
    const commodity = String(record.commodity || '').trim();
    const market = String(record.market || '').trim();
    const state = String(record.state || '').trim();
    const district = String(record.district || '').trim();
    const minPrice = Number(record.min_price);
    const maxPrice = Number(record.max_price);
    const modalPrice = Number(record.modal_price);

    const computedAvg =
      Number.isFinite(modalPrice) && modalPrice > 0
        ? modalPrice
        : Number.isFinite(minPrice) && Number.isFinite(maxPrice) && minPrice + maxPrice > 0
          ? Math.round((minPrice + maxPrice) / 2)
          : 0;

    if (!commodity || !market || computedAvg <= 0) {
      skipped += 1;
      continue;
    }

    const lastUpdated = normalizeArrivalDate(record.arrival_date);
    const location = [district, state].filter(Boolean).join(', ') || market;
    const category = inferCategory(commodity);
    const externalId = `agmarknet:${slugifyPart(commodity)}:${slugifyPart(state || location)}:${slugifyPart(market)}:${lastUpdated}`;

    const existing = await MarketPrice.findOne({
      $or: [{ externalId }, { commodity, market, lastUpdated }],
    });

    const farmPrice = await resolveFarmPrice(commodity, existing?.farmPrice || 0);
    const nextHistory = mergePriceHistory(
      existing?.priceHistory || [],
      lastUpdated,
      computedAvg,
      farmPrice
    );

    const updateDoc = {
      commodity,
      category,
      location,
      state,
      district,
      market,
      farmPrice,
      mandiAvg: computedAvg,
      minPrice: Number.isFinite(minPrice) && minPrice >= 0 ? minPrice : null,
      maxPrice: Number.isFinite(maxPrice) && maxPrice >= 0 ? maxPrice : null,
      modalPrice: Number.isFinite(modalPrice) && modalPrice >= 0 ? modalPrice : computedAvg,
      unit: 'quintal',
      dataSource: 'data.gov.in AGMARKNET (Live APMC API)',
      dataType: 'Live APMC Feed',
      lastUpdated,
      priceHistory: nextHistory,
      externalId,
      syncedAt,
    };

    if (existing) {
      await MarketPrice.updateOne({ _id: existing._id }, { $set: updateDoc });
      updated += 1;
    } else {
      await MarketPrice.create(updateDoc);
      inserted += 1;
    }
  }

  return {
    ok: true,
    synced: inserted + updated,
    inserted,
    updated,
    skipped,
    mode: 'live',
    reason: null,
    syncedAt: syncedAt.toISOString(),
  };
}

module.exports = {
  syncMandiPrices,
  normalizeArrivalDate,
  inferCategory,
};
