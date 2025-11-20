/*
 * ui.js
 *
 * Builds and manages the user interface for CMI – Concrete Mix Intelligence.
 * This script dynamically constructs the HTML structure for each section,
 * binds event handlers and orchestrates communication between the
 * engine, optimizer and brain modules. It also handles localization via
 * I18N and updates the status ribbon.
 */

(() => {
  // Local state
  let materials = [];
  let materialMap = new Map();
  let idealCurve = [];
  let optimizationResult = null;
  let mixResult = null;
  let currentBrainCode = '';
  let currentBrain = null;
  // DOM references
  let root;
  let canvas; // PSD chart canvas

  document.addEventListener('DOMContentLoaded', () => {
    root = document.getElementById('app-root');
    // initialize language
    I18N.setLang('en');
    // load materials & brain code from storage
    const storedMaterials = Storage.getJSON('cmi-materials');
    if (Array.isArray(storedMaterials)) {
      materials = storedMaterials;
    }
    buildMaterialMap();
    // Set default brain code from storage if any brain exists
    const brains = BrainManager.loadBrains();
    const brainCodes = Object.keys(brains);
    if (brainCodes.length > 0) {
      currentBrainCode = brainCodes[0];
      currentBrain = brains[currentBrainCode];
    }
    buildUI();
    updateStatus();
  });

  /**
   * Build material map for quick lookup.
   */
  function buildMaterialMap() {
    materialMap = new Map();
    materials.forEach((m) => {
      materialMap.set(m.id, m);
    });
  }

  /**
   * Update status ribbon values.
   */
  function updateStatus() {
    const brainSpan = document.getElementById('status-brain');
    const mixesSpan = document.getElementById('status-mixes');
    const calSpan = document.getElementById('status-calibrated');
    brainSpan.innerHTML = `${I18N.t('brainCode') || 'Brain'}: <em>${currentBrainCode || '—'}</em>`;
    const mixCount = currentBrain && currentBrain.mixes ? currentBrain.mixes.length : 0;
    mixesSpan.innerHTML = `${I18N.t('mixes') || 'Mixes'}: ${mixCount}`;
    const calibrated = currentBrain && currentBrain.slumpModel ? 'yes' : 'no';
    calSpan.innerHTML = `${I18N.t('calibrated') || 'Calibrated'}: <em>${calibrated}</em>`;
  }

  /**
   * Build the entire UI and attach event listeners.
   */
  function buildUI() {
    // clear root
    root.innerHTML = '';
    // Section 1: Materials & PSD
    const sec1 = document.createElement('section');
    sec1.className = 'panel';
    const h21 = document.createElement('h2');
    h21.setAttribute('data-i18n-key', 'materialsHeader');
    h21.textContent = I18N.t('materialsHeader');
    sec1.appendChild(h21);
    // Form
    const form = document.createElement('form');
    form.className = 'form-grid';
    // name
    form.appendChild(createLabelInput('materialsName', 'text', 'material-name'));
    // type
    const labelType = document.createElement('label');
    const spanType = document.createElement('span');
    spanType.setAttribute('data-i18n-key', 'materialsType');
    spanType.textContent = I18N.t('materialsType');
    labelType.appendChild(spanType);
    const selectType = document.createElement('select');
    selectType.id = 'material-type';
    [
      { value: 'coarse', key: 'typeCoarse' },
      { value: 'fine', key: 'typeFine' },
      { value: 'cement', key: 'typeCement' },
      { value: 'scm', key: 'typeSCM' },
    ].forEach((opt) => {
      const option = document.createElement('option');
      option.value = opt.value;
      option.textContent = I18N.t(opt.key);
      selectType.appendChild(option);
    });
    labelType.appendChild(selectType);
    form.appendChild(labelType);
    // SG
    form.appendChild(createLabelInput('materialsSG', 'number', 'material-sg', { step: '0.01' }));
    // cost
    form.appendChild(createLabelInput('materialsCost', 'number', 'material-cost', { step: '0.01' }));
    // Add/Update button
    const btnAdd = document.createElement('button');
    btnAdd.type = 'button';
    btnAdd.className = 'btn btn-primary';
    btnAdd.setAttribute('data-i18n-key', 'addMaterial');
    btnAdd.textContent = I18N.t('addMaterial');
    form.appendChild(btnAdd);
    sec1.appendChild(form);
    // Sieve analysis grid
    const sieveWrapper = document.createElement('div');
    const sieveLabel = document.createElement('h3');
    sieveLabel.setAttribute('data-i18n-key', 'sieveAnalysis');
    sieveLabel.textContent = I18N.t('sieveAnalysis');
    sieveWrapper.appendChild(sieveLabel);
    const sieveGrid = document.createElement('div');
    sieveGrid.id = 'sieve-grid';
    sieveGrid.className = 'form-grid';
    Engine.SIEVES_MM.forEach((sieve) => {
      const label = document.createElement('label');
      label.style.display = 'flex';
      label.style.flexDirection = 'column';
      const span = document.createElement('span');
      span.textContent = `${sieve} mm`;
      const input = document.createElement('input');
      input.type = 'number';
      input.min = '0';
      input.max = '100';
      input.step = '0.1';
      input.dataset.sieve = sieve;
      label.appendChild(span);
      label.appendChild(input);
      sieveGrid.appendChild(label);
    });
    sieveWrapper.appendChild(sieveGrid);
    sec1.appendChild(sieveWrapper);
    // Materials table
    const materialsList = document.createElement('div');
    const tableTitle = document.createElement('h3');
    tableTitle.setAttribute('data-i18n-key', 'materialList');
    tableTitle.textContent = I18N.t('materialList');
    materialsList.appendChild(tableTitle);
    const table = document.createElement('table');
    table.id = 'materials-table';
    const thead = document.createElement('thead');
    const trH = document.createElement('tr');
    ['materialsName', 'materialsType', 'materialsSG', 'materialsCost', 'actions'].forEach((key) => {
      const th = document.createElement('th');
      th.setAttribute('data-i18n-key', key);
      th.textContent = I18N.t(key);
      trH.appendChild(th);
    });
    thead.appendChild(trH);
    table.appendChild(thead);
    const tbody = document.createElement('tbody');
    table.appendChild(tbody);
    materialsList.appendChild(table);
    sec1.appendChild(materialsList);

    // Section 2: Target Mix & Andreassen Curve
    const sec2 = document.createElement('section');
    sec2.className = 'panel';
    const h22 = document.createElement('h2');
    h22.setAttribute('data-i18n-key', 'targetHeader');
    h22.textContent = I18N.t('targetHeader');
    sec2.appendChild(h22);
    const targetForm = document.createElement('form');
    targetForm.className = 'form-grid';
    // Concrete type
    const labelCT = document.createElement('label');
    const spanCT = document.createElement('span');
    spanCT.setAttribute('data-i18n-key', 'concreteType');
    spanCT.textContent = I18N.t('concreteType');
    labelCT.appendChild(spanCT);
    const selectCT = document.createElement('select');
    selectCT.id = 'concrete-type';
    [
      { value: 'scc', text: 'SCC' },
      { value: 'pump', text: 'Pumpable' },
      { value: 'normal', text: 'Normal' },
      { value: 'pavement', text: 'Pavement' },
    ].forEach((opt) => {
      const option = document.createElement('option');
      option.value = opt.value;
      option.textContent = opt.text;
      selectCT.appendChild(option);
    });
    labelCT.appendChild(selectCT);
    targetForm.appendChild(labelCT);
    // Dmax
    targetForm.appendChild(createLabelInput('dMax', 'number', 'd-max', { step: '1', value: '20' }));
    // Dmin
    targetForm.appendChild(createLabelInput('dMin', 'number', 'd-min', { step: '0.01', value: '0.15' }));
    // q value
    const labelQ = document.createElement('label');
    const spanQ = document.createElement('span');
    spanQ.setAttribute('data-i18n-key', 'qValue');
    spanQ.textContent = I18N.t('qValue');
    labelQ.appendChild(spanQ);
    const qInput = document.createElement('input');
    qInput.type = 'number';
    qInput.step = '0.01';
    qInput.min = '0.2';
    qInput.max = '0.4';
    qInput.id = 'q-value';
    qInput.readOnly = true;
    labelQ.appendChild(qInput);
    targetForm.appendChild(labelQ);
    // Generate button
    const btnIdeal = document.createElement('button');
    btnIdeal.type = 'button';
    btnIdeal.className = 'btn btn-secondary';
    btnIdeal.setAttribute('data-i18n-key', 'generateIdeal');
    btnIdeal.textContent = I18N.t('generateIdeal');
    targetForm.appendChild(btnIdeal);
    sec2.appendChild(targetForm);
    // Canvas
    const chartContainer = document.createElement('div');
    chartContainer.className = 'chart-container';
    canvas = document.createElement('canvas');
    canvas.width = 640;
    canvas.height = 350;
    chartContainer.appendChild(canvas);
    sec2.appendChild(chartContainer);

    // Section 3: Optimization
    const sec3 = document.createElement('section');
    sec3.className = 'panel';
    const h23 = document.createElement('h2');
    h23.setAttribute('data-i18n-key', 'optimizationHeader');
    h23.textContent = I18N.t('optimizationHeader');
    sec3.appendChild(h23);
    const optInfo = document.createElement('p');
    optInfo.setAttribute('data-i18n-key', 'selectAggregates');
    optInfo.textContent = I18N.t('selectAggregates');
    sec3.appendChild(optInfo);
    const aggListDiv = document.createElement('div');
    aggListDiv.id = 'opt-aggregates';
    aggListDiv.style.display = 'flex';
    aggListDiv.style.flexWrap = 'wrap';
    aggListDiv.style.gap = '0.5rem';
    sec3.appendChild(aggListDiv);
    const btnOptimize = document.createElement('button');
    btnOptimize.type = 'button';
    btnOptimize.className = 'btn btn-primary';
    btnOptimize.setAttribute('data-i18n-key', 'runOptimization');
    btnOptimize.textContent = I18N.t('runOptimization');
    sec3.appendChild(btnOptimize);
    const optResultsDiv = document.createElement('div');
    optResultsDiv.id = 'opt-results';
    optResultsDiv.className = 'results-box';
    sec3.appendChild(optResultsDiv);

    // Section 4: Mix Design
    const sec4 = document.createElement('section');
    sec4.className = 'panel';
    const h24 = document.createElement('h2');
    h24.setAttribute('data-i18n-key', 'mixDesignHeader');
    h24.textContent = I18N.t('mixDesignHeader');
    sec4.appendChild(h24);
    const mixForm = document.createElement('form');
    mixForm.className = 'form-grid';
    // Cement content
    mixForm.appendChild(createLabelInput('cementContent', 'number', 'cement-content', { step: '1', value: '350' }));
    // Binder type
    mixForm.appendChild(createLabelInput('binderType', 'text', 'binder-type'));
    // W/C ratio
    mixForm.appendChild(createLabelInput('wcRatio', 'number', 'wc-ratio', { step: '0.01', value: '0.45' }));
    // Air percent
    mixForm.appendChild(createLabelInput('airPercent', 'number', 'air-percent', { step: '0.1', value: '2' }));
    // Order volume
    mixForm.appendChild(createLabelInput('orderVolume', 'number', 'order-volume', { step: '1', value: '10' }));
    // Calculate button
    const btnCalcMix = document.createElement('button');
    btnCalcMix.type = 'button';
    btnCalcMix.className = 'btn btn-secondary';
    btnCalcMix.setAttribute('data-i18n-key', 'calculateMix');
    btnCalcMix.textContent = I18N.t('calculateMix');
    mixForm.appendChild(btnCalcMix);
    sec4.appendChild(mixForm);
    const mixResults = document.createElement('div');
    mixResults.id = 'mix-results';
    mixResults.className = 'results-box';
    sec4.appendChild(mixResults);
    // Experience inputs
    const expForm = document.createElement('form');
    expForm.className = 'form-grid';
    // Slump input
    expForm.appendChild(createLabelInput('slumpInput', 'number', 'slump-input', { step: '1' }));
    // Strengths
    expForm.appendChild(createLabelInput('strength2d', 'number', 'strength-2d', { step: '1' }));
    expForm.appendChild(createLabelInput('strength7d', 'number', 'strength-7d', { step: '1' }));
    expForm.appendChild(createLabelInput('strength28d', 'number', 'strength-28d', { step: '1' }));
    expForm.appendChild(createLabelInput('strength90d', 'number', 'strength-90d', { step: '1' }));
    // SP type and dosage
    expForm.appendChild(createLabelInput('spType', 'text', 'sp-type'));
    expForm.appendChild(createLabelInput('spDosage', 'number', 'sp-dosage', { step: '0.01' }));
    // Save Experience button
    const btnSaveExp = document.createElement('button');
    btnSaveExp.type = 'button';
    btnSaveExp.className = 'btn btn-primary';
    btnSaveExp.setAttribute('data-i18n-key', 'saveExperience');
    btnSaveExp.textContent = I18N.t('saveExperience');
    expForm.appendChild(btnSaveExp);
    sec4.appendChild(expForm);

    // Section 5: Factory Brain
    const sec5 = document.createElement('section');
    sec5.className = 'panel';
    const h25 = document.createElement('h2');
    h25.setAttribute('data-i18n-key', 'brainHeader');
    h25.textContent = I18N.t('brainHeader');
    sec5.appendChild(h25);
    const brainForm = document.createElement('form');
    brainForm.className = 'form-grid';
    // Brain code input
    brainForm.appendChild(createLabelInput('brainCode', 'text', 'brain-code', { value: currentBrainCode || '' }));
    // Calibrate button
    const btnCalibrate = document.createElement('button');
    btnCalibrate.type = 'button';
    btnCalibrate.className = 'btn btn-secondary';
    btnCalibrate.setAttribute('data-i18n-key', 'calibrateBrain');
    btnCalibrate.textContent = I18N.t('calibrateBrain');
    brainForm.appendChild(btnCalibrate);
    // Predict button
    const btnPredict = document.createElement('button');
    btnPredict.type = 'button';
    btnPredict.className = 'btn btn-secondary';
    btnPredict.setAttribute('data-i18n-key', 'predictPerformance');
    btnPredict.textContent = I18N.t('predictPerformance');
    brainForm.appendChild(btnPredict);
    // Save brain
    const btnSaveBrain = document.createElement('button');
    btnSaveBrain.type = 'button';
    btnSaveBrain.className = 'btn btn-secondary';
    btnSaveBrain.setAttribute('data-i18n-key', 'saveBrain');
    btnSaveBrain.textContent = I18N.t('saveBrain');
    brainForm.appendChild(btnSaveBrain);
    // Load brain
    const loadWrapper = document.createElement('div');
    loadWrapper.style.display = 'flex';
    loadWrapper.style.flexDirection = 'column';
    const loadLabel = document.createElement('span');
    loadLabel.setAttribute('data-i18n-key', 'loadBrain');
    loadLabel.textContent = I18N.t('loadBrain');
    const inputFile = document.createElement('input');
    inputFile.type = 'file';
    inputFile.accept = 'application/json';
    inputFile.style.marginTop = '0.3rem';
    loadWrapper.appendChild(loadLabel);
    loadWrapper.appendChild(inputFile);
    brainForm.appendChild(loadWrapper);
    // Reset brain
    const btnResetBrain = document.createElement('button');
    btnResetBrain.type = 'button';
    btnResetBrain.className = 'btn btn-secondary';
    btnResetBrain.setAttribute('data-i18n-key', 'resetBrain');
    btnResetBrain.textContent = I18N.t('resetBrain');
    brainForm.appendChild(btnResetBrain);
    sec5.appendChild(brainForm);
    // Predicted results
    const brainResults = document.createElement('div');
    brainResults.id = 'brain-results';
    brainResults.className = 'results-box';
    sec5.appendChild(brainResults);

    // Section 6: Reports
    const sec6 = document.createElement('section');
    sec6.className = 'panel';
    const h26 = document.createElement('h2');
    h26.setAttribute('data-i18n-key', 'reportHeader');
    h26.textContent = I18N.t('reportHeader');
    sec6.appendChild(h26);
    const btnPrint = document.createElement('button');
    btnPrint.type = 'button';
    btnPrint.className = 'btn btn-primary';
    btnPrint.setAttribute('data-i18n-key', 'printReport');
    btnPrint.textContent = I18N.t('printReport');
    sec6.appendChild(btnPrint);
    // Hidden report container for print (populated later)
    const reportDiv = document.createElement('div');
    reportDiv.id = 'report-container';
    reportDiv.style.display = 'none';
    sec6.appendChild(reportDiv);

    // Example button
    const btnExample = document.createElement('button');
    btnExample.type = 'button';
    btnExample.className = 'btn btn-secondary';
    btnExample.setAttribute('data-i18n-key', 'loadExample');
    btnExample.textContent = I18N.t('loadExample');
    // Append sections to root
    root.appendChild(sec1);
    root.appendChild(sec2);
    root.appendChild(sec3);
    root.appendChild(sec4);
    root.appendChild(sec5);
    root.appendChild(sec6);
    root.appendChild(btnExample);

    // Render materials in table & checkboxes
    renderMaterialsTable(tbody);
    renderAggregatesSelection(aggListDiv);

    // Default q based on selected type
    updateQValue();
    // Event handlers
    // Language toggle
    const langToggle = document.getElementById('lang-toggle');
    langToggle.addEventListener('click', () => {
      I18N.setLang(I18N.currentLang === 'en' ? 'ar' : 'en');
      // Also update dynamic headings again
      updateDynamicI18n(sec1);
      updateDynamicI18n(sec2);
      updateDynamicI18n(sec3);
      updateDynamicI18n(sec4);
      updateDynamicI18n(sec5);
      updateDynamicI18n(sec6);
      updateStatus();
      renderMaterialsTable(tbody);
      renderAggregatesSelection(aggListDiv);
    });
    // Add material
    btnAdd.addEventListener('click', () => {
      const name = document.getElementById('material-name').value.trim();
      const type = document.getElementById('material-type').value;
      const sgVal = parseFloat(document.getElementById('material-sg').value);
      const costVal = parseFloat(document.getElementById('material-cost').value);
      if (!name || isNaN(sgVal)) {
        alert('Please enter name and SG');
        return;
      }
      // Build passing object
      const passing = {};
      sieveGrid.querySelectorAll('input[data-sieve]').forEach((inp) => {
        const sieve = parseFloat(inp.dataset.sieve);
        const val = parseFloat(inp.value);
        passing[sieve] = isNaN(val) ? null : val;
      });
      // Check if material with same name exists
      let existing = materials.find((m) => m.name === name);
      if (existing) {
        // update existing
        existing.type = type;
        existing.sg = sgVal;
        existing.costPerTon = isNaN(costVal) ? null : costVal;
        existing.passing = passing;
      } else {
        const id = 'mat-' + Math.random().toString(36).slice(2, 9);
        const newMat = {
          id,
          name,
          type,
          sg: sgVal,
          costPerTon: isNaN(costVal) ? null : costVal,
          passing,
        };
        materials.push(newMat);
      }
      buildMaterialMap();
      Storage.setJSON('cmi-materials', materials);
      renderMaterialsTable(tbody);
      renderAggregatesSelection(aggListDiv);
      alert('Material saved');
    });
    // Load material from table actions
    table.addEventListener('click', (ev) => {
      const target = ev.target;
      if (target.tagName.toLowerCase() === 'button') {
        const action = target.dataset.action;
        const id = target.dataset.id;
        if (action === 'load') {
          const mat = materialMap.get(id);
          if (mat) {
            document.getElementById('material-name').value = mat.name;
            document.getElementById('material-type').value = mat.type;
            document.getElementById('material-sg').value = mat.sg;
            document.getElementById('material-cost').value = mat.costPerTon || '';
            sieveGrid.querySelectorAll('input[data-sieve]').forEach((inp) => {
              const sieve = parseFloat(inp.dataset.sieve);
              const val = mat.passing[sieve];
              inp.value = val != null ? val : '';
            });
          }
        } else if (action === 'delete') {
          if (confirm('Delete material?')) {
            materials = materials.filter((m) => m.id !== id);
            buildMaterialMap();
            Storage.setJSON('cmi-materials', materials);
            renderMaterialsTable(tbody);
            renderAggregatesSelection(aggListDiv);
          }
        }
      }
    });
    // Concrete type change
    selectCT.addEventListener('change', updateQValue);
    // Generate ideal curve
    btnIdeal.addEventListener('click', () => {
      const dMax = parseFloat(document.getElementById('d-max').value);
      const dMin = parseFloat(document.getElementById('d-min').value);
      const qVal = parseFloat(document.getElementById('q-value').value);
      if (isNaN(dMax) || isNaN(dMin) || isNaN(qVal) || dMax <= dMin) {
        alert('Please check Dmax, Dmin and q');
        return;
      }
      idealCurve = Engine.generateIdealCurve(Engine.SIEVES_MM, dMin, dMax, qVal);
      Engine.drawPSDChart(canvas, idealCurve, optimizationResult ? optimizationResult.combinedCurve : null);
      alert('Ideal curve generated');
    });
    // Optimization
    btnOptimize.addEventListener('click', () => {
      if (!idealCurve || idealCurve.length === 0) {
        alert('Please generate an ideal curve first');
        return;
      }
      const selectedIds = Array.from(aggListDiv.querySelectorAll('input[type="checkbox"]:checked')).map((inp) => inp.value);
      if (selectedIds.length === 0) {
        alert('Select at least one aggregate');
        return;
      }
      if (selectedIds.length > 3) {
        alert('Select up to 3 aggregates for optimization');
      }
      const res = Optimizer.optimizeGrid(selectedIds.slice(0, 3), materialMap, idealCurve, {
        step: 0.05,
        minFraction: 0.05,
        weights: { quality: 1, cost: 0.3 },
      });
      if (!res) {
        alert('Optimization failed');
        return;
      }
      optimizationResult = res;
      Engine.drawPSDChart(canvas, idealCurve, res.combinedCurve);
      // Display results
      let html = '<strong>Fractions:</strong><br />';
      selectedIds.slice(0, 3).forEach((id) => {
        const mat = materialMap.get(id);
        const f = res.fractions[id];
        html += `${mat.name}: ${(f * 100).toFixed(1)}%<br />`;
      });
      html += `<br /><strong>Error:</strong> ${res.errorGrading.toFixed(2)}<br />`;
      if (res.costPerM3) {
        html += `<strong>Cost factor:</strong> ${res.costPerM3.toFixed(2)}<br />`;
      }
      // Compute packing index: convert error to 0–1 scale (simplistic)
      const packingIndex = 1 / (1 + res.errorGrading / 1000);
      html += `<strong>${I18N.t('packingIndex')}:</strong> ${packingIndex.toFixed(3)}`;
      optResultsDiv.innerHTML = html;
      // Save packingIndex and combined curve for later
      optimizationResult.packingIndex = packingIndex;
    });
    // Calculate Mix
    btnCalcMix.addEventListener('click', () => {
      if (!optimizationResult) {
        alert('Run optimization first');
        return;
      }
      const cement = parseFloat(document.getElementById('cement-content').value);
      const sgCement = 3.15; // typical OPC SG; optionally we could make it editable
      const wc = parseFloat(document.getElementById('wc-ratio').value);
      const air = parseFloat(document.getElementById('air-percent').value);
      const binderType = document.getElementById('binder-type').value.trim();
      const orderVolume = parseFloat(document.getElementById('order-volume').value);
      if (isNaN(cement) || isNaN(wc) || isNaN(air) || isNaN(orderVolume)) {
        alert('Please fill cement, w/c, air and volume');
        return;
      }
      // Compute absolute volume
      const abs = Engine.computeAbsoluteVolume(
        cement,
        sgCement,
        wc,
        air,
        optimizationResult.fractions,
        materialMap
      );
      mixResult = {
        cement,
        water: abs.waterKgPerM3,
        aggregates: abs.aggregates,
        orderVolume,
        pasteVolume: abs.vCement + abs.vWater + abs.vAir, // simplistic paste
        packingIndex: optimizationResult.packingIndex,
        binderType,
        wOverB: wc, // simple assumption: B=Cement
      };
      // Display per m3 table
      let html = '<table><thead><tr><th>Component</th><th>kg/m³</th></tr></thead><tbody>';
      html += `<tr><td>Cement</td><td>${cement.toFixed(1)}</td></tr>`;
      html += `<tr><td>Water</td><td>${abs.waterKgPerM3.toFixed(1)}</td></tr>`;
      Object.keys(abs.aggregates).forEach((id) => {
        const mat = materialMap.get(id);
        const mass = abs.aggregates[id].massKgPerM3;
        html += `<tr><td>${mat.name}</td><td>${mass.toFixed(1)}</td></tr>`;
      });
      html += `<tr><td>Air (${air.toFixed(1)}%)</td><td>—</td></tr>`;
      html += '</tbody></table>';
      // Order volume table
      let html2 = '<table><thead><tr><th>Component</th><th>kg (order)</th></tr></thead><tbody>';
      const totalVol = orderVolume;
      html2 += `<tr><td>Cement</td><td>${(cement * totalVol).toFixed(1)}</td></tr>`;
      html2 += `<tr><td>Water</td><td>${(abs.waterKgPerM3 * totalVol).toFixed(1)}</td></tr>`;
      Object.keys(abs.aggregates).forEach((id) => {
        const mass = abs.aggregates[id].massKgPerM3 * totalVol;
        const mat = materialMap.get(id);
        html2 += `<tr><td>${mat.name}</td><td>${mass.toFixed(1)}</td></tr>`;
      });
      html2 += `<tr><td>Air (${air.toFixed(1)}%)</td><td>—</td></tr>`;
      html2 += '</tbody></table>';
      mixResults.innerHTML = `<h4>Per 1 m³</h4>${html}<br /><h4>For ${totalVol} m³</h4>${html2}`;
    });
    // Save Experience
    btnSaveExp.addEventListener('click', () => {
      if (!mixResult) {
        alert('Calculate mix first');
        return;
      }
      const slumpVal = parseFloat(document.getElementById('slump-input').value);
      const f2 = parseFloat(document.getElementById('strength-2d').value);
      const f7 = parseFloat(document.getElementById('strength-7d').value);
      const f28 = parseFloat(document.getElementById('strength-28d').value);
      const f90 = parseFloat(document.getElementById('strength-90d').value);
      const spType = document.getElementById('sp-type').value.trim();
      const spDosage = parseFloat(document.getElementById('sp-dosage').value);
      const brainCodeInput = document.getElementById('brain-code').value.trim();
      if (!brainCodeInput) {
        alert('Please enter brain code');
        return;
      }
      currentBrainCode = brainCodeInput;
      // Build experience mix
      const mixId = 'mix-' + Math.random().toString(36).slice(2, 8);
      const expMix = {
        mixId,
        brainCode: currentBrainCode,
        description: '',
        cementContent: mixResult.cement,
        binderType: mixResult.binderType || '',
        wOverB: mixResult.wOverB,
        pasteVolume: mixResult.pasteVolume,
        packingIndex: mixResult.packingIndex,
        maxAggSize: parseFloat(document.getElementById('d-max').value),
        minAggSize: parseFloat(document.getElementById('d-min').value),
        spType: spType,
        spDosage: isNaN(spDosage) ? null : spDosage,
        slump: isNaN(slumpVal) ? null : slumpVal,
        f2d: isNaN(f2) ? null : f2,
        f7d: isNaN(f7) ? null : f7,
        f28d: isNaN(f28) ? null : f28,
        f90d: isNaN(f90) ? null : f90,
        pMix: optimizationResult.combinedCurve,
        dMin: parseFloat(document.getElementById('d-min').value),
        dMax: parseFloat(document.getElementById('d-max').value),
      };
      BrainManager.addMix(currentBrainCode, expMix);
      currentBrain = BrainManager.getOrCreateBrain(currentBrainCode);
      updateStatus();
      alert('Experience mix saved to brain');
    });
    // Calibrate brain
    btnCalibrate.addEventListener('click', () => {
      const bc = document.getElementById('brain-code').value.trim();
      if (!bc) {
        alert('Enter brain code');
        return;
      }
      currentBrainCode = bc;
      currentBrain = BrainManager.getOrCreateBrain(currentBrainCode);
      const result = BrainManager.calibrateBrain(currentBrainCode);
      if (!result) {
        alert('No mixes to calibrate');
        return;
      }
      currentBrain = result;
      updateStatus();
      alert('Brain calibrated');
    });
    // Predict performance
    btnPredict.addEventListener('click', () => {
      const bc = document.getElementById('brain-code').value.trim();
      if (!bc) {
        alert('Enter brain code');
        return;
      }
      currentBrainCode = bc;
      currentBrain = BrainManager.getOrCreateBrain(currentBrainCode);
      if (!currentBrain.slumpModel) {
        alert('Calibrate brain first');
        return;
      }
      if (!mixResult) {
        alert('Calculate mix first');
        return;
      }
      // predicted slump
      const features = {
        pasteVolume: mixResult.pasteVolume,
        wOverB: mixResult.wOverB,
        spDosage: parseFloat(document.getElementById('sp-dosage').value) || 0,
        packingIndex: mixResult.packingIndex,
      };
      const predictedSlump = BrainManager.predictSlump(currentBrain, features);
      // predicted strength
      let targetF28 = parseFloat(document.getElementById('strength-28d').value);
      if (isNaN(targetF28) || targetF28 <= 0) {
        // estimate f28 from cement & w/c ratio (rough heuristic): f28 ≈ 15 + 1.5*cementContent/100 - 10*w/c
        targetF28 = 15 + 1.5 * (mixResult.cement / 100) - 10 * mixResult.wOverB;
        if (targetF28 < 5) targetF28 = 5;
      }
      const predictedStrength = BrainManager.predictStrength(currentBrain, targetF28);
      // Display
      let html = '';
      html += `<strong>${I18N.t('predictedSlump')}:</strong> ${predictedSlump ? predictedSlump.toFixed(1) : '--'}<br />`;
      html += `<strong>${I18N.t('predictedStrength')}</strong><br />`;
      html += `f2: ${predictedStrength ? predictedStrength.f2d.toFixed(1) : '--'} MPa<br />`;
      html += `f7: ${predictedStrength ? predictedStrength.f7d.toFixed(1) : '--'} MPa<br />`;
      html += `f28: ${predictedStrength ? predictedStrength.f28d.toFixed(1) : '--'} MPa<br />`;
      html += `f90: ${predictedStrength ? predictedStrength.f90d.toFixed(1) : '--'} MPa`;
      brainResults.innerHTML = html;
    });
    // Save brain
    btnSaveBrain.addEventListener('click', () => {
      const bc = document.getElementById('brain-code').value.trim();
      if (!bc) {
        alert('Enter brain code');
        return;
      }
      const brains = BrainManager.loadBrains();
      const brain = brains[bc];
      if (!brain) {
        alert('No brain found');
        return;
      }
      Storage.downloadJSON(brain, `${bc}.json`);
    });
    // Load brain
    inputFile.addEventListener('change', (ev) => {
      const file = ev.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const obj = JSON.parse(e.target.result);
          if (!obj || !obj.brainCode) {
            alert('Invalid brain file');
            return;
          }
          const brains = BrainManager.loadBrains();
          brains[obj.brainCode] = obj;
          BrainManager.saveBrains(brains);
          currentBrainCode = obj.brainCode;
          currentBrain = obj;
          updateStatus();
          alert('Brain loaded');
        } catch (err) {
          alert('Error loading file: ' + err.message);
        }
      };
      reader.readAsText(file);
    });
    // Reset brain
    btnResetBrain.addEventListener('click', () => {
      const bc = document.getElementById('brain-code').value.trim();
      if (!bc) {
        alert('Enter brain code');
        return;
      }
      if (confirm('Reset brain and delete mixes?')) {
        BrainManager.resetBrain(bc);
        currentBrainCode = bc;
        currentBrain = BrainManager.getOrCreateBrain(bc);
        updateStatus();
        brainResults.innerHTML = '';
        alert('Brain reset');
      }
    });
    // Print report
    btnPrint.addEventListener('click', () => {
      if (!mixResult || !optimizationResult || !idealCurve) {
        alert('You need to generate ideal curve, optimization and mix design first');
        return;
      }
      // Build report HTML inside reportDiv
      buildReport(reportDiv);
      // Show report and print
      reportDiv.style.display = 'block';
      window.print();
      reportDiv.style.display = 'none';
    });
    // Load example
    btnExample.addEventListener('click', () => {
      try {
        // Use the global SAMPLE_DATA variable defined in sample-data.js. When running via file:// this avoids CORS issues.
        const data = typeof SAMPLE_DATA !== 'undefined' ? SAMPLE_DATA : null;
        if (!data) {
          alert('No sample data available');
          return;
        }
        // Set materials and store them
        materials = data.materials || [];
        buildMaterialMap();
        Storage.setJSON('cmi-materials', materials);
        // Set brains from sample data
        if (data.brains) {
          const brains = BrainManager.loadBrains();
          Object.keys(data.brains).forEach((code) => {
            brains[code] = data.brains[code];
          });
          BrainManager.saveBrains(brains);
          // Pick first brain
          currentBrainCode = Object.keys(data.brains)[0];
          currentBrain = data.brains[currentBrainCode];
        }
        // Apply settings: concrete type and sieve limits
        if (data.settings) {
          document.getElementById('concrete-type').value = data.settings.concreteType;
          document.getElementById('d-max').value = data.settings.dMax;
          document.getElementById('d-min').value = data.settings.dMin;
          updateQValue();
          idealCurve = Engine.generateIdealCurve(
            Engine.SIEVES_MM,
            parseFloat(data.settings.dMin),
            parseFloat(data.settings.dMax),
            parseFloat(document.getElementById('q-value').value)
          );
        }
        // Render UI lists
        renderMaterialsTable(tbody);
        renderAggregatesSelection(aggListDiv);
        updateStatus();
        // Draw the PSD chart for visual demonstration
        if (typeof Engine.drawPSDChart === 'function') {
          Engine.drawPSDChart(canvas, idealCurve, null);
        } else {
          // fallback to drawCurves if drawPSDChart missing
          Engine.drawCurves(canvas, Engine.SIEVES_MM, idealCurve);
        }
        // Auto calibrate the example brain so predictions are ready
        if (currentBrainCode) {
          BrainManager.calibrateBrain(currentBrainCode);
          updateStatus();
        }
        alert(I18N.t('exampleWarning'));
      } catch (err) {
        alert('Failed to load example: ' + err);
      }
    });
  }

  /**
   * Create a label + input combination with translation.
   * @param {string} key - translation key for label
   * @param {string} type - input type
   * @param {string} id - element id
   * @param {Object} attrs - additional attributes
   * @returns {HTMLElement}
   */
  function createLabelInput(key, type, id, attrs = {}) {
    const label = document.createElement('label');
    const span = document.createElement('span');
    span.setAttribute('data-i18n-key', key);
    span.textContent = I18N.t(key);
    label.appendChild(span);
    const input = document.createElement('input');
    input.type = type;
    input.id = id;
    Object.keys(attrs).forEach((prop) => {
      input.setAttribute(prop, attrs[prop]);
    });
    label.appendChild(input);
    return label;
  }

  /**
   * Update q value based on selected concrete type.
   */
  function updateQValue() {
    const type = document.getElementById('concrete-type').value;
    let q;
    switch (type) {
      case 'scc':
        q = 0.24;
        break;
      case 'pump':
        q = 0.27;
        break;
      case 'pavement':
        q = 0.34;
        break;
      case 'normal':
      default:
        q = 0.30;
        break;
    }
    const qInput = document.getElementById('q-value');
    if (qInput) qInput.value = q.toFixed(2);
  }

  /**
   * Render materials table body.
   */
  function renderMaterialsTable(tbody) {
    tbody.innerHTML = '';
    materials.forEach((mat) => {
      const tr = document.createElement('tr');
      const tdName = document.createElement('td');
      tdName.textContent = mat.name;
      const tdType = document.createElement('td');
      tdType.textContent = I18N.t('type' + capitalize(mat.type));
      const tdSG = document.createElement('td');
      tdSG.textContent = mat.sg != null ? mat.sg.toFixed(2) : '';
      const tdCost = document.createElement('td');
      tdCost.textContent = mat.costPerTon != null ? mat.costPerTon.toFixed(2) : '';
      const tdActions = document.createElement('td');
      const btnLoad = document.createElement('button');
      btnLoad.type = 'button';
      btnLoad.className = 'btn btn-small btn-secondary';
      btnLoad.dataset.action = 'load';
      btnLoad.dataset.id = mat.id;
      btnLoad.textContent = I18N.t('loadBtn');
      const btnDel = document.createElement('button');
      btnDel.type = 'button';
      btnDel.className = 'btn btn-small btn-secondary';
      btnDel.dataset.action = 'delete';
      btnDel.dataset.id = mat.id;
      btnDel.style.marginLeft = '0.25rem';
      btnDel.textContent = I18N.t('deleteBtn');
      tdActions.appendChild(btnLoad);
      tdActions.appendChild(btnDel);
      tr.appendChild(tdName);
      tr.appendChild(tdType);
      tr.appendChild(tdSG);
      tr.appendChild(tdCost);
      tr.appendChild(tdActions);
      tbody.appendChild(tr);
    });
  }

  /**
   * Render aggregate selection checkboxes.
   */
  function renderAggregatesSelection(container) {
    container.innerHTML = '';
    materials.forEach((mat) => {
      if (mat.type === 'coarse' || mat.type === 'fine') {
        const wrapper = document.createElement('div');
        wrapper.className = 'opt-chip';
        const label = document.createElement('label');
        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.value = mat.id;
        label.appendChild(checkbox);
        const span = document.createElement('span');
        span.textContent = `${mat.name} (${I18N.t('type' + capitalize(mat.type))})`;
        label.appendChild(span);
        wrapper.appendChild(label);
        container.appendChild(wrapper);
      }
    });
  }

  /**
   * Capitalize string
   */
  function capitalize(str) {
    return str.charAt(0).toUpperCase() + str.slice(1);
  }

  /**
   * Update dynamic i18n for elements inside a container.
   */
  function updateDynamicI18n(container) {
    container.querySelectorAll('[data-i18n-key]').forEach((el) => {
      const key = el.getAttribute('data-i18n-key');
      el.textContent = I18N.t(key);
    });
  }

  /**
   * Build a printable report for the current mix design.
   * @param {HTMLElement} container
   */
  function buildReport(container) {
    container.innerHTML = '';
    // Header
    const header = document.createElement('div');
    header.style.textAlign = 'center';
    // Logo
    const logo = document.createElement('img');
    logo.src = 'assets/secret-cement-logo.svg';
    logo.style.width = '80px';
    header.appendChild(logo);
    const title = document.createElement('h2');
    title.textContent = I18N.t('appTitle') + ' – ' + I18N.t('appTagline');
    header.appendChild(title);
    const dev = document.createElement('p');
    dev.innerHTML = `${I18N.t('preparedBy')}: Mr. Fadi M. Darwesh – QC & R & D Specialist`;
    header.appendChild(dev);
    container.appendChild(header);
    // Info
    const info = document.createElement('p');
    info.innerHTML = `<strong>Brain:</strong> ${currentBrainCode || '—'} &nbsp; <strong>Date:</strong> ${new Date().toLocaleDateString()}`;
    container.appendChild(info);
    // PSD chart snapshot – draw into temporary canvas sized for print
    const tempCanvas = document.createElement('canvas');
    tempCanvas.width = 640;
    tempCanvas.height = 300;
    Engine.drawPSDChart(tempCanvas, idealCurve, optimizationResult.combinedCurve);
    container.appendChild(tempCanvas);
    // Mix proportions table
    const mixTableDiv = document.createElement('div');
    mixTableDiv.innerHTML = document.getElementById('mix-results').innerHTML;
    container.appendChild(mixTableDiv);
    // Aggregate fractions
    const aggDiv = document.createElement('div');
    let html = '<h4>Aggregate Fractions</h4><table><thead><tr><th>Material</th><th>Fraction (%)</th></tr></thead><tbody>';
    Object.keys(optimizationResult.fractions).forEach((id) => {
      const mat = materialMap.get(id);
      const frac = optimizationResult.fractions[id] * 100;
      html += `<tr><td>${mat.name}</td><td>${frac.toFixed(1)}</td></tr>`;
    });
    html += '</tbody></table>';
    aggDiv.innerHTML = html;
    container.appendChild(aggDiv);
    // Predicted performance if available
    if (document.getElementById('brain-results').innerHTML.trim()) {
      const perfDiv = document.createElement('div');
      perfDiv.innerHTML = '<h4>' + I18N.t('predictedPerformance') + '</h4>' + document.getElementById('brain-results').innerHTML;
      container.appendChild(perfDiv);
    }
    // Footer
    const foot = document.createElement('p');
    foot.style.marginTop = '1rem';
    foot.innerHTML = `${I18N.t('preparedBy')}: Mr. Fadi M. Darwesh – QC & R & D Specialist`;
    container.appendChild(foot);
  }

})();