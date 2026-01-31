export default function AllergenDisplay({ recipe }) {
  if (!recipe) return <p>No recipe selected.</p>;

  const { recipe_name, ingredients, allergens, flagged_ingredients, unrecognized_ingredients } = recipe;
  const list = ingredients?.length ? ingredients : [...Object.keys(flagged_ingredients || {}), ...(unrecognized_ingredients || [])];

  return (
    <div>
      <h2>{recipe_name}</h2>
      <div className="divider" />

      <div className="section">
        <div className="section-title">Ingredients</div>
        {list.length ? (
        <ul className="ingredient-list">
          {list.map((ing, i) => (
            <li key={i}>
              {ing}
              {flagged_ingredients?.[ing]?.length > 0 && (
                <> {flagged_ingredients[ing].map((a, j) => <span key={j} className="allergen-badge small">{a}</span>)}</>
              )}
            </li>
          ))}
        </ul>
        ) : (
        <p className="muted">No ingredients.</p>
        )}
      </div>

      <div className="section">
        <div className="section-title">Allergens</div>
        <p>{allergens?.length ? allergens.map((a, i) => <span key={i} className="allergen-badge">{a}</span>) : 'None detected.'}</p>
      </div>

      {unrecognized_ingredients?.length > 0 && (
        <div className="section">
          <div className="section-title">Unrecognized</div>
          <ul className="ingredient-list warn">{unrecognized_ingredients.map((ing, i) => <li key={i}>{ing}</li>)}</ul>
        </div>
      )}
    </div>
  );
}
