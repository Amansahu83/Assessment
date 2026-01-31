require('dotenv').config();
const express = require('express');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { processRecipes, parseRecipesOnly, determineAllergensForRecipes } = require('./services/recipeProcessor');
const { getAllergensForIngredient } = require('./services/allergenService');

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors()); // allow all origins (fixes Network Error when frontend/backend on different hosts)
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = './uploads';
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (req, file, cb) => cb(null, Date.now() + '-' + file.originalname)
});

const upload = multer({
  storage,
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, ['.xlsx', '.xls'].includes(ext) ? true : new Error('Only .xlsx, .xls allowed'));
  },
  limits: { fileSize: 10 * 1024 * 1024 }
});

app.post('/api/parse-recipes', upload.single('file'), (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
    const recipes = parseRecipesOnly(req.file.path);
    if (fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
    res.json({ success: true, recipes });
  } catch (err) {
    if (req.file?.path && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/determine-allergens', (req, res) => {
  const parsed = req.body?.recipes;
  if (!Array.isArray(parsed)) return res.status(400).json({ error: 'recipes array required' });
  determineAllergensForRecipes(parsed)
    .then(recipes => res.json({ success: true, recipes }))
    .catch(err => res.status(500).json({ success: false, error: err.message }));
});

app.post('/api/process-recipes', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
    req.setTimeout(120000);
    const results = await processRecipes(req.file.path);
    if (fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
    res.json({ success: true, recipes: results });
  } catch (err) {
    if (req.file?.path && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
    res.status(500).json({ success: false, error: err.message });
  }
});

app.get('/api/allergen/:ingredient', async (req, res) => {
  try {
    const result = await getAllergensForIngredient(req.params.ingredient);
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.use((err, req, res, next) => {
  if (err.code === 'LIMIT_FILE_SIZE') return res.status(400).json({ error: 'File too large (max 10MB)' });
  res.status(500).json({ error: err.message || 'Server error' });
});

app.listen(PORT, () => console.log('Server on http://localhost:' + PORT));
