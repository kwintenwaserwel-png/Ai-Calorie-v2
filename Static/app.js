// Elements
const foodInput = document.getElementById("food-input");
const portionInput = document.getElementById("portion-input");
const addBtn = document.getElementById("add-btn");
const logList = document.getElementById("log");
const caloriesDisplay = document.getElementById("calories");
const photoBtn = document.getElementById("photo-btn");
const photoInput = document.getElementById("photo-input");
const setBtn = document.getElementById("set-btn");

// Local user ID
const userId = "user123";

// Simple food calories per 100g/ml database
const foodDatabase = {
  "Apple": 52,
  "Banana": 96,
  "Oat Milk": 43,
  "Whole Milk": 61,
  "Coconut Milk": 230
};

// Calculate max daily calories (Mifflin-St Jeor)
function calculateMaxCalories(settings) {
  let { age, height, weight, gender, activity } = settings;
  let bmr = 10 * weight + 6.25 * height - 5 * age + (gender === "male" ? 5 : -161);
  return Math.round(bmr * activity);
}

// Load meals and update calories
async function loadMeals() {
  const res = await fetch(`/history/${userId}`);
  const data = await res.json();

  let totalCalories = 0;
  logList.innerHTML = "";
  data.history.forEach(meal => {
    totalCalories += meal.calories;
    const li = document.createElement("li");
    li.textContent = `${meal.food} - ${meal.grams}g - ${meal.calories} kcal`;
    logList.appendChild(li);
  });

  const savedSettings = JSON.parse(localStorage.getItem("userSettings"));
  let maxCalories = savedSettings ? calculateMaxCalories(savedSettings) : 0;
  caloriesDisplay.textContent = `${totalCalories} / ${maxCalories} kcal`;
}

// Add food manually
addBtn.addEventListener("click", async () => {
  const foodName = foodInput.value.trim();
  const grams = parseFloat(portionInput.value);

  if (!foodName || !grams) return alert("Fill all fields");

  // Use database if exists
  const caloriesPer100 = foodDatabase[foodName] || 50; // default fallback
  const calories = Math.round((caloriesPer100 * grams) / 100);

  const formData = new FormData();
  formData.append("user_id", userId);
  formData.append("food", foodName);
  formData.append("grams", grams);
  formData.append("calories", calories);

  await fetch("/save_meal", { method: "POST", body: formData });

  foodInput.value = "";
  portionInput.value = "";

  loadMeals();
});

// Take photo
photoBtn.addEventListener("click", () => photoInput.click());
photoInput.addEventListener("change", async () => {
  if (!photoInput.files.length) return;
  const file = photoInput.files[0];
  const formData = new FormData();
  formData.append("file", file);

  const res = await fetch("/analyze", { method: "POST", body: formData });
  const data = await res.json();

  // Automatically save detected food
  const formDataMeal = new FormData();
  formDataMeal.append("user_id", userId);
  formDataMeal.append("food", data.food);
  formDataMeal.append("grams", 100); // default
  formDataMeal.append("calories", data.calories);
  await fetch("/save_meal", { method: "POST", body: formDataMeal });

  loadMeals();
});

// Save user settings
setBtn.addEventListener("click", () => {
  const age = parseInt(document.getElementById("age").value);
  const height = parseInt(document.getElementById("height").value);
  const weight = parseInt(document.getElementById("weight").value);
  const gender = document.getElementById("gender").value;
  const activity = parseFloat(document.getElementById("activity").value);

  if (!age || !height || !weight || !gender || !activity)
    return alert("Please fill all fields");

  const settings = { age, height, weight, gender, activity };
  localStorage.setItem("userSettings", JSON.stringify(settings));
  alert("Settings saved!");
  loadMeals();
});

// Load settings on start
window.addEventListener("load", () => {
  const saved = JSON.parse(localStorage.getItem("userSettings"));
  if (saved) {
    document.getElementById("age").value = saved.age;
    document.getElementById("height").value = saved.height;
    document.getElementById("weight").value = saved.weight;
    document.getElementById("gender").value = saved.gender;
    document.getElementById("activity").value = saved.activity;
  }
  loadMeals();
});
