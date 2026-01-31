export default function RecipeTable({ recipes, selectedIndex, onRecipeSelect }) {
  if (!recipes?.length) return <p>No recipes.</p>;

  return (
    <div>
      <div className="recipe-selector">
        {recipes.map((r, i) => (
          <button
            key={i}
            className={`recipe-button ${i === selectedIndex ? 'active' : ''}`}
            onClick={() => onRecipeSelect(i)}
          >
            {r.recipe_name}
          </button>
        ))}
      </div>
      <table>
        <thead>
          <tr>
            <th>Recipe</th>
            <th>Allergens</th>
            <th>Unrecognized</th>
          </tr>
        </thead>
        <tbody>
          {recipes.map((r, i) => (
            <tr key={i} className={i === selectedIndex ? 'selected' : ''} onClick={() => onRecipeSelect(i)}>
              <td><strong>{r.recipe_name}</strong></td>
              <td>
                {r.allergens?.length ? r.allergens.map((a, j) => <span key={j} className="allergen-badge">{a}</span>) : '—'}
              </td>
              <td className={r.unrecognized_ingredients?.length ? 'warn' : ''}>
                {r.unrecognized_ingredients?.length ? r.unrecognized_ingredients.join(', ') : '—'}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
