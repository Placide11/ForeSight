const imageFileInput = document.getElementById('imageFile');
const preview = document.getElementById('preview');
const classifyBtn = document.getElementById('classifyBtn');
const loading = document.getElementById('loading');
const resultBox = document.getElementById('resultBox');
const adviceBox = document.getElementById('adviceBox');
const resultCard = document.getElementById('resultCard'); // New ID added to index.html
const adviceColorBar = document.getElementById('adviceColorBar'); // New ID added to index.html

// Example disease advice & symptoms mapping
const diseaseInfo = {
  "Cataract": {
    description: "Cataracts cause the lens of the eye to become progressively cloudy, which leads to blurred or hazy vision.",
    symptoms: "Cloudy or blurred vision, difficulty seeing at night, sensitivity to glare.",
    advice: "Consult an ophthalmologist for cataract evaluation. Early surgery can restore vision effectively.",
    colorCode: "Cataract"
  },
  "Conjunctivitis": {
    description: "Also known as 'pink eye,' it is an inflammation or infection of the outer membrane of the eyeball and inner eyelid.",
    symptoms: "Redness, itching, tearing, discharge, and crusting of the eyelids.",
    advice: "Avoid touching eyes and seek treatment if symptoms persist; maintain proper hygiene.",
    colorCode: "Conjunctivitis"
  },
  "Uveitis": {
    description: "Uveitis is the inflammation of the uvea, the middle layer of the eye, which can cause severe eye damage.",
    symptoms: "Eye redness, pain, blurred vision, sensitivity to light, and floating spots.",
    advice: "Seek prompt medical attention from an ophthalmologist. Uveitis requires urgent treatment to prevent vision loss.",
    colorCode: "Uveitis"
  },
  "Eyelid Drooping": {
    description: "This condition (Ptosis) involves the upper eyelid falling over the eye, which can block vision.",
    symptoms: "Drooping eyelids, swelling, irritation, and lumps on more than one eyelid.",
    advice: "Consult a specialist. Treatment often involves surgical correction or addressing the underlying cause.",
    colorCode: "EyelidDrooping"
  },
  "Normal": {
    description: "The AI model did not detect any abnormalities. You have clear vision, no redness, or swelling.",
    symptoms: "No abnormal signs detected.",
    advice: "Your eyes appear healthy. Continue regular eye check-ups and maintain eye-friendly habits.",
    colorCode: "Normal"
  }
};

imageFileInput.addEventListener('change', (ev) => {
  const f = ev.target.files[0];
  if (!f) return;
  const url = URL.createObjectURL(f);
  preview.src = url;
  preview.style.display = 'block';
});

classifyBtn.addEventListener('click', async () => {
  const f = imageFileInput.files[0];
  if (!f) { alert('Please select an image'); return; }

  loading.style.display = 'block';
  resultBox.textContent = 'Running inference…';
  
  // Reset styling and display
  adviceBox.style.display = 'none';
  resultCard.className = 'result-card'; 
  adviceBox.className = 'advice';

  try {
    const fd = new FormData();
    fd.append('image', f);

    const res = await fetch('/predict', { method: 'POST', body: fd });
    const j = await res.json();

    loading.style.display = 'none';
    if (!res.ok) { resultBox.textContent = 'Error: ' + (j.error || 'unknown'); return; }

    const preds = j.predictions || [];
    if (!preds.length) { resultBox.textContent = 'No predictions'; return; }

    const top = preds[0];
    const info = diseaseInfo[top.label];
    const colorClass = info ? info.colorCode : 'Normal';

    // Apply dynamic color styling to the result card and advice box
    resultCard.className = `result-card border-${colorClass}`;
    adviceColorBar.className = `advice-color-bar color-${colorClass}`;

    let html = `<strong>Top prediction:</strong> ${top.label} (${(top.confidence * 100).toFixed(1)}%)<br/>`;
    
    // Add Description
    if (info && info.description) {
        html += `<p style="margin-top: 10px;">${info.description}</p><hr/>`;
    } else {
        html += `<hr/>`;
    }

    html += `<strong>All predictions:</strong><ul>`;
    preds.forEach(p => { html += `<li>${p.label} — ${(p.confidence * 100).toFixed(1)}%</li>`; });
    html += `</ul>`;
    resultBox.innerHTML = html;


    // Show symptoms & advice if available
    if (info) {
      adviceBox.innerHTML = `
        <h3>👁️ Symptoms</h3>
        <p>${info.symptoms}</p>
        <h3>⚕️ Medical Advice</h3>
        <p>${info.advice}</p>
      `;
      adviceBox.style.display = 'block';
    }

  } catch (err) {
    loading.style.display = 'none';
    resultBox.textContent = 'Request error: ' + err;
  }
});