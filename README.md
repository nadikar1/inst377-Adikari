# NourishMe

NourishMe is a website that helps you lose weight by eating fewer calories than you burn. You enter your age, sex, height, weight and how active you are. The site works out how many calories you burn in a day and gives you a daily calorie goal. You can search for foods, check the nutrition of a whole meal, log what you ate, and see your weight on a chart.

## Target browsers

NourishMe is made for computers. It works best on the newest Chrome, Firefox, Edge and Safari. It will open on iOS and Android phones, but it does not fit small screens as well.

## Developer Manual

The Developer Manual is below. It is also in [docs/developer-manual.md](docs/developer-manual.md).
This manual is for developers who will keep working on NourishMe.

### Install

1. Install [Node.js](https://nodejs.org).
2. Download the project and go into the folder:

```
git clone https://github.com/nadikar1/inst377-Adikari.git
cd inst377-Adikari
```

3. Install the packages:

```
npm install
```

4. Make a file called `.env` in the main folder and fill it in. Do not upload this file to GitHub.

```
SUPABASE_URL=
SUPABASE_KEY=
CALORIENINJAS_KEY=
EDAMAM_APP_ID=
EDAMAM_APP_KEY=
```

5. In Supabase, make three tables.

```sql
create table profile (
  id bigint generated always as identity primary key,
  age int,
  sex text,
  height_in numeric,
  weight_lb numeric,
  activity_level numeric
);

create table meal_log (
  id bigint generated always as identity primary key,
  meal_date date,
  food_name text,
  calories numeric,
  serving_size_g numeric,
  protein_g numeric,
  carbs_g numeric,
  fat_g numeric
);

create table weigh_in (
  id bigint generated always as identity primary key,
  weigh_date date,
  weight_lb numeric
);

grant usage on schema public to service_role;
grant select, insert on table public.profile to service_role;
grant select, insert on table public.meal_log to service_role;
grant select, insert on table public.weigh_in to service_role;
grant usage, select on all sequences in schema public to service_role;
```

Use the Supabase service_role key as `SUPABASE_KEY`. Keep it in `.env`.

### Run the application

On your computer, run this and go to http://localhost:3000:

```
npm start
```

On Vercel:

1. Put the project in your own public GitHub repo.
2. In Vercel, click Add New Project and pick the repo.
3. Add the 5 variables from `.env` under Environment Variables.
4. Click Deploy.

### Tests

1. On the Profile page, save a profile (30, female, 65 in, 150 lb, moderately active). You should get BMR 1401, TDEE 2171 and a target of 1671.
2. Add a weigh-in. The chart should show it.
3. On the Home page, search `1 cup rice` and click Log it. The meal log should update.
4. In Analyze a Full Meal, add a name and an ingredient. The totals should show up.

### API

All endpoints are in `index.js`. The website only calls these, so the API keys stay on the server.

- **GET `/`**: shows the Home page.
- **GET `/api/food?query=1 cup rice`**: looks up a food on CalorieNinjas.
- **POST `/api/recipe`**: sends a meal name and ingredients to Edamam and gets the totals.
- **GET `/api/meals`**: gets all meals from the database.
- **POST `/api/meal`**: saves a meal in the database.
- **GET `/api/profile`**: gets the newest profile from the database.
- **POST `/api/profile`**: saves a profile in the database.
- **GET `/api/weighins`**: gets all weigh-ins from the database.
- **POST `/api/weighin`**: saves a weigh-in in the database.

If something goes wrong, the server sends back a message with a status of 400 or 500.

### Known bugs

- Enter weigh-ins in date order, or the chart will look wrong.
- It loads every meal and only shows today's, so it could get slow with a lot of data.
- There are no logins, so everyone shares one profile and one meal log.
- You cannot edit or delete a meal or weigh-in after saving it.
- Some CalorieNinjas plans send words instead of numbers for calories and protein. Then the search shows words and the meal cannot be logged.
- It does not fit phone screens well.

### Road-map for future development

- Add logins so each person has their own data.
- Add buttons to edit and delete meals and weigh-ins.
- Make the pages fit phones.
- Let people pick a past date in the meal log.