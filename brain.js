/*
 * brain.js
 *
 * This module manages the "Factory Brain" concept. A brain is an object
 * keyed by a brainCode that stores up to N experience mixes, performs
 * calibration to derive q-profiles, slump prediction models and strength
 * curves, and provides prediction functions for new mix designs. Brains
 * are persisted in localStorage via Storage.js.
 */

(() => {
  const BrainManager = {};
  const BRAINS_KEY = 'cmi-brains';

  // Helper: load all brains from storage
  function loadBrains() {
    return Storage.getJSON(BRAINS_KEY) || {};
  }
  // Helper: persist all brains to storage
  function saveBrains(brains) {
    Storage.setJSON(BRAINS_KEY, brains);
  }

  /**
   * Get or create a brain by its code.
   * @param {string} brainCode
   * @returns {Object} brain
   */
  function getOrCreateBrain(brainCode) {
    if (!brainCode) return null;
    const brains = loadBrains();
    let brain = brains[brainCode];
    if (!brain) {
      brain = {
        brainCode,
        createdAt: new Date().toISOString(),
        mixes: [],
        qProfile: null,
        slumpModel: null,
        strengthModel: null,
      };
      brains[brainCode] = brain;
      saveBrains(brains);
    }
    return brain;
  }

  /**
   * Add an experience mix to a brain. If brain does not exist, create it.
   * The mix should already include all relevant fields (see documentation).
   * @param {string} brainCode
   * @param {Object} mix
   */
  function addMix(brainCode, mix) {
    const brains = loadBrains();
    const brain = brains[brainCode] || getOrCreateBrain(brainCode);
    brain.mixes.push(mix);
    brains[brainCode] = brain;
    saveBrains(brains);
    return brain;
  }

  /**
   * Reset a brain: clear mixes and calibration results.
   * @param {string} brainCode
   * @returns {Object} reset brain
   */
  function resetBrain(brainCode) {
    const brains = loadBrains();
    let brain = brains[brainCode];
    if (!brain) {
      brain = getOrCreateBrain(brainCode);
    }
    brain.mixes = [];
    brain.qProfile = null;
    brain.slumpModel = null;
    brain.strengthModel = null;
    brains[brainCode] = brain;
    saveBrains(brains);
    return brain;
  }

  /**
   * Perform calibration for a brain: compute q-profile, slump regression and strength ratios.
   * @param {string} brainCode
   * @returns {Object|null} brain after calibration or null if no mixes
   */
  function calibrateBrain(brainCode) {
    const brains = loadBrains();
    const brain = brains[brainCode];
    if (!brain || brain.mixes.length === 0) {
      return null;
    }
    // 1) q calibration
    const qValues = [];
    brain.mixes.forEach((mix) => {
      if (mix.pMix && mix.dMin != null && mix.dMax != null) {
        const qBest = Optimizer.estimateBestQForMix(mix.pMix, mix.dMin, mix.dMax);
        qValues.push(qBest);
      }
    });
    let recommendedQ = null;
    if (qValues.length > 0) {
      const sumQ = qValues.reduce((a, b) => a + b, 0);
      recommendedQ = sumQ / qValues.length;
    }
    brain.qProfile = {
      recommendedQ: recommendedQ,
      qValuesPerMix: qValues,
    };
    // 2) Slump model: multiple linear regression
    // features: [1, pasteVolume, wOverB, spDosage, packingIndex]
    const mixesForRegression = brain.mixes.filter(
      (m) => m.slump != null && m.pasteVolume != null && m.wOverB != null && m.spDosage != null && m.packingIndex != null
    );
    let slumpModel = null;
    if (mixesForRegression.length >= 2) {
      slumpModel = buildSlumpModel(mixesForRegression);
    }
    brain.slumpModel = slumpModel;
    // 3) Strength model: ratio f(t)/f28
    const strengthModel = buildStrengthModel(brain.mixes);
    brain.strengthModel = strengthModel;
    brains[brainCode] = brain;
    saveBrains(brains);
    return brain;
  }

  /**
   * Build slump model using multiple linear regression (ordinary least squares).
   * @param {Array<Object>} mixes
   * @returns {Object} {coefficients: {a0..a4}, r2: number}
   */
  function buildSlumpModel(mixes) {
    const n = mixes.length;
    const X = [];
    const y = [];
    mixes.forEach((mix) => {
      const row = [1, mix.pasteVolume, mix.wOverB, mix.spDosage, mix.packingIndex];
      X.push(row);
      y.push(mix.slump);
    });
    // Compute (X^T X) and (X^T y)
    const XT = transpose(X);
    const XT_X = multiplyMatrices(XT, X);
    const XT_y = multiplyMatrixVector(XT, y);
    // Solve linear system XT_X * w = XT_y via Gaussian elimination
    const coeffs = solveLinearSystem(XT_X, XT_y);
    // Compute predictions and r2
    const yMean = y.reduce((a, b) => a + b, 0) / n;
    let ssTot = 0;
    let ssRes = 0;
    for (let i = 0; i < n; i++) {
      const predicted = dotProduct(coeffs, X[i]);
      const diff = y[i] - predicted;
      ssRes += diff * diff;
      const diffTot = y[i] - yMean;
      ssTot += diffTot * diffTot;
    }
    const r2 = ssTot > 0 ? 1 - ssRes / ssTot : 0;
    return {
      coefficients: {
        a0: coeffs[0],
        a1: coeffs[1],
        a2: coeffs[2],
        a3: coeffs[3],
        a4: coeffs[4],
      },
      r2,
    };
  }

  /**
   * Build strength model ratios from mixes. Computes average ratios f2/f28, f7/f28, f90/f28.
   * @param {Array<Object>} mixes
   * @returns {Object} {ratios: {"2": number, "7": number, "28": 1, "90": number}}
   */
  function buildStrengthModel(mixes) {
    let sum2 = 0,
      count2 = 0;
    let sum7 = 0,
      count7 = 0;
    let sum90 = 0,
      count90 = 0;
    mixes.forEach((mix) => {
      if (mix.f28d != null) {
        if (mix.f2d != null) {
          sum2 += mix.f2d / mix.f28d;
          count2++;
        }
        if (mix.f7d != null) {
          sum7 += mix.f7d / mix.f28d;
          count7++;
        }
        if (mix.f90d != null) {
          sum90 += mix.f90d / mix.f28d;
          count90++;
        }
      }
    });
    const ratios = {
      '2': count2 > 0 ? sum2 / count2 : 0.6,
      '7': count7 > 0 ? sum7 / count7 : 0.8,
      '28': 1,
      '90': count90 > 0 ? sum90 / count90 : 1.1,
    };
    return { ratios };
  }

  // Linear algebra utilities
  function transpose(A) {
    return A[0].map((_, i) => A.map((row) => row[i]));
  }
  function multiplyMatrices(A, B) {
    const m = A.length;
    const n = B[0].length;
    const k = B.length;
    const result = new Array(m);
    for (let i = 0; i < m; i++) {
      result[i] = new Array(n).fill(0);
      for (let j = 0; j < n; j++) {
        let sum = 0;
        for (let t = 0; t < k; t++) {
          sum += A[i][t] * B[t][j];
        }
        result[i][j] = sum;
      }
    }
    return result;
  }
  function multiplyMatrixVector(A, v) {
    const m = A.length;
    const n = v.length;
    const result = new Array(m).fill(0);
    for (let i = 0; i < m; i++) {
      let sum = 0;
      for (let j = 0; j < n; j++) {
        sum += A[i][j] * v[j];
      }
      result[i] = sum;
    }
    return result;
  }
  function dotProduct(a, b) {
    let sum = 0;
    for (let i = 0; i < a.length; i++) sum += a[i] * b[i];
    return sum;
  }
  /**
   * Solve linear system A·x = b using Gaussian elimination with partial pivoting.
   * @param {Array<Array<number>>} A
   * @param {Array<number>} b
   * @returns {Array<number>} x
   */
  function solveLinearSystem(A, b) {
    const n = A.length;
    // Augment A with b
    const M = A.map((row, i) => row.concat([b[i]]));
    for (let i = 0; i < n; i++) {
      // Pivot
      let maxRow = i;
      for (let k = i + 1; k < n; k++) {
        if (Math.abs(M[k][i]) > Math.abs(M[maxRow][i])) maxRow = k;
      }
      // Swap rows
      const temp = M[i];
      M[i] = M[maxRow];
      M[maxRow] = temp;
      // Eliminate below
      for (let k = i + 1; k < n; k++) {
        const factor = M[k][i] / M[i][i];
        for (let j = i; j <= n; j++) {
          M[k][j] -= factor * M[i][j];
        }
      }
    }
    // Back substitution
    const x = new Array(n).fill(0);
    for (let i = n - 1; i >= 0; i--) {
      let sum = M[i][n];
      for (let j = i + 1; j < n; j++) {
        sum -= M[i][j] * x[j];
      }
      x[i] = M[i][i] !== 0 ? sum / M[i][i] : 0;
    }
    return x;
  }

  /**
   * Predict slump using calibrated brain and given features.
   * @param {Object} brain
   * @param {Object} features {pasteVolume,wOverB,spDosage,packingIndex}
   * @returns {number|null}
   */
  function predictSlump(brain, features) {
    if (!brain || !brain.slumpModel) return null;
    const c = brain.slumpModel.coefficients;
    const value =
      c.a0 +
      c.a1 * features.pasteVolume +
      c.a2 * features.wOverB +
      c.a3 * features.spDosage +
      c.a4 * features.packingIndex;
    return value;
  }
  /**
   * Predict strength curve given brain ratios and target f28 (MPa).
   * @param {Object} brain
   * @param {number} f28target
   * @returns {Object|null}
   */
  function predictStrength(brain, f28target) {
    if (!brain || !brain.strengthModel) return null;
    const r = brain.strengthModel.ratios;
    return {
      f2d: r['2'] * f28target,
      f7d: r['7'] * f28target,
      f28d: f28target,
      f90d: r['90'] * f28target,
    };
  }

  // Public API
  BrainManager.getOrCreateBrain = getOrCreateBrain;
  BrainManager.addMix = addMix;
  BrainManager.resetBrain = resetBrain;
  BrainManager.calibrateBrain = calibrateBrain;
  BrainManager.predictSlump = predictSlump;
  BrainManager.predictStrength = predictStrength;
  BrainManager.loadBrains = loadBrains;
  BrainManager.saveBrains = saveBrains;

  window.BrainManager = BrainManager;
})();