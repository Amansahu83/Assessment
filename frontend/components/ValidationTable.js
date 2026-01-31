export default function ValidationTable({ parsedRecipes, onProcessAllergens, onReset }) {
  if (!parsedRecipes?.length) return null;

  return (
    <div className="card">
      <h2>Validate data</h2>
      <p className="card-desc">Check below, then click Process Allergens.</p>
      <table>
        <thead>
          <tr>
            <th>Recipe Name</th>
            <th>Ingredients</th>
          </tr>
        </thead>
        <tbody>
          {parsedRecipes.map((r, i) => (
            <tr key={i}>
              <td><strong>{r.recipe_name}</strong></td>
              <td>{Array.isArray(r.ingredients) ? r.ingredients.join(', ') : r.ingredients}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="button-row">
        <button className="button" onClick={onProcessAllergens}>Process Allergens</button>
        <button className="button button-secondary" onClick={onReset}>Upload New File</button>
      </div>
    </div>
  );
}
