const express = require('express');
const bodyParser = require('body-parser');
const supabaseClient = require('@supabase/supabase-js');
const dotenv = require('dotenv');

const app = express();
const port = 3000;
dotenv.config();

app.use(bodyParser.json());
app.use(express.static(__dirname + '/public'));

// Initialize Supabase Client
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_KEY;
const supabase = supabaseClient.createClient(supabaseUrl, supabaseKey);

app.get('/', (req, res) => {
  res.sendFile('public/index.html', { root: __dirname });
});

app.get('/api/food', async (req, res) => {
  console.log('Attempting to search for food');

  const query = req.query.query;

  if (!query) {
    res.statusCode = 400;
    res.json({ message: 'Please type in a food to search for' });
    return;
  }

  try {
    const response = await fetch(
      `https://api.calorieninjas.com/v1/nutrition?query=${query.replaceAll(' ', '+')}`,
      {
        headers: { 'X-Api-Key': process.env.CALORIENINJAS_KEY },
      },
    );

    if (response.status >= 400) {
      console.log(`CalorieNinjas Status: ${response.status}`);
      res.statusCode = 500;
      res.json({ message: 'An error occurred when searching for your food' });
      return;
    }

    const responseJson = await response.json();

    const foods = [];

    responseJson.items.forEach((item) => {
      foods.push({
        name: item.name,
        calories: item.calories,
        serving_size_g: item.serving_size_g,
        protein_g: item.protein_g,
        carbs_g: item.carbohydrates_total_g,
        fat_g: item.fat_total_g,
      });
    });

    res.json(foods);
  } catch (err) {
    console.log(`Error: ${err.message}`);
    res.statusCode = 500;
    res.json({ message: 'An error occurred when searching for your food' });
  }
});

app.post('/api/recipe', async (req, res) => {
  console.log('Attempting to analyze a meal');

  const title = req.body.title;
  const ingredients = req.body.ingredients;

  if (!title) {
    res.statusCode = 400;
    res.json({ message: 'Please enter a meal name' });
    return;
  }

  if (ingredients.length == 0) {
    res.statusCode = 400;
    res.json({ message: 'Please enter at least one ingredient' });
    return;
  }

  try {
    const response = await fetch(
      `https://api.edamam.com/api/nutrition-details?app_id=${process.env.EDAMAM_APP_ID}&app_key=${process.env.EDAMAM_APP_KEY}`,
      {
        method: 'POST',
        headers: { 'Content-type': 'application/json' },
        body: JSON.stringify({ title: title, ingr: ingredients }),
      },
    );

    if (response.status >= 400) {
      console.log(`Edamam Status: ${response.status}`);
      res.statusCode = 500;
      res.json({
        message: 'Could not analyze that meal. Try a quantity with each ingredient, like 1 cup rice',
      });
      return;
    }

    const responseJson = await response.json();

    let calories = 0;
    let protein = 0;
    let carbs = 0;
    let fat = 0;
    let totalWeight = 0;

    responseJson.ingredients.forEach((ingredient) => {
      if (ingredient.parsed && ingredient.parsed.length > 0) {
        const parsed = ingredient.parsed[0];
        const nutrients = parsed.nutrients;

        if (nutrients.ENERC_KCAL) {
          calories += nutrients.ENERC_KCAL.quantity;
        }
        if (nutrients.PROCNT) {
          protein += nutrients.PROCNT.quantity;
        }
        if (nutrients.CHOCDF) {
          carbs += nutrients.CHOCDF.quantity;
        }
        if (nutrients.FAT) {
          fat += nutrients.FAT.quantity;
        }
        if (parsed.weight) {
          totalWeight += parsed.weight;
        }
      }
    });

    res.json({
      name: title,
      calories: Math.floor(calories),
      serving_size_g: Math.floor(totalWeight),
      protein_g: Math.floor(protein),
      carbs_g: Math.floor(carbs),
      fat_g: Math.floor(fat),
      diet_labels: responseJson.dietLabels,
      health_labels: responseJson.healthLabels,
    });
  } catch (err) {
    console.log(`Error: ${err.message}`);
    res.statusCode = 500;
    res.json({ message: 'An error occurred when analyzing your meal' });
  }
});

app.get('/api/meals', async (req, res) => {
  console.log('Attempting to get all Meals');

  const { data, error } = await supabase.from('meal_log').select();

  if (error) {
    console.log(`Error: ${JSON.stringify(error)}`);
    res.statusCode = 500;
    res.json({
      message: 'An error occurred when attempting to retrieve your data',
    });
  } else {
    console.log(`Recieved Data: ${JSON.stringify(data)}`);
    res.json(data);
  }
});

app.post('/api/meal', async (req, res) => {
  console.log('Attempting to add Meal');
  console.log(`Request: ${JSON.stringify(req.body)}`);

  const mealDate = req.body.meal_date;
  const foodName = req.body.food_name;
  const calories = req.body.calories;
  const servingSize = req.body.serving_size_g;
  const protein = req.body.protein_g;
  const carbs = req.body.carbs_g;
  const fat = req.body.fat_g;

  const { data, error } = await supabase
    .from('meal_log')
    .insert([
      {
        meal_date: mealDate,
        food_name: foodName,
        calories: calories,
        serving_size_g: servingSize,
        protein_g: protein,
        carbs_g: carbs,
        fat_g: fat,
      },
    ])
    .select();

  if (error) {
    console.log(`Error: ${JSON.stringify(error)}`);
    res.statusCode = 500;
    res.json({
      message: 'An error occurred when attempting to save your data',
    });
  } else {
    console.log(`Saved Data: ${JSON.stringify(data)}`);
    res.json(data);
  }
});

app.get('/api/profile', async (req, res) => {
  console.log('Attempting to get Profile');

  const { data, error } = await supabase.from('profile').select();

  if (error) {
    console.log(`Error: ${JSON.stringify(error)}`);
    res.statusCode = 500;
    res.json({
      message: 'An error occurred when attempting to retrieve your data',
    });
  } else {
    console.log(`Recieved Data: ${JSON.stringify(data)}`);

    if (data.length === 0) {
      res.json({});
    } else {
      let newest = data[0];

      for (let i = 0; i < data.length; i++) {
        if (data[i]['id'] > newest['id']) {
          newest = data[i];
        }
      }

      res.json(newest);
    }
  }
});

app.post('/api/profile', async (req, res) => {
  console.log('Attempting to save Profile');
  console.log(`Request: ${JSON.stringify(req.body)}`);

  const age = req.body.age;
  const sex = req.body.sex;
  const heightIn = req.body.height_in;
  const weightLb = req.body.weight_lb;
  const activityLevel = req.body.activity_level;

  const { data, error } = await supabase
    .from('profile')
    .insert([
      {
        age: age,
        sex: sex,
        height_in: heightIn,
        weight_lb: weightLb,
        activity_level: activityLevel,
      },
    ])
    .select();

  if (error) {
    console.log(`Error: ${JSON.stringify(error)}`);
    res.statusCode = 500;
    res.json({
      message: 'An error occurred when attempting to save your data',
    });
  } else {
    console.log(`Saved Data: ${JSON.stringify(data)}`);
    res.json(data);
  }
});

app.get('/api/weighins', async (req, res) => {
  console.log('Attempting to get all Weigh-ins');

  const { data, error } = await supabase.from('weigh_in').select();

  if (error) {
    console.log(`Error: ${JSON.stringify(error)}`);
    res.statusCode = 500;
    res.json({
      message: 'An error occurred when attempting to retrieve your data',
    });
  } else {
    console.log(`Recieved Data: ${JSON.stringify(data)}`);
    res.json(data);
  }
});

app.post('/api/weighin', async (req, res) => {
  console.log('Attempting to add Weigh-in');
  console.log(`Request: ${JSON.stringify(req.body)}`);

  const weighDate = req.body.weigh_date;
  const weightLb = req.body.weight_lb;

  const { data, error } = await supabase
    .from('weigh_in')
    .insert([
      {
        weigh_date: weighDate,
        weight_lb: weightLb,
      },
    ])
    .select();

  if (error) {
    console.log(`Error: ${JSON.stringify(error)}`);
    res.statusCode = 500;
    res.json({
      message: 'An error occurred when attempting to save your data',
    });
  } else {
    console.log(`Saved Data: ${JSON.stringify(data)}`);
    res.json(data);
  }
});

app.listen(port, () => {
  console.log(`App is available on port: ${port}`);
});