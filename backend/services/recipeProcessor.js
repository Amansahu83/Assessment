const XLSX = require('xlsx');
const { getAllergensForIngredient } = require('./allergenService');

function groupRowsByRecipe(filePath) {
  let wb;
  try {
    wb = XLSX.readFile(filePath);
  } catch (e) {
    throw new Error('Not a valid Excel file. Use a .xlsx or .xls file.');
  }
  const ws = wb.Sheets[wb.SheetNames[0]];
  if (!ws) throw new Error('Excel file has no sheets.');
  const data = XLSX.utils.sheet_to_json(ws);
  if (!data?.length) throw new Error('Excel file has no data rows.');

  const map = new Map();
  for (const row of data) {
    const keys = Object.keys(row);
    const name = String((row['Recipe Name'] || row['Recipe'] || row['recipe_name'] || row['Name'] || row[keys[0]]) || '').trim();
    const ing = String((row['Ingredients'] || row['Ingredient'] || row['ingredients'] || row[keys[1]]) || '').trim();
    if (!name || !ing) continue;
    if (!map.has(name)) map.set(name, []);
    if (!map.get(name).includes(ing)) map.get(name).push(ing);
  }
  if (map.size === 0) {
    throw new Error('No recipes found. Use columns like "Recipe Name" and "Ingredients" with at least one data row.');
  }
  return map;
}

function parseIngredients(str) {
  if (!str || typeof str !== 'string') return [];
  return str.split(/[,;\n\r]+/).map(s => s.trim()).filter(Boolean);
}

const BATCH_FETCH_TIMEOUT_MS = 5000; // 5 sec total for all ingredients (parallel)

async function processRecipe(recipeName, ingredientsStr) {
  const ingredients = parseIngredients(ingredientsStr);
  if (!ingredients.length) {
    return { recipe_name: recipeName, ingredients: [], allergens: [], flagged_ingredients: {}, unrecognized_ingredients: [], message: 'No ingredients.' };
  }

  const allergensSet = new Set();
  const flagged = {};
  const unrecognized = [];

  const toCheck = ingredients.map((s) => s.trim()).filter(Boolean);
  const results = []; // { ingredient, data } as each completes

  const promises = toCheck.map((ing) =>
    getAllergensForIngredient(ing).then((data) => { results.push({ ingredient: ing, data }); return data; }).catch(() => { results.push({ ingredient: ing, data: null }); })
  );
  const timeoutPromise = new Promise((resolve) => setTimeout(resolve, BATCH_FETCH_TIMEOUT_MS));
  await Promise.race([Promise.all(promises), timeoutPromise]);

  for (const { ingredient: trimmed, data } of results) {
    if (data?.found && data.allergens?.length) {
      data.allergens.forEach((a) => allergensSet.add(a.toLowerCase()));
      flagged[trimmed] = data.allergens;
    } else {
      unrecognized.push(trimmed);
    }
  }
  for (const ing of toCheck) {
    if (!results.some((r) => r.ingredient === ing)) unrecognized.push(ing);
  }

  const allergens = Array.from(allergensSet).sort();
  const allIngredients = [...Object.keys(flagged), ...unrecognized];
  const message = unrecognized.length ? `Unrecognized: ${unrecognized.join(', ')}.` : 'Processed successfully.';

  return {
    recipe_name: recipeName,
    ingredients: allIngredients,
    allergens,
    flagged_ingredients: flagged,
    unrecognized_ingredients: unrecognized,
    message
  };
}

async function processRecipes(filePath) {
  const map = groupRowsByRecipe(filePath);
  const results = [];
  for (const [name, ings] of map) {
    const recipe = await processRecipe(name, ings.join(', '));
    if (recipe) results.push(recipe);
  }
  return results;
}

function parseRecipesOnly(filePath) {
  const map = groupRowsByRecipe(filePath);
  return Array.from(map.entries()).map(([recipe_name, ingredients]) => ({ recipe_name, ingredients }));
}

async function determineAllergensForRecipes(parsedRecipes) {
  if (!Array.isArray(parsedRecipes) || !parsedRecipes.length) throw new Error('No recipes');
  const promises = parsedRecipes.map(({ recipe_name, ingredients }) => {
    const str = Array.isArray(ingredients) ? ingredients.join(', ') : String(ingredients || '');
    return processRecipe(recipe_name, str);
  });
  const results = await Promise.all(promises);
  return results.filter(Boolean);
}

module.exports = { processRecipes, processRecipe, parseRecipesOnly, determineAllergensForRecipes };
