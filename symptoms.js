/**
 * symptoms.js
 * ============================================================
 * Rule-based medical inference engine for MediMap 3D.
 * Maps body-part + symptom + severity → possible conditions,
 * warning level, and advice text.
 *
 * WARNING LEVELS: 'Low' | 'Medium' | 'High'
 * ============================================================
 */

// ── Symptom Rules Database ──────────────────────────────────
const MEDICAL_RULES = [

  // ── HEAD ────────────────────────────────────────────────
  {
    id: 'H1',
    bodyParts: ['head'],
    symptoms: ['pain'],
    severities: ['mild', 'moderate'],
    conditions: ['Tension Headache', 'Migraine'],
    warning: 'Medium',
    advice: 'Rest in a quiet, dark room. Stay hydrated. OTC pain relievers (ibuprofen/acetaminophen) may help. Consult a doctor if pain persists beyond 3 days.'
  },
  {
    id: 'H2',
    bodyParts: ['head'],
    symptoms: ['pain'],
    severities: ['severe'],
    conditions: ['Severe Migraine', 'Thunderclap Headache', 'Possible Hypertensive Crisis'],
    warning: 'High',
    advice: '⚠ URGENT: A sudden severe headache ("worst of your life") may indicate a serious neurological event. Seek emergency care immediately.'
  },
  {
    id: 'H3',
    bodyParts: ['head'],
    symptoms: ['fever', 'pain'],
    severities: ['any'],
    conditions: ['Meningitis (rule out)', 'Flu / Viral Infection'],
    warning: 'High',
    advice: '⚠ Fever + headache together can indicate meningitis. Seek medical evaluation promptly, especially if neck stiffness is present.'
  },
  {
    id: 'H4',
    bodyParts: ['head'],
    symptoms: ['swelling'],
    severities: ['any'],
    conditions: ['Allergic Reaction', 'Lymph Node Enlargement', 'Angioedema'],
    warning: 'High',
    advice: '⚠ Facial or head swelling can indicate an allergic reaction. Seek immediate medical attention.'
  },
  {
    id: 'H5',
    bodyParts: ['head'],
    symptoms: ['numbness', 'tingling'],
    severities: ['any'],
    conditions: ['Migraine with Aura', 'TIA (Transient Ischemic Attack)', 'Nerve Compression'],
    warning: 'High',
    advice: '⚠ Sudden numbness of face/head requires urgent evaluation to rule out stroke or TIA. Call emergency services.'
  },
  {
    id: 'H6',
    bodyParts: ['head'],
    symptoms: ['redness'],
    severities: ['any'],
    conditions: ['Scalp Dermatitis', 'Rosacea', 'Seborrheic Dermatitis'],
    warning: 'Low',
    advice: 'Consult a dermatologist. Medicated shampoos or topical treatments are often effective.'
  },

  // ── NECK ────────────────────────────────────────────────
  {
    id: 'N1',
    bodyParts: ['neck'],
    symptoms: ['pain', 'stiffness'],
    severities: ['mild', 'moderate'],
    conditions: ['Muscle Strain', 'Cervical Spondylosis', 'Poor Posture (Text Neck)'],
    warning: 'Low',
    advice: 'Gentle neck stretches, heat/cold therapy, and ergonomic correction often resolve mild cases within days. See a doctor if symptoms persist.'
  },
  {
    id: 'N2',
    bodyParts: ['neck'],
    symptoms: ['pain'],
    severities: ['severe'],
    conditions: ['Herniated Cervical Disc', 'Cervical Radiculopathy', 'Meningitis (rule out)'],
    warning: 'High',
    advice: '⚠ Severe neck pain with fever or stiffness may indicate meningitis — seek emergency care. Without fever, see an orthopedic specialist.'
  },
  {
    id: 'N3',
    bodyParts: ['neck'],
    symptoms: ['swelling'],
    severities: ['any'],
    conditions: ['Lymphadenopathy', 'Thyroid Enlargement', 'Abscess'],
    warning: 'Medium',
    advice: 'Neck swelling lasting more than 2 weeks warrants medical evaluation to rule out serious underlying causes.'
  },

  // ── CHEST ───────────────────────────────────────────────
  {
    id: 'C1',
    bodyParts: ['chest'],
    symptoms: ['pain'],
    severities: ['mild', 'moderate'],
    conditions: ['Costochondritis', 'Muscle Strain', 'Acid Reflux (GERD)', 'Anxiety / Panic Attack'],
    warning: 'Medium',
    advice: 'Chest pain has many causes. Avoid strenuous activity. If pain improves with antacids, GERD is likely. Always consult a doctor for a first episode of chest pain.'
  },
  {
    id: 'C2',
    bodyParts: ['chest'],
    symptoms: ['pain'],
    severities: ['severe'],
    conditions: ['Possible Cardiac Event (MI)', 'Unstable Angina', 'Pulmonary Embolism', 'Aortic Dissection'],
    warning: 'High',
    advice: '🚨 EMERGENCY: Severe chest pain may indicate a heart attack. Call emergency services (112/911) IMMEDIATELY. Do not drive yourself to the hospital.'
  },
  {
    id: 'C3',
    bodyParts: ['chest'],
    symptoms: ['burning'],
    severities: ['any'],
    conditions: ['Acid Reflux (GERD)', 'Gastroesophageal Disease', 'Esophageal Spasm'],
    warning: 'Low',
    advice: 'Avoid spicy/fatty foods and large meals. Elevate head during sleep. OTC antacids help. See a gastroenterologist if symptoms persist > 2 weeks.'
  },
  {
    id: 'C4',
    bodyParts: ['chest'],
    symptoms: ['numbness', 'tingling'],
    severities: ['any'],
    conditions: ['Possible Cardiac Event', 'Nerve Compression (Thoracic Outlet)', 'Anxiety'],
    warning: 'High',
    advice: '⚠ URGENT: Chest tingling or numbness alongside pain may indicate a cardiac event. Seek immediate emergency evaluation.'
  },
  {
    id: 'C5',
    bodyParts: ['chest'],
    symptoms: ['swelling'],
    severities: ['any'],
    conditions: ['Pericardial Effusion', 'Lymphedema', 'Tumor (rule out)'],
    warning: 'High',
    advice: '⚠ Chest swelling requires urgent imaging and medical evaluation.'
  },

  // ── ABDOMEN ─────────────────────────────────────────────
  {
    id: 'A1',
    bodyParts: ['abdomen'],
    symptoms: ['pain'],
    severities: ['mild', 'moderate'],
    conditions: ['Gastritis', 'Indigestion', 'Irritable Bowel Syndrome (IBS)', 'Gas / Bloating'],
    warning: 'Low',
    advice: 'Monitor diet, eat smaller portions, avoid trigger foods. OTC antacids may help. Consult a gastroenterologist if pain is recurring or pattern-based.'
  },
  {
    id: 'A2',
    bodyParts: ['abdomen'],
    symptoms: ['pain'],
    severities: ['severe'],
    conditions: ['Appendicitis', 'Peptic Ulcer', 'Gallstones', 'Kidney Stones', 'Bowel Obstruction'],
    warning: 'High',
    advice: '🚨 EMERGENCY: Severe abdominal pain may indicate appendicitis or another surgical emergency. Seek immediate hospital evaluation.'
  },
  {
    id: 'A3',
    bodyParts: ['abdomen'],
    symptoms: ['swelling'],
    severities: ['any'],
    conditions: ['Ascites', 'Hernia', 'Bloating / Gas', 'Liver/Spleen Enlargement'],
    warning: 'Medium',
    advice: 'Consult a gastroenterologist or internist. Progressive abdominal swelling may require ultrasound imaging.'
  },
  {
    id: 'A4',
    bodyParts: ['abdomen'],
    symptoms: ['burning'],
    severities: ['any'],
    conditions: ['Gastric Ulcer', 'GERD', 'Gastritis'],
    warning: 'Medium',
    advice: 'Avoid NSAIDs, alcohol, and spicy foods. Seek medical evaluation for H. pylori testing if burning persists.'
  },

  // ── PELVIS ──────────────────────────────────────────────
  {
    id: 'P1',
    bodyParts: ['pelvis'],
    symptoms: ['pain'],
    severities: ['any'],
    conditions: ['UTI', 'Pelvic Inflammatory Disease', 'Hip Joint Pathology', 'Ovarian Cyst (in females)'],
    warning: 'Medium',
    advice: 'Pelvic pain, especially with fever or discharge, requires prompt medical evaluation. Urinalysis can rule out UTI quickly.'
  },
  {
    id: 'P2',
    bodyParts: ['pelvis'],
    symptoms: ['numbness'],
    severities: ['any'],
    conditions: ['Nerve Entrapment (Pudendal)', 'Lumbar Disc Herniation', 'Peripheral Neuropathy'],
    warning: 'Medium',
    advice: 'Consult a neurologist or orthopedic specialist for pelvic numbness evaluation.'
  },

  // ── SHOULDERS ───────────────────────────────────────────
  {
    id: 'SH1',
    bodyParts: ['left shoulder', 'right shoulder'],
    symptoms: ['pain', 'stiffness'],
    severities: ['any'],
    conditions: ['Rotator Cuff Injury', 'Frozen Shoulder (Adhesive Capsulitis)', 'Bursitis', 'Tendinitis'],
    warning: 'Medium',
    advice: 'Rest the joint, apply ice for first 48h then switch to heat. Physical therapy is often the first-line treatment. See an orthopedic specialist if no improvement in 2 weeks.'
  },
  {
    id: 'SH2',
    bodyParts: ['left shoulder', 'right shoulder'],
    symptoms: ['swelling'],
    severities: ['any'],
    conditions: ['Shoulder Arthritis', 'Bursitis', 'AC Joint Separation'],
    warning: 'Medium',
    advice: 'Consult an orthopedic specialist. An X-ray or MRI may be needed.'
  },

  // ── ARMS / FOREARMS ─────────────────────────────────────
  {
    id: 'AR1',
    bodyParts: ['left upper arm', 'right upper arm', 'left forearm', 'right forearm'],
    symptoms: ['pain'],
    severities: ['any'],
    conditions: ['Muscle Strain', 'Tendinitis', 'Nerve Compression'],
    warning: 'Low',
    advice: 'Rest, ice, compression, and elevation (RICE). Avoid repetitive motions. See a doctor if pain is accompanied by weakness or persists > 1 week.'
  },
  {
    id: 'AR2',
    bodyParts: ['left upper arm', 'right upper arm', 'left forearm', 'right forearm'],
    symptoms: ['numbness', 'tingling'],
    severities: ['any'],
    conditions: ['Carpal Tunnel Syndrome', 'Thoracic Outlet Syndrome', 'Nerve Root Compression (C5–C7)'],
    warning: 'Medium',
    advice: 'Prolonged numbness in the arm may indicate nerve compression. Consult a neurologist or physiatrist for EMG/nerve conduction studies.'
  },
  {
    id: 'AR3',
    bodyParts: ['left upper arm', 'right upper arm', 'left forearm', 'right forearm'],
    symptoms: ['swelling', 'redness'],
    severities: ['any'],
    conditions: ['Cellulitis', 'DVT (Deep Vein Thrombosis)', 'Muscle Tear'],
    warning: 'Medium',
    advice: 'Red, swollen, warm arm may indicate cellulitis or DVT. Consult a doctor promptly, especially if the limb is hot to the touch.'
  },

  // ── HANDS ───────────────────────────────────────────────
  {
    id: 'HN1',
    bodyParts: ['left hand', 'right hand'],
    symptoms: ['pain', 'swelling'],
    severities: ['any'],
    conditions: ['Rheumatoid Arthritis', 'Osteoarthritis', 'Gout', 'Tendinitis (De Quervain\'s)'],
    warning: 'Medium',
    advice: 'Hand joint pain with swelling warrants rheumatologic evaluation. Blood tests (RF, anti-CCP, uric acid) help differentiate conditions.'
  },
  {
    id: 'HN2',
    bodyParts: ['left hand', 'right hand'],
    symptoms: ['numbness', 'tingling'],
    severities: ['any'],
    conditions: ['Carpal Tunnel Syndrome', 'Peripheral Neuropathy', 'Raynaud\'s Phenomenon'],
    warning: 'Medium',
    advice: 'Wrist splinting at night often helps carpal tunnel syndrome. See a neurologist if symptoms persist or worsen.'
  },

  // ── ELBOWS / KNEES (Joint areas) ────────────────────────
  {
    id: 'J1',
    bodyParts: ['left elbow', 'right elbow'],
    symptoms: ['pain', 'swelling'],
    severities: ['any'],
    conditions: ['Tennis Elbow (Lateral Epicondylitis)', 'Golfer\'s Elbow', 'Olecranon Bursitis'],
    warning: 'Low',
    advice: 'Rest the elbow, apply ice, and avoid repetitive strain. A physiotherapist can guide targeted exercises. Consider a forearm brace.'
  },
  {
    id: 'J2',
    bodyParts: ['left knee', 'right knee'],
    symptoms: ['pain', 'swelling'],
    severities: ['any'],
    conditions: ['Osteoarthritis', 'Ligament Injury (ACL/MCL)', 'Meniscus Tear', 'Patellofemoral Syndrome'],
    warning: 'Medium',
    advice: 'Knee swelling with pain warrants a clinical and imaging evaluation (X-ray, MRI). Avoid high-impact activity until assessed.'
  },
  {
    id: 'J3',
    bodyParts: ['left knee', 'right knee', 'left elbow', 'right elbow'],
    symptoms: ['stiffness'],
    severities: ['any'],
    conditions: ['Arthritis (Rheumatoid / Osteo)', 'Bursitis', 'Joint Inflammation'],
    warning: 'Medium',
    advice: 'Morning stiffness lasting > 1 hour is a hallmark of rheumatoid arthritis. Consult a rheumatologist.'
  },

  // ── THIGHS / SHINS ──────────────────────────────────────
  {
    id: 'L1',
    bodyParts: ['left thigh', 'right thigh', 'left shin', 'right shin'],
    symptoms: ['pain'],
    severities: ['mild', 'moderate'],
    conditions: ['Muscle Strain', 'DOMS (Delayed Onset Muscle Soreness)', 'Shin Splints'],
    warning: 'Low',
    advice: 'Rest, ice, and gentle stretching. Ensure proper footwear. Symptoms typically resolve in 3–7 days.'
  },
  {
    id: 'L2',
    bodyParts: ['left thigh', 'right thigh', 'left shin', 'right shin'],
    symptoms: ['pain', 'swelling'],
    severities: ['any'],
    conditions: ['Deep Vein Thrombosis (DVT)', 'Muscle Tear', 'Compartment Syndrome', 'Infection / Cellulitis'],
    warning: 'High',
    advice: '⚠ URGENT: Unilateral leg swelling with pain — especially post-surgery or after long travel — may indicate DVT (blood clot). Seek immediate medical evaluation.'
  },
  {
    id: 'L3',
    bodyParts: ['left thigh', 'right thigh', 'left shin', 'right shin'],
    symptoms: ['numbness', 'tingling'],
    severities: ['any'],
    conditions: ['Sciatica (L4–S1 Compression)', 'Peripheral Neuropathy', 'Meralgia Paresthetica'],
    warning: 'Medium',
    advice: 'Leg numbness or tingling radiating from the back may indicate sciatica. Consult a neurologist or spine specialist.'
  },

  // ── FEET ────────────────────────────────────────────────
  {
    id: 'F1',
    bodyParts: ['left foot', 'right foot'],
    symptoms: ['pain'],
    severities: ['mild', 'moderate'],
    conditions: ['Plantar Fasciitis', 'Metatarsalgia', 'Flat Feet', 'Bunion'],
    warning: 'Low',
    advice: 'Supportive footwear, orthotic insoles, and stretching the plantar fascia are first-line treatments. See a podiatrist if pain persists.'
  },
  {
    id: 'F2',
    bodyParts: ['left foot', 'right foot'],
    symptoms: ['swelling', 'pain'],
    severities: ['any'],
    conditions: ['Gout', 'Stress Fracture', 'Ankle Sprain', 'DVT (refer up the leg)'],
    warning: 'Medium',
    advice: 'Rest, elevate, and ice the foot. If swelling is sudden and severe, rule out fracture with an X-ray. Gout is associated with intense pain in the big toe joint.'
  },
  {
    id: 'F3',
    bodyParts: ['left foot', 'right foot'],
    symptoms: ['numbness', 'tingling'],
    severities: ['any'],
    conditions: ['Peripheral Neuropathy (Diabetic)', 'Morton\'s Neuroma', 'Tarsal Tunnel Syndrome'],
    warning: 'Medium',
    advice: 'Foot numbness in diabetic patients requires prompt attention to prevent complications. Blood glucose monitoring and podiatry review recommended.'
  },

  // ── FEVER (ANY BODY PART) ────────────────────────────────
  {
    id: 'FEV1',
    bodyParts: ['*'],
    symptoms: ['fever'],
    severities: ['mild', 'moderate'],
    conditions: ['Viral Upper Respiratory Infection', 'Influenza', 'COVID-19'],
    warning: 'Medium',
    advice: 'Rest, stay hydrated, and monitor temperature every 4–6 hours. Consult a doctor if fever exceeds 39.4°C (103°F) or lasts more than 3 days.'
  },
  {
    id: 'FEV2',
    bodyParts: ['*'],
    symptoms: ['fever'],
    severities: ['severe'],
    conditions: ['Sepsis (rule out)', 'Bacterial Pneumonia', 'Dengue Fever', 'Malaria'],
    warning: 'High',
    advice: '🚨 EMERGENCY: High fever (>40°C / 104°F) requires urgent medical evaluation. Sepsis is life-threatening and progresses rapidly.'
  },
];

// ── Inference Engine ────────────────────────────────────────
/**
 * Runs the rule-based diagnostic engine on an array of symptom entries.
 * @param {Array} symptoms - Array of {bodyPart, symptom, severity, ...}
 * @returns {Object} diagnosis result object
 */
function runDiagnosis(symptoms) {
  if (!symptoms || symptoms.length === 0) return null;

  const matchedResults = [];
  const seenRuleIds = new Set();
  const warnLevels = { Low: 1, Medium: 2, High: 3 };
  let highestWarn = 'Low';

  // Track multi-part fever scenario
  const feverEntries   = symptoms.filter(s => s.symptom === 'fever');
  const affectedParts  = [...new Set(symptoms.map(s => s.bodyPart.toLowerCase()))];

  if (feverEntries.length > 0 && symptoms.length > 2) {
    matchedResults.push({
      ruleId: 'SYS-FEVER',
      trigger: 'Multi-region fever',
      conditions: ['Systemic Viral Infection', 'Influenza', 'COVID-19 (possible)'],
      warning: 'High',
      advice: '⚠ Fever affecting multiple body regions suggests a systemic infection. Consult a physician promptly. Monitor for difficulty breathing.'
    });
    highestWarn = 'High';
  }

  // Match each recorded symptom against rules
  symptoms.forEach(entry => {
    const partKey = entry.bodyPart.toLowerCase();
    const symKey  = entry.symptom.toLowerCase();
    const sevKey  = entry.severity.toLowerCase();

    MEDICAL_RULES.forEach(rule => {
      if (seenRuleIds.has(rule.id)) return;

      // Part match: wildcard (*) or partial name match
      const partMatch = rule.bodyParts.includes('*') ||
        rule.bodyParts.some(rp => {
          const rpl = rp.toLowerCase();
          return partKey === rpl || partKey.includes(rpl) || rpl.includes(partKey);
        });

      // Symptom match
      const symMatch = rule.symptoms.some(rs => rs.toLowerCase() === symKey);

      // Severity match: 'any' always passes, otherwise exact match
      const sevMatch = rule.severities.includes('any') || rule.severities.includes(sevKey);

      if (partMatch && symMatch && sevMatch) {
        seenRuleIds.add(rule.id);
        matchedResults.push({
          ruleId: rule.id,
          trigger: `${entry.bodyPart} + ${capitalize(entry.symptom)} [${capitalize(entry.severity)}]`,
          conditions: rule.conditions,
          warning: rule.warning,
          advice: rule.advice
        });

        if (warnLevels[rule.warning] > warnLevels[highestWarn]) {
          highestWarn = rule.warning;
        }
      }
    });
  });

  // Sort: High warnings first
  matchedResults.sort((a, b) => warnLevels[b.warning] - warnLevels[a.warning]);

  return {
    results: matchedResults,
    overallWarning: highestWarn,
    symptomCount: symptoms.length,
    affectedParts: affectedParts
  };
}

// ── Helpers ─────────────────────────────────────────────────
function capitalize(str) {
  if (!str) return '';
  return str.charAt(0).toUpperCase() + str.slice(1);
}
