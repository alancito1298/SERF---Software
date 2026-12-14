// Los 14 alérgenos de declaración obligatoria en la UE (Reglamento (UE) 1169/2011, anexo II).
// Se usa esta lista como base común; en otros países, el local debe comprobar su normativa local.
const ALLERGEN_KEYS = ['gluten', 'crustaceans', 'eggs', 'fish', 'peanuts', 'soy', 'milk', 'nuts', 'celery', 'mustard', 'sesame', 'sulphites', 'lupin', 'molluscs'];
const ALLERGEN_NAMES = {
  es: { gluten:'Gluten (cereales)', crustaceans:'Crustáceos', eggs:'Huevo', fish:'Pescado', peanuts:'Cacahuetes', soy:'Soja', milk:'Leche y lácteos', nuts:'Frutos de cáscara', celery:'Apio', mustard:'Mostaza', sesame:'Sésamo', sulphites:'Sulfitos', lupin:'Altramuces', molluscs:'Moluscos' },
  en: { gluten:'Gluten (cereals)', crustaceans:'Crustaceans', eggs:'Egg', fish:'Fish', peanuts:'Peanuts', soy:'Soy', milk:'Milk', nuts:'Tree nuts', celery:'Celery', mustard:'Mustard', sesame:'Sesame', sulphites:'Sulphites', lupin:'Lupin', molluscs:'Molluscs' },
  it: { gluten:'Glutine (cereali)', crustaceans:'Crostacei', eggs:'Uova', fish:'Pesce', peanuts:'Arachidi', soy:'Soia', milk:'Latte', nuts:'Frutta a guscio', celery:'Sedano', mustard:'Senape', sesame:'Sesamo', sulphites:'Solfiti', lupin:'Lupini', molluscs:'Molluschi' },
  fr: { gluten:'Gluten (céréales)', crustaceans:'Crustacés', eggs:'Œufs', fish:'Poissons', peanuts:'Arachides', soy:'Soja', milk:'Lait', nuts:'Fruits à coque', celery:'Céleri', mustard:'Moutarde', sesame:'Sésame', sulphites:'Sulfites', lupin:'Lupin', molluscs:'Mollusques' },
  de: { gluten:'Gluten (Getreide)', crustaceans:'Krebstiere', eggs:'Eier', fish:'Fisch', peanuts:'Erdnüsse', soy:'Soja', milk:'Milch', nuts:'Schalenfrüchte (Nüsse)', celery:'Sellerie', mustard:'Senf', sesame:'Sesam', sulphites:'Sulfite', lupin:'Lupinen', molluscs:'Weichtiere' },
  gl: { gluten:'Gluten (cereais)', crustaceans:'Crustáceos', eggs:'Ovo', fish:'Peixe', peanuts:'Cacahuetes', soy:'Soia', milk:'Leite e lácteos', nuts:'Froitos de casca', celery:'Apio', mustard:'Mostaza', sesame:'Sésamo', sulphites:'Sulfitos', lupin:'Tremoços', molluscs:'Moluscos' }
};
const allergenName = (k, l) => ((ALLERGEN_NAMES[l] || ALLERGEN_NAMES.en)[k]) || k;
