let weightChart = null;

function showTargets(profile) {
  const targets = calculateTargets(profile);
  
  document.getElementById('bmrValue').innerHTML = targets['bmr'];
  document.getElementById('tdeeValue').innerHTML = targets['tdee'];
  document.getElementById('targetValue').innerHTML = targets['target'];
}

async function loadProfile() {
  await fetch('/api/profile')
  .then((response) => response.json())
  .then((responseJson) => {
    if (responseJson['age']) {
      document.getElementById('age').value = responseJson['age'];
      document.getElementById('sex').value = responseJson['sex'];
      document.getElementById('heightIn').value = responseJson['height_in'];
      document.getElementById('weightLb').value = responseJson['weight_lb'];
      document.getElementById('activityLevel').value =
      responseJson['activity_level'];
      showTargets(responseJson);
    }
  });
}

async function saveProfile() {
  const profile = {
    age: document.getElementById('age').value,
    sex: document.getElementById('sex').value,
    height_in: document.getElementById('heightIn').value,
    weight_lb: document.getElementById('weightLb').value,
    activity_level: document.getElementById('activityLevel').value,
  };

  await fetch('/api/profile', {
    method: 'POST',
    body: JSON.stringify(profile),
    headers: {
      'content-type': 'application/json',
    },
  })
  .then((response) => response.json())
  .then((responseJson) => {
    if (responseJson['message']) {
      document.getElementById('profileStatus').innerHTML =
      responseJson['message'];
    } else {
      document.getElementById('profileStatus').innerHTML = 'Profile saved!';
      showTargets(profile);
    }
  });
}

async function saveWeighIn() {
  await fetch('/api/weighin', {
    method: 'POST',
    body: JSON.stringify({
      weigh_date: document.getElementById('weighDate').value,
      weight_lb: document.getElementById('weighWeight').value,
    }),
    headers: {
      'content-type': 'application/json',
    },
  })
  .then((response) => response.json())
  .then((responseJson) => {
    if (responseJson['message']) {
      document.getElementById('weighStatus').innerHTML =
      responseJson['message'];
    } else {
      document.getElementById('weighStatus').innerHTML = 'Weigh-in saved!';
      document.getElementById('weighWeight').value = '';
    }
  });
  await loadWeighIns();
}

async function loadWeighIns() {
  await fetch('/api/weighins')
  .then((response) => response.json())
  .then((responseJson) => {
    if (responseJson.length === 0) {
      return;
    }
    
    document.getElementById('chartMessage').innerHTML =
    'Your weight compared with losing 1 lb at every weigh-in.';
    
    const labels = [];
    const actualWeights = [];
    const predictedWeights = [];
    const firstWeight = responseJson[0]['weight_lb'] * 1;
    
    for (let i = 0; i < responseJson.length; i++) {
      labels.push(dayjs(responseJson[i]['weigh_date']).format('MM/DD/YYYY'));
      actualWeights.push(responseJson[i]['weight_lb'] * 1);
      predictedWeights.push(firstWeight - i);
    }
    
    const ctx = document.getElementById('weightChart');
    if (weightChart == null) {
      console.log('No old chart to remove');
    } else {
      weightChart.destroy();
    }
    
    weightChart = new Chart(ctx, {
      type: 'line',
      data: {
        labels: labels,
        datasets: [
          {
            label: 'Actual weight (lbs)',
            data: actualWeights,
            borderWidth: 2,
          },
          {
            label: 'Predicted weight (lbs)',
            data: predictedWeights,
            borderWidth: 1,
          },
        ],
      },
    });
  });
}

async function loadProfilePage() {
  document.getElementById('weighDate').value = dayjs().format('YYYY-MM-DD');
  await loadProfile();
  await loadWeighIns();
}

window.onload = loadProfilePage;