/*
 * engine.js
 *
 * This module houses the core scientific functions for Concrete Mix Intelligence.
 * It defines sieve sets, computes the Modified Andreassen distribution, draws
 * particle size distribution (PSD) charts and performs the absolute volume
 * calculations for mix design. All functions are attached to a global
 * `Engine` object on the window for ease of access by other modules.
 */

(() => {
  const Engine = {};

  // Standard sieve sizes in mm used throughout the application.
  const SIEVES_MM = [
    37.5,
    25,
    20,
    14,
    10,
    4.75,
    2.36,
    1.18,
    0.6,
    0.3,
    0.15,
  ];

  /**
   * Compute the Modified Andreassen percent passing for a given sieve size.
   * @param {number} d - The sieve size (mm).
   * @param {number} dMin - Minimum particle size (mm).
   * @param {number} dMax - Maximum particle size (mm).
   * @param {number} q - Distribution modulus (0.2–0.4).
   * @returns {number} P(d) in percentage [0,100]
   */
  function andreassenP(d, dMin, dMax, q) {
    if (d <= dMin) return 0;
    if (d >= dMax) return 100;
    const numerator = Math.pow(d, q) - Math.pow(dMin, q);
    const denominator = Math.pow(dMax, q) - Math.pow(dMin, q);
    return (numerator / denominator) * 100;
  }

  /**
   * Generate an ideal PSD curve for the given sieve sizes.
   * @param {number[]} sieves - Array of sieve sizes (mm).
   * @param {number} dMin - Minimum particle size (mm).
   * @param {number} dMax - Maximum particle size (mm).
   * @param {number} q - Distribution modulus.
   * @returns {Array<{d:number,P:number}>}
   */
  function generateIdealCurve(sieves, dMin, dMax, q) {
    return sieves
      .filter((d) => d >= dMin && d <= dMax)
      .map((d) => ({ d, P: andreassenP(d, dMin, dMax, q) }));
  }

  /**
   * Draw PSD curves on a canvas using pseudo-logarithmic x-axis.
   * @param {HTMLCanvasElement} canvas
   * @param {Array<{d:number,P:number}>} idealCurve
   * @param {Array<{d:number,P:number}>} actualCurve
   */
  function drawPSDChart(canvas, idealCurve = [], actualCurve = []) {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    // Clear
    ctx.clearRect(0, 0, w, h);
    // Background
    ctx.fillStyle = '#020617';
    ctx.fillRect(0, 0, w, h);
    // Margins
    const marginLeft = 50;
    const marginBottom = 40;
    const marginTop = 20;
    const marginRight = 20;
    // Draw axes
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(marginLeft, marginTop);
    ctx.lineTo(marginLeft, h - marginBottom);
    ctx.lineTo(w - marginRight, h - marginBottom);
    ctx.stroke();
    // Y-axis ticks 0-100
    ctx.fillStyle = '#9ca3af';
    ctx.font = '10px sans-serif';
    for (let p = 0; p <= 100; p += 20) {
      const y = h - marginBottom - ((h - marginTop - marginBottom) * p) / 100;
      ctx.beginPath();
      ctx.moveTo(marginLeft - 3, y);
      ctx.lineTo(marginLeft, y);
      ctx.stroke();
      ctx.fillText(p.toString(), 5, y + 3);
    }
    // X-axis (log-like spacing) using all sieves for scale
    const allSieves = SIEVES_MM;
    const logMin = Math.log10(allSieves[allSieves.length - 1]);
    const logMax = Math.log10(allSieves[0]);
    function xForD(d) {
      const ratio = (Math.log10(d) - logMin) / (logMax - logMin);
      return marginLeft + ratio * (w - marginLeft - marginRight);
    }
    // Draw ideal curve (dashed)
    if (idealCurve && idealCurve.length) {
      ctx.setLineDash([5, 5]);
      ctx.strokeStyle = '#22c55e';
      ctx.lineWidth = 2;
      ctx.beginPath();
      idealCurve.forEach((pt, idx) => {
        const x = xForD(pt.d);
        const y = h - marginBottom - ((h - marginTop - marginBottom) * pt.P) / 100;
        if (idx === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();
      ctx.setLineDash([]);
    }
    // Draw actual curve (solid)
    if (actualCurve && actualCurve.length) {
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      actualCurve.forEach((pt, idx) => {
        const x = xForD(pt.d);
        const y = h - marginBottom - ((h - marginTop - marginBottom) * pt.P) / 100;
        if (idx === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();
    }
    // Draw legend
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '11px sans-serif';
    ctx.fillText('Ideal curve', w - marginRight - 110, marginTop + 10);
    ctx.fillText('Actual curve', w - marginRight - 110, marginTop + 25);
    ctx.strokeStyle = '#22c55e';
    ctx.beginPath();
    ctx.moveTo(w - marginRight - 120, marginTop + 7);
    ctx.lineTo(w - marginRight - 100, marginTop + 7);
    ctx.stroke();
    ctx.strokeStyle = '#38bdf8';
    ctx.beginPath();
    ctx.moveTo(w - marginRight - 120, marginTop + 22);
    ctx.lineTo(w - marginRight - 100, marginTop + 22);
    ctx.stroke();
  }

  /**
   * Compute absolute volume mix proportions.
   * @param {number} cementKgPerM3 - Cement content (kg/m³)
   * @param {number} sgCement - Specific gravity of cement
   * @param {number} waterCementRatio - Water-to-cement ratio (W/C or W/B)
   * @param {number} airPercent - Entrapped air percentage (0–10)
   * @param {Object.<string, number>} aggFractions - Fractions for each material id (sum=1)
   * @param {Map<string, Object>} materialMap - Map of material id to material object
   * @returns {Object} - Contains waterKgPerM3, volumes for each phase and masses for each aggregate
   */
  function computeAbsoluteVolume(
    cementKgPerM3,
    sgCement,
    waterCementRatio,
    airPercent,
    aggFractions,
    materialMap
  ) {
    const result = {};
    const waterKgPerM3 = cementKgPerM3 * waterCementRatio;
    const vCement = cementKgPerM3 / (sgCement * 1000);
    const vWater = waterKgPerM3 / 1000;
    const vAir = (airPercent / 100);
    let vAgg = 1 - (vCement + vWater + vAir);
    if (vAgg < 0) vAgg = 0;
    result.cementKgPerM3 = cementKgPerM3;
    result.waterKgPerM3 = waterKgPerM3;
    result.vCement = vCement;
    result.vWater = vWater;
    result.vAir = vAir;
    result.vAggregates = vAgg;
    result.aggregates = {};
    Object.keys(aggFractions).forEach((matId) => {
      const f = aggFractions[matId];
      const mat = materialMap.get(matId);
      if (!mat || !mat.sg) return;
      const v_i = vAgg * f;
      const mass_i = v_i * mat.sg * 1000;
      result.aggregates[matId] = {
        fraction: f,
        volume: v_i,
        massKgPerM3: mass_i,
      };
    });
    return result;
  }

  // Expose API
  Engine.SIEVES_MM = SIEVES_MM;
  Engine.andreassenP = andreassenP;
  Engine.generateIdealCurve = generateIdealCurve;
  Engine.drawPSDChart = drawPSDChart;
  Engine.computeAbsoluteVolume = computeAbsoluteVolume;

  window.Engine = Engine;
})();