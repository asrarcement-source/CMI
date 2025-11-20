/*
 * optimizer.js
 *
 * This module implements optimization routines for selecting optimal
 * aggregate proportions to match a target particle size distribution (PSD)
 * defined by the Modified Andreassen model. A simple grid search
 * algorithm scans combinations of up to three selected aggregates.
 * It can also estimate the best q-value that approximates an existing
 * combined PSD using the error minimization technique.
 */

(() => {
  const Optimizer = {};

  /**
   * Compute the combined PSD for a given set of aggregates and fractions.
   * @param {string[]} materialIds - IDs of selected materials
   * @param {Map<string, Object>} materialMap - Map of material id → material
   * @param {Object.<string, number>} fractions - Fractions per material id (sum=1)
   * @returns {Array<{d:number, P:number}>}
   */
  function computeCombinedPSD(materialIds, materialMap, fractions) {
    const sieves = Engine.SIEVES_MM;
    return sieves.map((d) => {
      let P = 0;
      materialIds.forEach((id) => {
        const mat = materialMap.get(id);
        const f = fractions[id] || 0;
        const pVal = mat && mat.passing && mat.passing[d] != null ? mat.passing[d] : 0;
        P += f * pVal;
      });
      return { d, P };
    });
  }

  /**
   * Compute grading error (sum of squared differences) between a combined PSD and an ideal PSD.
   * Both arrays must be sorted by sieve size and have same length.
   * @param {Array<{d:number,P:number}>} combined
   * @param {Array<{d:number,P:number}>} ideal
   * @returns {number}
   */
  /**
   * Compute grading error (sum of squared differences) between a combined PSD
   * and an ideal PSD. If the two curves differ in length, missing points in
   * either curve are treated as zero. This prevents TypeErrors when ideal
   * curves are shorter due to dMin/dMax filtering.
   *
   * @param {Array<{d:number,P:number}>} combined - Combined PSD values for all sieves
   * @param {Array<{d:number,P:number}>} ideal - Ideal PSD values (may be shorter)
   * @returns {number} Sum of squared differences
   */
  function computeGradingError(combined, ideal) {
    let err = 0;
    const maxLen = Math.max(combined.length, ideal.length);
    for (let i = 0; i < maxLen; i++) {
      const combinedP = combined[i] && combined[i].P != null ? combined[i].P : 0;
      const idealP = ideal[i] && ideal[i].P != null ? ideal[i].P : 0;
      const diff = combinedP - idealP;
      err += diff * diff;
    }
    return err;
  }

  /**
   * Perform grid search to find optimal fractions for up to 3 aggregates.
   * @param {string[]} materialIds - Selected material IDs (length 1–3)
   * @param {Map<string, Object>} materialMap - Map of material id → material
   * @param {Array<{d:number,P:number}>} idealCurve - Target PSD curve
   * @param {Object} options - Optional options: step (0–1), minFraction, weights {quality, cost}
   * @returns {Object|null} result with best fractions, error and combined curve
   */
  function optimizeGrid(materialIds, materialMap, idealCurve, options = {}) {
    const n = materialIds.length;
    if (n === 0) return null;
    // Only support up to 3 materials for now
    if (n > 3) {
      console.warn('Optimizer supports up to 3 materials.');
      return null;
    }
    const step = options.step || 0.05;
    const minFraction = options.minFraction || 0;
    const wQuality = options.weights ? options.weights.quality || 1 : 1;
    const wCost = options.weights ? options.weights.cost || 0 : 0;
    let best = null;
    // Precompute cost per m3 for each material: costPerTon / sg
    const costPerM3 = {};
    materialIds.forEach((id) => {
      const mat = materialMap.get(id);
      if (mat && mat.costPerTon && mat.sg) {
        costPerM3[id] = (mat.costPerTon / mat.sg);
      } else {
        costPerM3[id] = 0;
      }
    });
    // Generate combinations
    const fractions = {};
    function setFractions(arr) {
      for (let i = 0; i < n; i++) {
        fractions[materialIds[i]] = arr[i];
      }
    }
    function gridSearchRecursive(i, remaining, arr) {
      if (i === n - 1) {
        const fi = remaining;
        if (fi < minFraction || fi > 1) return;
        const candidate = arr.slice();
        candidate.push(fi);
        setFractions(candidate);
        evaluateCandidate(fractions);
        return;
      }
      for (let f = minFraction; f <= remaining - minFraction * (n - i - 1) + 1e-9; f += step) {
        const nextRemaining = remaining - f;
        const candidate = arr.slice();
        candidate.push(parseFloat(f.toFixed(4)));
        gridSearchRecursive(i + 1, nextRemaining, candidate);
      }
    }
    function evaluateCandidate(fracs) {
      const combined = computeCombinedPSD(materialIds, materialMap, fracs);
      // Align combined to ideal length (only same sieve positions)
      const idealTruncated = idealCurve.map((pt) => pt);
      const error = computeGradingError(combined, idealTruncated);
      // Compute cost
      let cost = 0;
      materialIds.forEach((id) => {
        cost += fracs[id] * costPerM3[id];
      });
      // Normalize cost roughly to [0,100] by dividing by max cost across materials (approx)
      // Note: cost normalization is rudimentary; if all costPerM3 are zero, cost stays zero.
      let normCost = cost;
      if (wCost > 0) {
        let maxC = 0;
        Object.values(costPerM3).forEach((c) => {
          if (c > maxC) maxC = c;
        });
        if (maxC > 0) {
          normCost = cost / maxC * 100;
        }
      }
      const objective = wQuality * error + wCost * normCost;
      if (!best || objective < best.objective) {
        best = {
          fractions: { ...fracs },
          errorGrading: error,
          costPerM3: cost,
          objective,
          combinedCurve: combined,
        };
      }
    }
    gridSearchRecursive(0, 1.0, []);
    return best;
  }

  /**
   * Estimate the q-value that best fits a given combined PSD using the Modified Andreassen model.
   * @param {Array<{d:number,P:number}>} pMix - Combined PSD (same sieves as ideal)
   * @param {number} dMin - Minimum particle size
   * @param {number} dMax - Maximum particle size
   * @returns {number} q-best in [0.2,0.4]
   */
  function estimateBestQForMix(pMix, dMin, dMax) {
    // Evaluate q from 0.2 to 0.4 (inclusive) by 0.01 increments
    let bestQ = 0.24;
    let bestErr = Infinity;
    for (let q = 0.2; q <= 0.4 + 1e-9; q += 0.01) {
      const ideal = Engine.generateIdealCurve(Engine.SIEVES_MM, dMin, dMax, parseFloat(q.toFixed(4)));
      // Align pMix and ideal by matching sieves positions
      const error = computeGradingError(pMix, ideal);
      if (error < bestErr) {
        bestErr = error;
        bestQ = parseFloat(q.toFixed(4));
      }
    }
    return bestQ;
  }

  // Expose API
  Optimizer.computeCombinedPSD = computeCombinedPSD;
  Optimizer.computeGradingError = computeGradingError;
  Optimizer.optimizeGrid = optimizeGrid;
  Optimizer.estimateBestQForMix = estimateBestQForMix;

  window.Optimizer = Optimizer;
})();