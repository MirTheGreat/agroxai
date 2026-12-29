/*
 * AgroXAI client-side inference engine.
 * Runs the exact parameters exported by python/train_and_export.py (data/models.json)
 * for all 7 algorithms + the soft-voting ensemble, plus exact subset-based
 * Shapley (SHAP) attribution for the recommended class.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.AgroEngine = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  let META = null;
  let MODELS = null;
  let VALIDATION = null;
  let N_FEATURES = 7;
  let N_CLASSES = 22;

  function init(modelsJson) {
    META = modelsJson.meta;
    MODELS = modelsJson.models;
    VALIDATION = modelsJson.validation || null;
    N_FEATURES = META.n_features;
    N_CLASSES = META.n_classes;
    return api;
  }

  function softmax(values) {
    let m = -Infinity;
    for (let i = 0; i < values.length; i++) if (values[i] > m) m = values[i];
    const exps = new Array(values.length);
    let sum = 0;
    for (let i = 0; i < values.length; i++) {
      exps[i] = Math.exp(values[i] - m);
      sum += exps[i];
    }
    for (let i = 0; i < values.length; i++) exps[i] /= sum;
    return exps;
  }

  function scaleVector(x, mean, scale) {
    const out = new Array(x.length);
    for (let i = 0; i < x.length; i++) out[i] = (x[i] - mean[i]) / scale[i];
    return out;
  }

  // ------------------------------------------------------------------ trees
  function evalTree(nodes, x) {
    let i = 0;
    for (;;) {
      const n = nodes[i];
      if (n[0] < 0) return n[1];
      i = x[n[0]] <= n[1] ? n[2] : n[3];
    }
  }

  function forestProba(engine, x) {
    const out = new Array(N_CLASSES).fill(0);
    const trees = engine.trees;
    for (let t = 0; t < trees.length; t++) {
      const p = evalTree(trees[t], x);
      for (let k = 0; k < N_CLASSES; k++) out[k] += p[k];
    }
    for (let k = 0; k < N_CLASSES; k++) out[k] /= trees.length;
    return out;
  }

  function gbdtProba(engine, x) {
    const raw = engine.init.slice();
    for (let c = 0; c < N_CLASSES; c++) {
      const trees = engine.trees[c];
      let s = 0;
      for (let t = 0; t < trees.length; t++) s += evalTree(trees[t], x);
      raw[c] += s;
    }
    return softmax(raw);
  }

  function sigmoidPredict(decision, A, B) {
    const fApB = decision * A + B;
    if (fApB >= 0) {
      const e = Math.exp(-fApB);
      return e / (1 + e);
    }
    return 1 / (1 + Math.exp(fApB));
  }

  /**
   * Wu–Lin–Weng pairwise probability coupling, ported from libsvm's
   * multiclass_probability(). Reproduces SVC.predict_proba() exactly.
   */
  function multiclassProbability(r, k) {
    const p = new Array(k).fill(1 / k);
    const Q = new Array(k);
    for (let t = 0; t < k; t++) {
      Q[t] = new Array(k).fill(0);
      for (let j = 0; j < t; j++) {
        Q[t][t] += r[j][t] * r[j][t];
        Q[t][j] = Q[j][t];
      }
      for (let j = t + 1; j < k; j++) {
        Q[t][t] += r[j][t] * r[j][t];
        Q[t][j] = -r[j][t] * r[t][j];
      }
    }
    const Qp = new Array(k).fill(0);
    const eps = 0.005 / k;
    const maxIter = Math.max(100, k);
    for (let iter = 0; iter < maxIter; iter++) {
      let pQp = 0;
      for (let t = 0; t < k; t++) {
        let s = 0;
        for (let j = 0; j < k; j++) s += Q[t][j] * p[j];
        Qp[t] = s;
        pQp += p[t] * Qp[t];
      }
      let maxError = 0;
      for (let t = 0; t < k; t++) {
        const err = Math.abs(Qp[t] - pQp);
        if (err > maxError) maxError = err;
      }
      if (maxError < eps) break;
      for (let t = 0; t < k; t++) {
        const diff = (-Qp[t] + pQp) / Q[t][t];
        p[t] += diff;
        // exact libsvm rescaling step (keeps the estimate on the simplex)
        pQp = (pQp + diff * (diff * Q[t][t] + 2 * Qp[t])) / (1 + diff) / (1 + diff);
        for (let j = 0; j < k; j++) Qp[j] = (Qp[j] + diff * Q[t][j]) / (1 + diff);
        for (let j = 0; j < k; j++) p[j] /= (1 + diff);
      }
    }
    return p;
  }

  function svmDecisions(engine, x) {
    const xs = scaleVector(x, engine.scaler_mean, engine.scaler_scale);
    const g = engine.gamma;
    const pairs = engine.pairs;
    const sv = engine.sv;
    const decisions = new Array(pairs.length);
    for (let p = 0; p < pairs.length; p++) {
      const pair = pairs[p];
      let d = pair.b;
      const idx = pair.idx;
      const coef = pair.c;
      for (let n = 0; n < idx.length; n++) {
        const s = sv[idx[n]];
        let dist = 0;
        for (let f = 0; f < N_FEATURES; f++) {
          const diff = xs[f] - s[f];
          dist += diff * diff;
        }
        d += coef[n] * Math.exp(-g * dist);
      }
      decisions[p] = d;
    }
    return decisions;
  }

  function svmProba(engine, x) {
    const decisions = svmDecisions(engine, x);
    const pairs = engine.pairs;
    if (engine.probA && engine.probA.length === pairs.length) {
      const k = N_CLASSES;
      const minProb = 1e-7;
      const r = new Array(k);
      for (let i = 0; i < k; i++) r[i] = new Array(k).fill(0);
      for (let p = 0; p < pairs.length; p++) {
        const i = pairs[p].i;
        const j = pairs[p].j;
        let prob = sigmoidPredict(decisions[p], engine.probA[p], engine.probB[p]);
        prob = Math.min(Math.max(prob, minProb), 1 - minProb);
        r[i][j] = prob;
        r[j][i] = 1 - prob;
      }
      return multiclassProbability(r, k);
    }
    // Fallback (uncalibrated SVC): softmax over OvO votes and margins.
    const votes = new Array(N_CLASSES).fill(0);
    const margin = new Array(N_CLASSES).fill(0);
    for (let p = 0; p < pairs.length; p++) {
      const pair = pairs[p];
      if (decisions[p] > 0) votes[pair.i] += 1;
      else votes[pair.j] += 1;
      margin[pair.i] += decisions[p];
      margin[pair.j] -= decisions[p];
    }
    const denom = 2 * (N_CLASSES - 1);
    const scores = new Array(N_CLASSES);
    for (let c = 0; c < N_CLASSES; c++) scores[c] = votes[c] + margin[c] / denom;
    return softmax(scores);
  }

  function gnbProba(engine, x) {
    const theta = engine.theta;
    const variance = engine.var;
    const prior = engine.prior;
    const logp = new Array(N_CLASSES);
    const LOG2PI = Math.log(2 * Math.PI);
    for (let c = 0; c < N_CLASSES; c++) {
      let lp = Math.log(prior[c]);
      for (let f = 0; f < N_FEATURES; f++) {
        const v = variance[c][f];
        const diff = x[f] - theta[c][f];
        lp += -0.5 * (LOG2PI + Math.log(v)) - (diff * diff) / (2 * v);
      }
      logp[c] = lp;
    }
    return softmax(logp);
  }

  function knnProba(engine, x) {
    const xs = scaleVector(x, engine.scaler_mean, engine.scaler_scale);
    const data = engine.X;
    const labels = engine.y;
    const k = engine.k;
    const dists = new Array(data.length);
    for (let i = 0; i < data.length; i++) {
      const row = data[i];
      let dist = 0;
      for (let f = 0; f < N_FEATURES; f++) {
        const diff = xs[f] - row[f];
        dist += diff * diff;
      }
      dists[i] = [Math.sqrt(dist), i];
    }
    dists.sort((a, b) => a[0] - b[0]);
    const probs = new Array(N_CLASSES).fill(0);
    let zeroHit = false;
    const top = dists.slice(0, k);
    for (let n = 0; n < top.length; n++) {
      if (top[n][0] === 0) zeroHit = true;
    }
    if (zeroHit) {
      const votes = new Array(N_CLASSES).fill(0);
      let cnt = 0;
      for (const d of top) if (d[0] === 0) { votes[labels[d[1]]] += 1; cnt += 1; }
      for (let c = 0; c < N_CLASSES; c++) probs[c] = votes[c] / cnt;
      return probs;
    }
    let total = 0;
    for (const d of top) {
      const w = 1 / d[0];
      probs[labels[d[1]]] += w;
      total += w;
    }
    for (let c = 0; c < N_CLASSES; c++) probs[c] /= total;
    return probs;
  }

  function mlpProba(engine, x) {
    let a = scaleVector(x, engine.scaler_mean, engine.scaler_scale);
    const layers = engine.layers;
    for (let l = 0; l < layers.length; l++) {
      const W = layers[l].W;
      const b = layers[l].b;
      const out = new Array(b.length).fill(0);
      for (let i = 0; i < a.length; i++) {
        const ai = a[i];
        if (ai === 0) continue;
        const row = W[i];
        for (let j = 0; j < b.length; j++) out[j] += ai * row[j];
      }
      for (let j = 0; j < b.length; j++) out[j] += b[j];
      if (l < layers.length - 1) {
        for (let j = 0; j < out.length; j++) if (out[j] < 0) out[j] = 0;
        a = out;
      } else {
        a = softmax(out);
      }
    }
    return a;
  }

  function singleProba(key, x) {
    const engine = MODELS[key].engine;
    switch (engine.type) {
      case 'forest': return forestProba(engine, x);
      case 'gbdt': return gbdtProba(engine, x);
      case 'svm': return svmProba(engine, x);
      case 'gnb': return gnbProba(engine, x);
      case 'knn': return knnProba(engine, x);
      case 'mlp': return mlpProba(engine, x);
      default: throw new Error('Unknown engine type: ' + engine.type);
    }
  }

  function proba(key, x) {
    const model = MODELS[key].engine;
    if (model.type === 'ensemble') {
      const out = new Array(N_CLASSES).fill(0);
      let wsum = 0;
      for (let m = 0; m < model.members.length; m++) {
        const w = model.weights[m];
        const p = singleProba(model.members[m], x);
        for (let k = 0; k < N_CLASSES; k++) out[k] += w * p[k];
        wsum += w;
      }
      for (let k = 0; k < N_CLASSES; k++) out[k] /= wsum;
      return out;
    }
    return singleProba(key, x);
  }

  function argmax(values) {
    let best = 0;
    for (let i = 1; i < values.length; i++) if (values[i] > values[best]) best = i;
    return best;
  }

  function predict(key, x) {
    const probs = proba(key, x);
    const idx = argmax(probs);
    const ranked = probs
      .map((p, i) => ({ index: i, label: META.labels[i], probability: p }))
      .sort((a, b) => b.probability - a.probability);
    return {
      label: META.labels[idx],
      index: idx,
      confidence: probs[idx],
      probabilities: probs,
      top: ranked.slice(0, 5),
    };
  }

  // ------------------------------------------------------- Shapley (exact)
  /**
   * Exact Shapley values for one instance using a single baseline (dataset mean).
   * v(S) = P(class = classIdx | features in S taken from x, rest from baseline).
   * 2^7 = 128 coalitions -> exact, deterministic, works for every model type.
   */
  function shapValues(key, x, classIdx, baseline) {
    const base = baseline || META.cell_means;
    const n = N_FEATURES;
    const total = 1 << n;
    const v = new Array(total);
    for (let mask = 0; mask < total; mask++) {
      const z = new Array(n);
      for (let f = 0; f < n; f++) z[f] = (mask & (1 << f)) ? x[f] : base[f];
      v[mask] = proba(key, z)[classIdx];
    }
    const fact = [1];
    for (let i = 1; i <= n; i++) fact[i] = fact[i - 1] * i;
    const phi = new Array(n).fill(0);
    for (let f = 0; f < n; f++) {
      let acc = 0;
      for (let mask = 0; mask < total; mask++) {
        if (mask & (1 << f)) continue;
        let s = 0;
        for (let b = 0; b < n; b++) if (mask & (1 << b)) s++;
        const w = (fact[s] * fact[n - s - 1]) / fact[n];
        acc += w * (v[mask | (1 << f)] - v[mask]);
      }
      phi[f] = acc;
    }
    return {
      baseValue: v[0],
      outputValue: v[total - 1],
      values: phi,
    };
  }

  // ------------------------------------------------- counterfactual search
  const CF_WEIGHTS = { N: 1.0, P: 1.0, K: 1.0, ph: 1.0, humidity: 1.8, temperature: 2.5, rainfall: 2.5 };

  function combinations(arr, size) {
    const result = [];
    const combo = [];
    (function rec(start) {
      if (combo.length === size) { result.push(combo.slice()); return; }
      for (let i = start; i < arr.length; i++) {
        combo.push(arr[i]);
        rec(i + 1);
        combo.pop();
      }
    })(0);
    return result;
  }

  /**
   * Counterfactual alternatives (paper Tables IV–V): find the minimal weighted
   * perturbation (up to `maxChanges` features, moved toward the crop's typical
   * mean) that makes an alternative crop the model's top choice with at least
   * `minProbability` confidence.
   */
  function counterfactuals(key, x, options) {
    const opts = Object.assign({ maxAlternatives: 3, maxChanges: 3, minProbability: 0.55, candidates: 6 }, options || {});
    const probs = proba(key, x);
    const ranked = probs.map((p, i) => ({ i: i, p: p })).sort((a, b) => b.p - a.p);
    const alternatives = ranked.slice(1, 1 + opts.candidates);
    const featureNames = META.features;
    const range = featureNames.map(function (f) {
      const s = META.feature_stats[f];
      return s.max - s.min || 1;
    });
    const tSteps = [1, 0.75, 0.5, 0.25];
    const results = [];
    for (let a = 0; a < alternatives.length && results.length < opts.maxAlternatives; a++) {
      const alt = alternatives[a];
      const label = META.labels[alt.i];
      const stats = META.crop_stats[label];
      const meanVec = featureNames.map(function (f) { return stats.means[f]; });
      // Rank the features by how much moving that single feature toward the
      // crop's typical mean raises the probability of this alternative crop.
      const singleEffects = [];
      for (let fi = 0; fi < featureNames.length; fi++) {
        if (Math.abs(meanVec[fi] - x[fi]) <= 1e-9) continue;
        const z1 = x.slice();
        z1[fi] = meanVec[fi];
        singleEffects.push({ fi: fi, p: proba(key, z1)[alt.i] });
      }
      singleEffects.sort(function (u, v) { return v.p - u.p; });
      const pool = singleEffects.slice(0, 5).map(function (e) { return e.fi; });
      let best = null;
      for (let size = 1; size <= opts.maxChanges; size++) {
        const subsets = combinations(pool, size);
        for (let s = 0; s < subsets.length; s++) {
          const subset = subsets[s];
          for (let t = 0; t < tSteps.length; t++) {
            const z = x.slice();
            let cost = 0;
            for (let m = 0; m < subset.length; m++) {
              const fi = subset[m];
              const delta = meanVec[fi] - x[fi];
              z[fi] = x[fi] + tSteps[t] * delta;
              cost += CF_WEIGHTS[featureNames[fi]] * Math.abs(z[fi] - x[fi]) / range[fi];
            }
            if (best && cost >= best.cost) continue;
            const cfp = proba(key, z);
            if (cfp[alt.i] >= opts.minProbability && argmax(cfp) === alt.i) {
              best = {
                cost: cost,
                probability: cfp[alt.i],
                vector: z,
                changes: subset.map(function (fi) {
                  return {
                    feature: featureNames[fi],
                    index: fi,
                    from: x[fi],
                    to: z[fi],
                    delta: z[fi] - x[fi],
                  };
                }),
              };
            }
          }
        }
      }
      if (best) {
        results.push({
          label: label,
          index: alt.i,
          baselineProbability: alt.p,
          probability: best.probability,
          cost: best.cost,
          changes: best.changes,
          vector: best.vector,
          model: MODELS[key].name,
        });
      }
    }
    return results;
  }

  // ----------------------------------------------------------- validation
  function validate() {
    if (!VALIDATION) return null;
    const report = {};
    for (const key of Object.keys(MODELS)) {
      const exp = VALIDATION.expected[key];
      let agree = 0;
      for (let i = 0; i < VALIDATION.X.length; i++) {
        const p = predict(key, VALIDATION.X[i]);
        if (p.index === exp[i]) agree += 1;
      }
      report[key] = { agree: agree, total: VALIDATION.X.length, rate: agree / VALIDATION.X.length };
    }
    return report;
  }

  const api = {
    init: init,
    predict: predict,
    proba: proba,
    singleProba: singleProba,
    shapValues: shapValues,
    counterfactuals: counterfactuals,
    validate: validate,
    getMeta: () => META,
    getModels: () => MODELS,
    features: () => META.features,
    labels: () => META.labels,
    modelKeys: () => Object.keys(MODELS),
  };
  return api;
});
