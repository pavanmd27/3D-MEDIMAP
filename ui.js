/**
 * ui.js
 * ============================================================
 * UIController manages all DOM interactions:
 *  - Gender switching
 *  - Body part selection callback
 *  - Symptom form (chips, severity, duration, notes)
 *  - Symptoms list rendering
 *  - Diagnosis panel rendering
 *  - Export (JSON)
 *  - Toast notifications
 * ============================================================
 */

class UIController {

  constructor(app) {
    this.app             = app;
    this.selectedPart    = null;
    this.pickedSymptom   = null;
    this.pickedSeverity  = null;
    this.pickedDuration  = null;
    this.symptoms        = [];   // Recorded symptom entries

    this._bindEvents();
  }

  // ── Event Bindings ────────────────────────────────────

  _bindEvents() {
    /* Gender toggle */
    document.querySelectorAll('.gender-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.gender-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this.app.switchGender(btn.dataset.gender);
        this._resetSelectionState();
      });
    });

    /* Symptom type chips */
    document.querySelectorAll('#symptomChips .chip').forEach(chip => {
      chip.addEventListener('click', () => {
        document.querySelectorAll('#symptomChips .chip').forEach(c => c.classList.remove('active'));
        chip.classList.add('active');
        this.pickedSymptom = chip.dataset.value;
      });
    });

    /* Duration chips */
    document.querySelectorAll('#durationChips .chip').forEach(chip => {
      chip.addEventListener('click', () => {
        document.querySelectorAll('#durationChips .chip').forEach(c => c.classList.remove('active'));
        chip.classList.add('active');
        this.pickedDuration = chip.dataset.value;
      });
    });

    /* Severity buttons */
    document.querySelectorAll('.sev-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.sev-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this.pickedSeverity = btn.dataset.value;
      });
    });

    /* Add symptom */
    document.getElementById('addSymptomBtn').addEventListener('click', () => {
      this._addSymptom();
    });

    /* Reset */
    document.getElementById('resetBtn').addEventListener('click', () => {
      this.app.reset();
    });

    /* Export */
    document.getElementById('exportBtn').addEventListener('click', () => {
      this._exportJSON();
    });

    /* Export PDF */
    document.getElementById('exportPdfBtn').addEventListener('click', () => {
      this._exportPDF();
    });
  }

  // ── Body Part Selection Callbacks ─────────────────────

  /** Called by App when user clicks on a body mesh */
  onPartSelected(partName) {
    this.selectedPart = partName;

    // Update selected display
    document.getElementById('selectedDisplay').innerHTML =
      `<span class="part-name">${partName}</span>`;

    // Show symptom form
    const form = document.getElementById('symptomForm');
    form.style.display = 'flex';
    form.classList.add('visible');

    // Update model label overlay
    const lbl = document.getElementById('modelLabel');
    lbl.textContent = partName;
    lbl.classList.add('visible');
    clearTimeout(this._lblTimer);
    this._lblTimer = setTimeout(() => lbl.classList.remove('visible'), 3000);

    // Clear form selections
    this._clearFormPicks();
  }

  /** Called by App when user clicks empty space */
  onPartDeselected() {
    this.selectedPart = null;
    document.getElementById('selectedDisplay').innerHTML =
      '<span class="no-select-hint">Click any body part</span>';
    document.getElementById('symptomForm').style.display = 'none';
    document.getElementById('modelLabel').classList.remove('visible');
  }

  // ── Form Helpers ──────────────────────────────────────

  _clearFormPicks() {
    document.querySelectorAll('.chip, .sev-btn').forEach(el => el.classList.remove('active'));
    document.getElementById('notesInput').value = '';
    this.pickedSymptom  = null;
    this.pickedSeverity = null;
    this.pickedDuration = null;
  }

  _resetSelectionState() {
    this.selectedPart = null;
    document.getElementById('selectedDisplay').innerHTML =
      '<span class="no-select-hint">Click any body part</span>';
    document.getElementById('symptomForm').style.display = 'none';
    document.getElementById('symptomForm').classList.remove('visible');
  }

  // ── Add Symptom ───────────────────────────────────────

  _addSymptom() {
    /* Validation */
    if (!this.selectedPart) {
      this._toast('Select a body part first', 'error'); return;
    }
    if (!this.pickedSymptom) {
      this._toast('Please select a symptom type', 'error'); return;
    }
    if (!this.pickedSeverity) {
      this._toast('Please select a severity level', 'error'); return;
    }

    const entry = {
      id:        Date.now(),
      bodyPart:  this.selectedPart,
      symptom:   this.pickedSymptom,
      severity:  this.pickedSeverity,
      duration:  this.pickedDuration || null,
      notes:     document.getElementById('notesInput').value.trim() || null,
      addedAt:   new Date().toLocaleTimeString([], { hour:'2-digit', minute:'2-digit' })
    };

    /* If same bodyPart+symptom combo already exists, replace it */
    const existIdx = this.symptoms.findIndex(
      s => s.bodyPart === entry.bodyPart && s.symptom === entry.symptom
    );
    if (existIdx >= 0) {
      const old = this.symptoms[existIdx];
      this.symptoms[existIdx] = entry;
      // Remove old heatmap, re-add new
      this.app.bodyModel.removeHeatmap(old.bodyPart);
      this._toast(`Updated ${entry.bodyPart} → ${entry.symptom}`, 'info');
    } else {
      this.symptoms.push(entry);
      this._toast(`Added: ${entry.bodyPart} – ${capitalize(entry.symptom)}`, 'success');
    }

    /* Update 3D heatmap */
    this.app.bodyModel.updateHeatmap(entry.bodyPart, entry.severity);

    /* Refresh UI panels */
    this._renderList();
    this._renderDiagnosis();
    this._clearFormPicks();
  }

  // ── Remove Symptom ────────────────────────────────────

  removeSymptom(id) {
    const entry = this.symptoms.find(s => s.id === id);
    if (!entry) return;

    /* Remove heatmap if no other symptom for same part */
    const others = this.symptoms.filter(
      s => s.id !== id && s.bodyPart === entry.bodyPart
    );
    if (others.length === 0) {
      this.app.bodyModel.removeHeatmap(entry.bodyPart);
    } else {
      // Re-apply highest severity among remaining entries for that part
      const worst = others.reduce((acc, s) => {
        const levels = { mild: 1, moderate: 2, severe: 3 };
        return levels[s.severity] > levels[acc.severity] ? s : acc;
      }, others[0]);
      this.app.bodyModel.updateHeatmap(worst.bodyPart, worst.severity);
    }

    this.symptoms = this.symptoms.filter(s => s.id !== id);
    this._renderList();
    this._renderDiagnosis();
    this._toast('Symptom removed', 'info');
  }

  // ── Render Symptoms List ──────────────────────────────

  _renderList() {
    const container = document.getElementById('symptomsList');
    const count     = document.getElementById('symCount');
    count.textContent = this.symptoms.length;

    if (this.symptoms.length === 0) {
      container.innerHTML = '<div class="empty-state">No symptoms recorded yet</div>';
      return;
    }

    container.innerHTML = this.symptoms.map(s => `
      <div class="sym-card" data-id="${s.id}">
        <div class="sym-card-header">
          <span class="sym-part-name">${s.bodyPart}</span>
          <button class="remove-btn"
            onclick="window.uiCtrl.removeSymptom(${s.id})"
            title="Remove symptom">×</button>
        </div>
        <div class="sym-card-tags">
          <span class="tag tag-symptom">${capitalize(s.symptom)}</span>
          <span class="tag tag-${s.severity}">${capitalize(s.severity)}</span>
          ${s.duration ? `<span class="tag tag-duration">${s.duration}</span>` : ''}
        </div>
        ${s.notes ? `<div class="sym-notes">"${s.notes}"</div>` : ''}
      </div>
    `).join('');
  }

  // ── Render Diagnosis ──────────────────────────────────

  _renderDiagnosis() {
    const panel = document.getElementById('diagnosisPanel');

    if (this.symptoms.length === 0) {
      panel.innerHTML = '<div class="empty-state">Add symptoms to see analysis</div>';
      return;
    }

    const result = runDiagnosis(this.symptoms);

    if (!result || result.results.length === 0) {
      panel.innerHTML = `
        <div class="empty-state">
          No matching conditions found.<br>Try adding more symptoms.
        </div>`;
      return;
    }

    const warnIconMap  = { Low: '🟢', Medium: '🟡', High: '🔴' };
    const warnClassMap = { Low: 'warn-low', Medium: 'warn-med', High: 'warn-high' };
    const icon         = warnIconMap[result.overallWarning]  || '🟢';
    const cls          = warnClassMap[result.overallWarning] || 'warn-low';

    const conditionBlocks = result.results.map(r => `
      <div class="condition-block">
        <div class="condition-trigger">📍 ${r.trigger}</div>
        <div class="conditions-list">
          ${r.conditions.map(c => `<span class="condition-pill">${c}</span>`).join('')}
        </div>
        <div class="condition-advice">${r.advice}</div>
      </div>
    `).join('');

    const affectedHTML = result.affectedParts.map(p =>
      `<span class="part-chip">${capitalize(p)}</span>`
    ).join('');

    panel.innerHTML = `
      <div class="overall-warning ${cls}">
        ${icon} Overall Risk: <strong>${result.overallWarning}</strong>
        &nbsp;·&nbsp; ${result.symptomCount} symptom${result.symptomCount !== 1 ? 's' : ''}
      </div>
      ${conditionBlocks}
      <div class="affected-row">
        <span class="affected-label">Affected regions</span>
        ${affectedHTML}
      </div>
    `;
  }

  // ── Full Reset ────────────────────────────────────────

  reset() {
    this.symptoms = [];
    this._renderList();
    this._renderDiagnosis();
    this._resetSelectionState();
    this._clearFormPicks();
    document.getElementById('canvasHint').classList.remove('hidden');
  }

  // ── Export JSON ───────────────────────────────────────

  _exportJSON() {
    if (this.symptoms.length === 0) {
      this._toast('No symptoms to export yet', 'error');
      return;
    }

    const diagnosis = runDiagnosis(this.symptoms);

    const exportPayload = {
      meta: {
        app:        'MediMap 3D — Symptom Mapper',
        version:    '1.0.0',
        exportedAt: new Date().toISOString(),
        gender:     this.app.currentGender,
        disclaimer: 'THIS IS NOT A MEDICAL DIAGNOSIS. Data is for informational purposes only. Always consult a licensed physician.'
      },
      symptoms: this.symptoms,
      analysis: diagnosis
        ? {
            overallRisk:    diagnosis.overallWarning,
            affectedParts:  diagnosis.affectedParts,
            matchedResults: diagnosis.results
          }
        : null
    };

    const json = JSON.stringify(exportPayload, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url  = URL.createObjectURL(blob);
    const a    = Object.assign(document.createElement('a'), {
      href:     url,
      download: `medimap-report-${Date.now()}.json`
    });
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    this._toast('Report exported!', 'success');
  }

  // ── Export PDF ────────────────────────────────────────

  _exportPDF() {
    if (this.symptoms.length === 0) {
      this._toast('No symptoms to export yet', 'error');
      return;
    }

    const diagnosis = runDiagnosis(this.symptoms);
    const timestamp = new Date().toLocaleString();
    const gender = capitalize(this.app.currentGender);

    // Build symptom rows
    const symptomRows = this.symptoms.map(s => `
      <tr>
        <td>${s.bodyPart}</td>
        <td>${capitalize(s.symptom)}</td>
        <td>${capitalize(s.severity)}</td>
        <td>${s.duration || '–'}</td>
        <td>${s.notes || '–'}</td>
      </tr>
    `).join('');

    // Build diagnosis conditions
    let diagnosisHTML = '<p><em>No matching conditions found.</em></p>';
    if (diagnosis && diagnosis.results.length > 0) {
      diagnosisHTML = diagnosis.results.map(r => `
        <div style="margin-bottom: 12px; page-break-inside: avoid;">
          <strong style="color: #00c8ff;">📍 ${r.trigger}</strong><br>
          <span style="color: #666; font-size: 12px; line-height: 1.6;">
            <strong>Possible conditions:</strong> ${r.conditions.join(', ')}<br>
            <strong>Advice:</strong> ${r.advice}
          </span>
        </div>
      `).join('');
    }

    // Risk level with color
    const riskLevel = diagnosis?.overallWarning || 'Unknown';
    const riskColor = {
      'Low': '#4ade80',
      'Medium': '#facc15',
      'High': '#ef4444'
    }[riskLevel] || '#666';

    // Build affected parts
    const affectedParts = diagnosis?.affectedParts?.map(p => capitalize(p)).join(', ') || '–';

    // HTML content for PDF
    const htmlContent = `
      <html>
        <head>
          <style>
            body {
              font-family: 'Arial', sans-serif;
              color: #333;
              line-height: 1.6;
              margin: 0;
              padding: 20px;
              background: #fff;
            }
            h1 {
              color: #00c8ff;
              text-align: center;
              margin-bottom: 5px;
              font-size: 28px;
            }
            .header-sub {
              text-align: center;
              color: #666;
              font-size: 12px;
              margin-bottom: 20px;
              border-bottom: 1px solid #eee;
              padding-bottom: 15px;
            }
            .disclaimer {
              background: #fff3cd;
              border: 1px solid #ffc107;
              border-radius: 4px;
              padding: 12px;
              margin-bottom: 20px;
              font-size: 11px;
              color: #856404;
            }
            .section {
              margin-bottom: 25px;
              page-break-inside: avoid;
            }
            .section-title {
              font-size: 16px;
              font-weight: bold;
              color: #00c8ff;
              margin-bottom: 12px;
              border-bottom: 2px solid #00c8ff;
              padding-bottom: 8px;
            }
            table {
              width: 100%;
              border-collapse: collapse;
              margin-top: 10px;
              font-size: 11px;
            }
            table thead {
              background-color: #f5f5f5;
            }
            table th {
              background-color: #e8f4f8;
              color: #00c8ff;
              padding: 10px;
              text-align: left;
              font-weight: bold;
              border: 1px solid #ddd;
            }
            table td {
              padding: 10px;
              border: 1px solid #ddd;
              word-wrap: break-word;
            }
            table tbody tr:nth-child(even) {
              background-color: #f9f9f9;
            }
            .risk-box {
              background: #f0f9ff;
              border-left: 4px solid ${riskColor};
              padding: 12px;
              margin-bottom: 15px;
              border-radius: 4px;
            }
            .risk-level {
              color: ${riskColor};
              font-weight: bold;
              font-size: 14px;
            }
            .meta-info {
              display: grid;
              grid-template-columns: 1fr 1fr;
              gap: 10px;
              margin-bottom: 15px;
              font-size: 12px;
              background: #f5f5f5;
              padding: 10px;
              border-radius: 4px;
            }
            .meta-item {
              display: flex;
              justify-content: space-between;
            }
            .meta-label {
              font-weight: bold;
              color: #666;
            }
            .meta-value {
              color: #333;
            }
            .footer {
              margin-top: 30px;
              border-top: 1px solid #ddd;
              padding-top: 15px;
              font-size: 10px;
              color: #999;
              text-align: center;
            }
          </style>
        </head>
        <body>
          <h1>🏥 MediMap 3D — Symptom Report</h1>
          <div class="header-sub">
            <strong>Report Generated:</strong> ${timestamp}<br>
            <strong>Patient Gender:</strong> ${gender}
          </div>

          <div class="disclaimer">
            ⚠️ <strong>DISCLAIMER:</strong> This is NOT a medical diagnosis tool. The information provided is for informational purposes only. Always consult a licensed physician for health concerns and proper medical advice.
          </div>

          <!-- Patient Info -->
          <div class="section">
            <div class="section-title">📋 Patient Information</div>
            <div class="meta-info">
              <div class="meta-item">
                <span class="meta-label">Gender:</span>
                <span class="meta-value">${gender}</span>
              </div>
              <div class="meta-item">
                <span class="meta-label">Total Symptoms:</span>
                <span class="meta-value">${this.symptoms.length}</span>
              </div>
              <div class="meta-item">
                <span class="meta-label">Affected Regions:</span>
                <span class="meta-value">${affectedParts}</span>
              </div>
              <div class="meta-item">
                <span class="meta-label">Report ID:</span>
                <span class="meta-value">${Date.now()}</span>
              </div>
            </div>
          </div>

          <!-- Symptoms List -->
          <div class="section">
            <div class="section-title">🔍 Reported Symptoms</div>
            <table>
              <thead>
                <tr>
                  <th>Body Part</th>
                  <th>Symptom Type</th>
                  <th>Severity</th>
                  <th>Duration</th>
                  <th>Notes</th>
                </tr>
              </thead>
              <tbody>
                ${symptomRows}
              </tbody>
            </table>
          </div>

          <!-- Clinical Analysis -->
          <div class="section">
            <div class="section-title">📊 Clinical Analysis</div>
            ${diagnosis ? `
              <div class="risk-box">
                <div class="risk-level">Overall Risk Level: ${riskLevel}</div>
                <p style="margin: 0; font-size: 12px; color: #666;">${this.symptoms.length} symptom${this.symptoms.length !== 1 ? 's' : ''} recorded</p>
              </div>
              <div>${diagnosisHTML}</div>
            ` : '<p><em>Add more symptoms for detailed analysis.</em></p>'}
          </div>

          <div class="footer">
            <p>MediMap 3D — Symptom Mapper v1.0.0</p>
            <p>This report was generated automatically and should not replace professional medical advice.</p>
          </div>
        </body>
      </html>
    `;

    // Use html2pdf library
    const element = document.createElement('div');
    element.innerHTML = htmlContent;

    const opt = {
      margin: 10,
      filename: `medimap-report-${Date.now()}.pdf`,
      image: { type: 'jpeg', quality: 0.98 },
      html2canvas: { scale: 2 },
      jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
    };

    html2pdf().set(opt).from(element).save();
    this._toast('PDF report generated!', 'success');
  }

  // ── Toast Helper ──────────────────────────────────────

  _toast(message, type = 'info') {
    const container = document.getElementById('toastContainer');
    const el = document.createElement('div');
    el.className = `toast toast-${type}`;
    el.textContent = message;
    container.appendChild(el);

    // Animate in
    requestAnimationFrame(() => {
      requestAnimationFrame(() => el.classList.add('show'));
    });

    // Animate out + remove
    setTimeout(() => {
      el.classList.remove('show');
      setTimeout(() => el.remove(), 320);
    }, 2600);
  }
}

/* Helper accessible globally */
function capitalize(str) {
  if (!str) return '';
  return str.charAt(0).toUpperCase() + str.slice(1);
}
