# Allergen Label Generator

Upload an Excel file with recipes (recipe name + ingredients per row). The app parses it, shows you the data to check, then runs allergen lookup using the **Open Food Facts API** and displays results. Frontend is Next.js, backend is Express.

## Run it

You need Node 16+.

**Backend**
```bash
cd backend
npm install
npm start
```
Runs on port 3001.

**Frontend** (separate terminal)
```bash
cd frontend
npm install
npm run dev
```
Then open http://localhost:3000. Click "Upload Excel File", pick your file.

## Excel format

Two columns (names can vary): recipe name and ingredients. If you have one row per ingredient (same recipe name repeated), that’s fine – rows are grouped by recipe name.

Example:

| Recipe Name   | Ingredients                    |
|---------------|--------------------------------|
| Margherita    | Dough                          |
| Margherita    | Tomato Sauce                   |
| Margherita    | Mozzarella Cheese              |
| Margherita    | Basil                          |

Or one row per recipe with comma-separated ingredients. Accepted extensions: .xlsx, .xls. Max 10MB.

## Flow

1. Upload → backend parses the file and returns recipe names + ingredients (no API calls yet).
2. You see a table: recipe name and ingredients. If it looks good, click "Process Allergens".
3. Backend fetches allergen data from the **Open Food Facts API** (search endpoint). For each recipe, **all ingredients** are looked up in parallel with a **60 second** total timeout per recipe.
4. You get a table of recipes with allergens and unrecognized ingredients, and a detail view per recipe.

## API

- `POST /api/parse-recipes` – body: multipart file. Returns `{ success, recipes: [{ recipe_name, ingredients }] }`.
- `POST /api/determine-allergens` – body: `{ recipes: [{ recipe_name, ingredients }] }`. Returns `{ success, recipes }` with allergens, flagged_ingredients, unrecognized_ingredients.
- `GET /api/allergen/:ingredient` – single-ingredient lookup (for testing).

**Allergen data** comes only from the [Open Food Facts](https://world.openfoodfacts.org/) API:

- **Endpoint:** `GET https://world.openfoodfacts.org/cgi/search.pl?search_terms={ingredient}&search_simple=1&page_size=1&json=1`
- **Response:** We read `allergens_tags`, `allergens`, and `traces_tags` from the first product in the search results.
- **Per recipe:** All ingredients are looked up in parallel, with a 5 second total timeout per recipe.

Backend uses `xlsx` for Excel and `axios` for the Open Food Facts API. No local allergen fallback.

## Env (optional)

**Backend** – `.env` in `backend/`:
- `PORT` – default 3001
- `FRONTEND_URL` – for CORS, default http://localhost:3000

**Frontend** – `.env.local` in `frontend/`:
- `NEXT_PUBLIC_API_URL` – default http://localhost:3001

## If something breaks

- Backend not starting: something else might be on 3001; change `PORT` or kill that process.
- Frontend “can’t connect”: start backend first and leave it running.
- Wrong or empty data: check that the Excel has two columns and the first row is headers.

That’s it.
