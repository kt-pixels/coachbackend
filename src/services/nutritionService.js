// backend/src/services/nutritionService.js
import axios from "axios";

const NUTRITION_API_KEY = process.env.NUTRITION_API_KEY || "your-api-key"; // Nutritionix ya Spoonacular
const NUTRITION_API_URL = "https://api.spoonacular.com/recipes/guessNutrition";

export const getNutritionInfo = async (foodName) => {
  try {
    // Spoonacular API se nutrition info fetch karo
    const response = await axios.get(`${NUTRITION_API_URL}`, {
      params: {
        apiKey: NUTRITION_API_KEY,
        title: foodName,
      },
    });

    return {
      calories: Math.round(response.data.calories.value) || 0,
      protein: Math.round(response.data.protein.value) || 0,
      carbs: Math.round(response.data.carbs.value) || 0,
      fat: Math.round(response.data.fat.value) || 0,
    };
  } catch (error) {
    console.error("Nutrition API error:", error);
    // Fallback: estimated values based on common foods
    return getEstimatedNutrition(foodName);
  }
};

// Fallback estimation if API fails
const getEstimatedNutrition = (foodName) => {
  const foodDatabase = {
    rice: { calories: 130, protein: 3, carbs: 28, fat: 0.3 },
    chicken: { calories: 165, protein: 31, carbs: 0, fat: 3.6 },
    egg: { calories: 155, protein: 13, carbs: 1.1, fat: 11 },
    bread: { calories: 265, protein: 9, carbs: 49, fat: 3.2 },
    milk: { calories: 42, protein: 3.4, carbs: 5, fat: 1 },
    banana: { calories: 89, protein: 1.1, carbs: 23, fat: 0.3 },
    apple: { calories: 52, protein: 0.3, carbs: 14, fat: 0.2 },
    dal: { calories: 116, protein: 9, carbs: 20, fat: 0.4 },
    roti: { calories: 120, protein: 3, carbs: 18, fat: 3.7 },
    paneer: { calories: 265, protein: 18, carbs: 6, fat: 20 },
    oats: { calories: 389, protein: 16.9, carbs: 66, fat: 6.9 },
    "egg white": { calories: 52, protein: 11, carbs: 0.7, fat: 0.2 },
    fish: { calories: 206, protein: 22, carbs: 0, fat: 12 },
    yogurt: { calories: 59, protein: 10, carbs: 3.6, fat: 0.4 },
    salad: { calories: 33, protein: 2.9, carbs: 5, fat: 0.5 },
    smoothie: { calories: 150, protein: 5, carbs: 30, fat: 2 },
  };

  const lowerFood = foodName.toLowerCase();

  for (const [key, value] of Object.entries(foodDatabase)) {
    if (lowerFood.includes(key)) {
      return value;
    }
  }

  // Default values if no match
  return { calories: 250, protein: 10, carbs: 30, fat: 8 };
};

export default { getNutritionInfo };
