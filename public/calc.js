function calculateTargets(profile) {
    const weightKg = profile['weight_lb'] * 0.453592;
    const heightCm = profile['height_in'] * 2.54;
    const age = profile['age'];
    
    let bmr = 10 * weightKg + 6.25 * heightCm - 5 * age;
    
    if (profile['sex'] === 'male') {
        bmr = bmr + 5;
    } else {
        bmr = bmr - 161;
    }
    
    const tdee = bmr * profile['activity_level'];
    const target = tdee - 500;
    
    return {
        bmr: Math.floor(bmr),
        tdee: Math.floor(tdee),
        target: Math.floor(target),
    };
}