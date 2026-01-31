const axios = require('axios');

// Open Food Facts only — no fallback. cgi/search.pl?search_terms={q}&search_simple=1&page_size=1&json=1

function parseAllergensFromProduct(product) {
  if (!product) return [];
  const seen = new Set();
  const out = [];

  const addTag = (t) => {
    const clean = String(t).replace(/^en:/, '').replace(/^fr:/, '').trim();
    if (clean && !seen.has(clean.toLowerCase())) {
      seen.add(clean.toLowerCase());
      out.push(clean);
    }
  };

  (product.allergens_tags || []).forEach(addTag);
  (product.traces_tags || []).forEach(addTag); // e.g. en:celery when allergens_tags is empty

  const str = product.allergens;
  if (typeof str === 'string') {
    str.split(',').map((s) => s.trim().replace(/^en:/, '').replace(/^fr:/, '')).filter(Boolean).forEach((p) => {
      if (!seen.has(p.toLowerCase())) { seen.add(p.toLowerCase()); out.push(p); }
    });
  }
  return out;
}

async function fetchAllergens(ingredient) {
  try {
    // cgi/search.pl?search_terms=chicken&search_simple=1&page_size=1&json=1
    const res = await axios.get(
      'https://world.openfoodfacts.org/cgi/search.pl',
      {
        params: {
          search_terms: ingredient,
          search_simple: 1,
          page_size: 1,
          json: 1,
        },
        timeout: 60000, 
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
          Accept: 'application/json',
        },
      }
    );
    const product = res.data?.products?.[0];
    return parseAllergensFromProduct(product);
  } catch (_) {
    return [];
  }
}

async function getAllergensForIngredient(ingredient) {
  if (!ingredient || typeof ingredient !== 'string') return { found: false, allergens: [], ingredient };
  const trimmed = ingredient.trim();
  const allergens = await fetchAllergens(trimmed);
  return { found: allergens.length > 0, allergens, ingredient: trimmed };
}

module.exports = { getAllergensForIngredient };
