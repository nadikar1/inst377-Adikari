const today = dayjs().format('YYYY-MM-DD');
let calorieTarget = null;
let macroChart = null;

const mealLogHeader =
  '<tr><th>Food</th><th>Calories</th><th>Serving (g)</th><th>Protein (g)</th><th>Carbs (g)</th><th>Fat (g)</th></tr>';
const resultsHeader =
  '<tr><th>Food</th><th>Calories</th><th>Serving (g)</th><th>Protein (g)</th><th>Carbs (g)</th><th>Fat (g)</th><th>Log</th></tr>';


function addFoodRow(table, food, canLog) {
  const tableRow = document.createElement('tr');
  const nameCell = document.createElement('td');
  const caloriesCell = document.createElement('td');
  const servingCell = document.createElement('td');
  const proteinCell = document.createElement('td');
  const carbsCell = document.createElement('td');
  const fatCell = document.createElement('td');

  nameCell.innerHTML = food['name'];
  caloriesCell.innerHTML = food['calories'];
  servingCell.innerHTML = food['serving_size_g'];
  proteinCell.innerHTML = food['protein_g'];
  carbsCell.innerHTML = food['carbs_g'];
  fatCell.innerHTML = food['fat_g'];

  tableRow.appendChild(nameCell);
  tableRow.appendChild(caloriesCell);
  tableRow.appendChild(servingCell);
  tableRow.appendChild(proteinCell);
  tableRow.appendChild(carbsCell);
  tableRow.appendChild(fatCell);

  if (canLog === true) {
    const buttonCell = document.createElement('td');
    const button = document.createElement('button');
    button.setAttribute('class', 'button-1');
    button.innerHTML = 'Log it';
    button.onclick = function () {
      logMeal(food);
    };

    buttonCell.appendChild(button);
    tableRow.appendChild(buttonCell);
  }

  table.appendChild(tableRow);
}

async function loadProfile() {
  await fetch('/api/profile')
  .then((response) => response.json())
  .then((responseJson) => {
    if (responseJson['age']) {
      const targets = calculateTargets(responseJson);
      calorieTarget = targets['target'];
      
      document.getElementById('calorieTarget').innerHTML = targets['target'];
      document.getElementById('profileMessage').innerHTML =
        'BMR: ' + targets['bmr'] + ' cal | TDEE: ' + targets['tdee'] + ' cal';
      } else {
        document.getElementById('profileMessage').innerHTML =
        'No profile yet. Go to the Profile page to set your target.';
      }
    });
  }

async function loadMeals() {
  await fetch('/api/meals')
  .then((response) => response.json())
  .then((responseJson) => {
    const table = document.getElementById('mealLogTable');
    table.innerHTML = mealLogHeader;
    
    let mealCount = 0;
    let totalCalories = 0;
    let totalProtein = 0;
    let totalCarbs = 0;
    let totalFat = 0;
    
    responseJson.forEach((meal) => {
      if (meal['meal_date'] === today) {
        const food = {
          name: meal['food_name'],
          calories: meal['calories'],
          serving_size_g: meal['serving_size_g'],
          protein_g: meal['protein_g'],
          carbs_g: meal['carbs_g'],
          fat_g: meal['fat_g'],
        };
        addFoodRow(table, food, false);
        
        mealCount = mealCount + 1;
        totalCalories = totalCalories + meal['calories'] * 1;
        totalProtein = totalProtein + meal['protein_g'] * 1;
        totalCarbs = totalCarbs + meal['carbs_g'] * 1;
        totalFat = totalFat + meal['fat_g'] * 1;
      }
    });

      if (mealCount === 0) {
        document.getElementById('mealLogMessage').innerHTML =
        'No meals logged today.';
      } else {
        document.getElementById('mealLogMessage').innerHTML = '';
      }
      
      updateCalorieCard(totalCalories);
      updateMacroChart(totalProtein, totalCarbs, totalFat);
    });
}

function updateCalorieCard(totalCalories) {
  document.getElementById('caloriesEaten').innerHTML = Math.floor(totalCalories);
  
  const remainingElement = document.getElementById('caloriesRemaining');
  
  if (calorieTarget === null) {
    remainingElement.innerHTML = '--';
  } else {
    const remaining = Math.floor(calorieTarget - totalCalories);
    remainingElement.innerHTML = remaining;

    if (remaining < 0) {
      remainingElement.setAttribute('class', 'over-target');
    } else {
      remainingElement.setAttribute('class', '');
    }
  }
}

function updateMacroChart(protein, carbs, fat) {
  if (macroChart == null) {
    console.log('No old chart to remove');
  } else {
    macroChart.destroy();
    macroChart = null;
  }

  if (protein + carbs + fat === 0) {
    document.getElementById('macroMessage').innerHTML =
    'Log a meal to see your macros.';
  } else {
    document.getElementById('macroMessage').innerHTML =
    'Protein ' + Math.floor(protein) + 'g | Carbs ' + Math.floor(carbs) +
    'g | Fat ' + Math.floor(fat) + 'g';
    
    const ctx = document.getElementById('macroChart');
    
    macroChart = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: ['Protein', 'Carbs', 'Fat'],
        datasets: [
          {
            data: [protein, carbs, fat],
            borderWidth: 1,
          },
        ],
      },
    });
  }
}

async function searchFood() {
  const query = document.getElementById('foodQuery').value;
  document.getElementById('searchError').innerHTML = '';
  
  await fetch('/api/food?query=' + query.replaceAll(' ', '+'))
  .then((response) => response.json())
  .then((responseJson) => {
    if (responseJson['message']) {
      document.getElementById('searchError').innerHTML = responseJson['message'];
      document.getElementById('searchResults').innerHTML = '';
    } else if (responseJson.length === 0) {
      document.getElementById('searchError').innerHTML =
      'No foods found. Try something like 1 cup rice.';
      document.getElementById('searchResults').innerHTML = '';
    } else {
      showResults('searchResults', responseJson);
    }
  })
  .catch((err) => {
    console.log(err);
    document.getElementById('searchError').innerHTML =
      'Something went wrong. Please try again.';
    });
  }

async function analyzeMeal() {
  const title = document.getElementById('mealTitle').value;
  
  const ingredients = [];
  for (let i = 1; i <= 5; i++) {
    const ingredient = document.getElementById('ingredient' + i).value;
    if (ingredient.length > 0) {
      ingredients.push(ingredient);
    }
  }

  document.getElementById('recipeError').innerHTML = '';
  document.getElementById('dietLabels').innerHTML = '';
  document.getElementById('healthLabels').innerHTML = '';
  
  await fetch('/api/recipe', {
    method: 'POST',
    body: JSON.stringify({
      title: title,
      ingredients: ingredients,
    }),
    headers: {
      'content-type': 'application/json',
    },
  })
    .then((response) => response.json())
    .then((responseJson) => {
      if (responseJson['message']) {
        document.getElementById('recipeError').innerHTML = responseJson['message'];
        document.getElementById('recipeResults').innerHTML = '';
      } else {
        showResults('recipeResults', [responseJson]);

        document.getElementById('dietLabels').innerHTML =
          'Diet labels: ' + responseJson['diet_labels'];
        document.getElementById('healthLabels').innerHTML =
          'Health labels: ' + responseJson['health_labels'];
      }
    })
    .catch((err) => {
      console.log(err);
      document.getElementById('recipeError').innerHTML =
        'Something went wrong. Please try again.';
    });
}

function showResults(tableId, foods) {
  const table = document.getElementById(tableId);
  table.innerHTML = resultsHeader;

  foods.forEach((food) => {
    addFoodRow(table, food, true);
  });
}

async function logMeal(food) {
  await fetch('/api/meal', {
    method: 'POST',
    body: JSON.stringify({
      meal_date: today,
      food_name: food['name'],
      calories: food['calories'],
      serving_size_g: food['serving_size_g'],
      protein_g: food['protein_g'],
      carbs_g: food['carbs_g'],
      fat_g: food['fat_g'],
    }),
    headers: {
      'content-type': 'application/json',
    },
  }).then((response) => response.json());

  await loadMeals();
}

async function loadHomePage() {
  await loadProfile();
  await loadMeals();
}

window.onload = loadHomePage;