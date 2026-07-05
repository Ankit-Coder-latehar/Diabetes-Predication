// API Base URL config (can adapt if backend is deployed elsewhere)
const API_BASE_URL = 'http://127.0.0.1:8000';

// DOM Elements
const predictionForm = document.getElementById('prediction-form');
const submitBtn = document.getElementById('submit-btn');
const btnSpinner = submitBtn.querySelector('.btn-spinner');
const btnArrow = submitBtn.querySelector('.btn-arrow');
const formCard = document.getElementById('form-card');
const resultsCard = document.getElementById('results-card');
const backToFormBtn = document.getElementById('back-to-form');

// BMI Modal Elements
const bmiModal = document.getElementById('bmi-modal');
const openBmiModalBtn = document.getElementById('open-bmi-modal');
const closeBmiModalBtn = document.getElementById('close-bmi-modal');
const bmiWeightInput = document.getElementById('bmi-weight');
const bmiHeightInput = document.getElementById('bmi-height');
const bmiPreviewBox = document.getElementById('bmi-preview');
const bmiCalcVal = document.getElementById('bmi-calc-val');
const bmiCalcClass = document.getElementById('bmi-calc-class');
const applyBmiBtn = document.getElementById('apply-bmi');
const bmiFormInput = document.getElementById('BMI');

// Results Elements
const probabilityGaugeFill = document.getElementById('probability-gauge-fill');
const probabilityValText = document.getElementById('probability-val');
const predictionBadge = document.getElementById('prediction-badge');
const predictionDesc = document.getElementById('prediction-desc');
const statusBox = document.getElementById('status-box');
const factorsGrid = document.getElementById('factors-grid');
const recommendationsBox = document.getElementById('recommendations-box');

// Toast Notification Handler
function showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    
    let iconClass = 'fa-circle-info';
    if (type === 'success') iconClass = 'fa-circle-check';
    if (type === 'error') iconClass = 'fa-circle-xmark';
    
    toast.innerHTML = `
        <i class="fa-solid ${iconClass}"></i>
        <div class="toast-message">${message}</div>
    `;
    
    container.appendChild(toast);
    
    // Animate in
    setTimeout(() => toast.classList.add('show'), 50);
    
    // Auto remove
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 400);
    }, 4000);
}

// BMI Calculation logic
function updateBmiPreview() {
    const weight = parseFloat(bmiWeightInput.value);
    const height = parseFloat(bmiHeightInput.value);
    
    if (weight > 0 && height > 0) {
        const heightMeters = height / 100;
        const bmi = weight / (heightMeters * heightMeters);
        const bmiFixed = bmi.toFixed(1);
        
        let classification = 'Normal';
        if (bmi < 18.5) classification = 'Underweight';
        else if (bmi >= 25 && bmi < 30) classification = 'Overweight';
        else if (bmi >= 30) classification = 'Obese';
        
        bmiCalcVal.innerText = bmiFixed;
        bmiCalcClass.innerText = classification;
        bmiPreviewBox.style.display = 'block';
    } else {
        bmiPreviewBox.style.display = 'none';
    }
}

// Event Listeners for BMI modal
openBmiModalBtn.addEventListener('click', () => {
    bmiModal.classList.add('active');
    bmiWeightInput.value = '';
    bmiHeightInput.value = '';
    bmiPreviewBox.style.display = 'none';
});

closeBmiModalBtn.addEventListener('click', () => bmiModal.classList.remove('active'));
bmiModal.addEventListener('click', (e) => {
    if (e.target === bmiModal) bmiModal.classList.remove('active');
});

bmiWeightInput.addEventListener('input', updateBmiPreview);
bmiHeightInput.addEventListener('input', updateBmiPreview);

applyBmiBtn.addEventListener('click', () => {
    const weight = parseFloat(bmiWeightInput.value);
    const height = parseFloat(bmiHeightInput.value);
    if (weight > 0 && height > 0) {
        const heightMeters = height / 100;
        const bmi = (weight / (heightMeters * heightMeters)).toFixed(1);
        bmiFormInput.value = bmi;
        bmiModal.classList.remove('active');
        showToast(`BMI of ${bmi} successfully applied!`, 'success');
    } else {
        showToast('Please enter valid weight and height measurements.', 'error');
    }
});

// Form Reset / Back Transition
backToFormBtn.addEventListener('click', () => {
    resultsCard.classList.add('hidden');
    setTimeout(() => {
        formCard.classList.remove('hidden');
    }, 300);
});

// Handle Submission & Predict
predictionForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    // Toggle Loading
    submitBtn.disabled = true;
    btnSpinner.style.display = 'inline-block';
    btnArrow.style.display = 'none';
    
    // Prepare Data payload
    const formData = new FormData(predictionForm);
    const payload = {
        Pregnancies: parseInt(formData.get('Pregnancies')),
        Glucose: parseFloat(formData.get('Glucose')),
        BloodPressure: parseFloat(formData.get('BloodPressure')),
        SkinThickness: parseFloat(formData.get('SkinThickness')),
        Insulin: parseFloat(formData.get('Insulin')),
        BMI: parseFloat(formData.get('BMI')),
        DiabetesPedigreeFunction: parseFloat(formData.get('DiabetesPedigreeFunction')),
        Age: parseInt(formData.get('Age'))
    };
    
    try {
        const response = await fetch(`${API_BASE_URL}/predict`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
        
        if (!response.ok) {
            throw new Error(`HTTP Server Error: ${response.status}`);
        }
        
        const data = await response.json();
        
        // Populate and Transition
        displayResults(data, payload);
        
        formCard.classList.add('hidden');
        setTimeout(() => {
            resultsCard.classList.remove('hidden');
        }, 300);
        
        showToast('Risk analysis generated successfully.', 'success');
        
    } catch (err) {
        console.error(err);
        showToast(`Failed to fetch prediction: ${err.message}. Ensure backend is running.`, 'error');
    } finally {
        submitBtn.disabled = false;
        btnSpinner.style.display = 'none';
        btnArrow.style.display = 'inline-block';
    }
});

// Display Prediction Results
function displayResults(data, inputs) {
    const probability = data.probability; // Float between 0 and 1
    const prediction = data.prediction; // 0 or 1
    
    const percentage = Math.round(probability * 100);
    probabilityValText.innerText = `${percentage}%`;
    
    // Animate Gauge Ring (Circumference of r=85 is 2 * PI * 85 = 534)
    const dashOffset = 534 - (percentage / 100) * 534;
    
    // Clean classes
    probabilityGaugeFill.classList.remove('low-risk', 'high-risk');
    predictionBadge.className = 'status-badge';
    
    setTimeout(() => {
        probabilityGaugeFill.style.strokeDashoffset = dashOffset;
    }, 100);
    
    // Evaluate status thresholds
    if (prediction === 1) {
        probabilityGaugeFill.classList.add('high-risk');
        predictionBadge.classList.add('high-risk');
        predictionBadge.innerText = 'High Risk Detected';
        predictionDesc.innerText = 'The system predicts a elevated risk of diabetes. Comprehensive lifestyle interventions and clinical advice are recommended.';
    } else {
        probabilityGaugeFill.classList.add('low-risk');
        predictionBadge.classList.add('low-risk');
        predictionBadge.innerText = 'Low Risk Detected';
        predictionDesc.innerText = 'The system predicts a low likelihood of diabetes based on these metrics. Continue maintaining healthy habits.';
    }
    
    // Draw Contributing Factors Grid
    drawFactors(inputs);
    
    // Draw Recommendations
    drawRecommendations(prediction, inputs);
}

// General threshold ranges for visual color guides
function drawFactors(inputs) {
    factorsGrid.innerHTML = '';
    
    const metrics = [
        { name: 'Glucose', val: inputs.Glucose, icon: 'fa-droplet', unit: 'mg/dL', 
          ranges: { normal: 140, elevated: 199 } },
        { name: 'Blood Pressure', val: inputs.BloodPressure, icon: 'fa-stethoscope', unit: 'mmHg',
          ranges: { normal: 80, elevated: 89 } },
        { name: 'BMI', val: inputs.BMI, icon: 'fa-weight-scale', unit: 'kg/m²',
          ranges: { normal: 24.9, elevated: 29.9 } },
        { name: 'Insulin', val: inputs.Insulin, icon: 'fa-syringe', unit: 'mu U/ml',
          ranges: { normal: 100, elevated: 200 } },
        { name: 'Pedigree Fn', val: inputs.DiabetesPedigreeFunction, icon: 'fa-dna', unit: '',
          ranges: { normal: 0.5, elevated: 1.0 } },
        { name: 'Age', val: inputs.Age, icon: 'fa-user', unit: 'yrs',
          ranges: { normal: 45, elevated: 64 } }
    ];
    
    metrics.forEach(metric => {
        let status = 'normal';
        if (metric.val > metric.ranges.elevated) {
            status = 'high';
        } else if (metric.val > metric.ranges.normal) {
            status = 'elevated';
        }
        
        const card = document.createElement('div');
        card.className = `factor-card ${status}`;
        card.innerHTML = `
            <div class="factor-icon"><i class="fa-solid ${metric.icon}"></i></div>
            <div class="factor-info">
                <span class="factor-name">${metric.name}</span>
                <span class="factor-value">${metric.val} ${metric.unit}</span>
            </div>
        `;
        factorsGrid.appendChild(card);
    });
}

// Generate Personalized Clinical Recommendations
function drawRecommendations(prediction, inputs) {
    recommendationsBox.innerHTML = '';
    const recs = [];
    
    // Core Recommendation
    if (prediction === 1) {
        recs.push({
            type: 'danger-rec',
            icon: 'fa-user-doctor',
            text: 'Schedule an appointment with a primary care physician or endocrinologist for diagnostic verification (e.g., HbA1c test).'
        });
    } else {
        recs.push({
            type: 'success-rec',
            icon: 'fa-circle-check',
            text: 'Maintain your current health habits. Retake this screening yearly or as advised by your healthcare practitioner.'
        });
    }
    
    // High Glucose recommendation
    if (inputs.Glucose >= 140) {
        recs.push({
            type: 'danger-rec',
            icon: 'fa-apple-whole',
            text: `Glucose level is high (${inputs.Glucose} mg/dL). Reduce sugar and refined carbohydrates intake; prioritize high-fiber whole foods.`
        });
    }
    
    // High BMI recommendation
    if (inputs.BMI >= 25) {
        recs.push({
            type: 'warning-rec',
            icon: 'fa-person-running',
            text: `BMI indicates ${inputs.BMI >= 30 ? 'obesity' : 'overweight'} (${inputs.BMI}). Incorporating 150 minutes of moderate aerobic activity per week can substantially reduce insulin resistance.`
        });
    }
    
    // High Blood pressure recommendation
    if (inputs.BloodPressure >= 90) {
        recs.push({
            type: 'warning-rec',
            icon: 'fa-heart-circle-check',
            text: `Blood pressure is elevated (${inputs.BloodPressure} mmHg). Restrict sodium intake, manage stress, and track cardiovascular health metrics.`
        });
    }
    
    // Family history pedigree recommendation
    if (inputs.DiabetesPedigreeFunction >= 0.8) {
        recs.push({
            type: 'info-rec',
            icon: 'fa-dna',
            text: 'A high genetic pedigree score suggests hereditary predisposition. Regular metabolic screenings are highly recommended.'
        });
    }
    
    recs.forEach(rec => {
        const item = document.createElement('div');
        item.className = `rec-item ${rec.type || 'info-rec'}`;
        item.innerHTML = `
            <div class="rec-icon"><i class="fa-solid ${rec.icon}"></i></div>
            <div class="rec-text">${rec.text}</div>
        `;
        recommendationsBox.appendChild(item);
    });
}
