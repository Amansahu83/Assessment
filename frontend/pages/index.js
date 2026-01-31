import { useState } from 'react';
import axios from 'axios';
import FileUpload from '../components/FileUpload';
import ValidationTable from '../components/ValidationTable';
import RecipeTable from '../components/RecipeTable';
import AllergenDisplay from '../components/AllergenDisplay';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

export default function Home() {
  const [parsedRecipes, setParsedRecipes] = useState([]);
  const [recipes, setRecipes] = useState([]);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const clearError = () => setError(null);

  const handleUpload = async (file) => {
    clearError();
    setLoading(true);
    setParsedRecipes([]);
    setRecipes([]);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const { data } = await axios.post(`${API}/api/parse-recipes`, formData, { timeout: 15000 });
      if (data?.success) setParsedRecipes(data.recipes ?? []);
      else setError(data?.error || 'Failed to parse file.');
    } catch (err) {
      const msg = err.response?.data?.error || err.message;
      if (err.code === 'ECONNREFUSED' || msg === 'Network Error' || err.code === 'ERR_NETWORK') {
        setError(`Cannot reach backend. Start it: cd backend && node server.js (must run on ${API})`);
      } else if (err.code === 'ECONNABORTED') setError('Request timed out.');
      else setError(msg || 'Upload failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleProcessAllergens = async () => {
    if (!parsedRecipes.length) return;
    clearError();
    setLoading(true);
    try {
      const { data } = await axios.post(`${API}/api/determine-allergens`, { recipes: parsedRecipes }, { timeout: 120000 });
      if (data.success) {
        setRecipes(data.recipes || []);
        setSelectedIndex(0);
      } else setError('Failed to get allergens.');
    } catch (err) {
      const msg = err.response?.data?.error || err.message;
      if (msg === 'Network Error' || err.code === 'ERR_NETWORK' || err.code === 'ECONNREFUSED') {
        setError(`Cannot reach backend. Is it running on ${API}?`);
      } else setError(msg || 'Failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setParsedRecipes([]);
    setRecipes([]);
    setSelectedIndex(0);
    setError(null);
  };

  return (
    <div className="container">
      <h1 className="page-title">Allergen Label Displayer</h1>

      {!parsedRecipes.length && !recipes.length && !loading && (
        <FileUpload onFileUpload={handleUpload} error={error} />
      )}

      {loading && (
        <div className="card">
          <div className="loading">
            <div className="spinner" />
            <p>{recipes.length ? 'Determining allergens...' : 'Parsing file...'}</p>
          </div>
        </div>
      )}

      {parsedRecipes.length > 0 && !recipes.length && !loading && (
        <ValidationTable
          parsedRecipes={parsedRecipes}
          onProcessAllergens={handleProcessAllergens}
          onReset={handleReset}
        />
      )}

      {error && !loading && <div className="error-message">{error}</div>}

      {recipes.length > 0 && !loading && (
        <>
          <div className="card">
            <div className="card-header">
              <h2>Recipes</h2>
              <button className="button button-secondary" onClick={handleReset}>Upload New File</button>
            </div>
            <RecipeTable recipes={recipes} selectedIndex={selectedIndex} onRecipeSelect={setSelectedIndex} />
          </div>
          <div className="card">
            <AllergenDisplay recipe={recipes[selectedIndex]} />
          </div>
        </>
      )}
    </div>
  );
}
