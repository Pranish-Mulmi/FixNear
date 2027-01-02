/**
 * A self-trained multinomial Naive Bayes text classifier with Laplace
 * smoothing. This is the fallback layer described in the SRS/proposal:
 * if the Gemini API call in classify.js fails, times out, or hits its
 * usage limit, control falls back to this module instead — a real,
 * independently-trained model, not another external call.
 *
 * Trained once at process startup from trainingData (ml/training-data.js),
 * then reused for every request. Same algorithm as the frontend prototype's
 * classifier.js, so behavior is consistent across both.
 */
const trainingData = require('./training-data');
const { CATEGORY_KEYS } = require('../config/categories');

const ISSUE_BY_CATEGORY = {
  plumbing: 'Pipe / fitting leak',
  electrical: 'Wiring / switchboard fault',
  computer_repair: 'Display / RAM / GPU',
  mobile_repair: 'Screen / battery',
  vehicle_repair: 'Engine / mechanical',
  cleaning: 'Deep clean needed',
  ac_repair: 'Gas / compressor',
  furniture_repair: 'Structural / upholstery'
};

const STOPWORDS = new Set([
  'the','is','a','an','and','to','of','in','on','at','my','i','it','this','that',
  'was','were','with','for','from','has','have','just','very','been','now','still',
  'after','before','than','then','there','here','no','not','are','be','being','do',
  'does','did','up','down','out','off','over','again','so','but','or','as','all',
  'any','both','more','most','other','some','such','only','own','same','too','can',
  'will','would','could'
]);

function tokenize(text) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9'\s]/g, ' ')
    .split(/\s+/)
    .filter(w => w.length > 1 && !STOPWORDS.has(w));
}

function trainNB(docs, labelKey) {
  const classes = [...new Set(docs.map(d => d[labelKey]))];
  const wordCounts = {}, totalWords = {}, classDocCount = {};
  const vocab = new Set();
  classes.forEach(c => { wordCounts[c] = {}; totalWords[c] = 0; classDocCount[c] = 0; });

  docs.forEach(d => {
    const c = d[labelKey];
    classDocCount[c]++;
    tokenize(d.text).forEach(w => {
      vocab.add(w);
      wordCounts[c][w] = (wordCounts[c][w] || 0) + 1;
      totalWords[c]++;
    });
  });

  const priors = {};
  classes.forEach(c => { priors[c] = classDocCount[c] / docs.length; });

  return { classes, wordCounts, totalWords, priors, vocabSize: vocab.size };
}

function classifyNB(model, text) {
  const tokens = tokenize(text);
  const logScores = {};

  model.classes.forEach(c => {
    let logProb = Math.log(model.priors[c]);
    tokens.forEach(w => {
      const count = model.wordCounts[c][w] || 0;
      const p = (count + 1) / (model.totalWords[c] + model.vocabSize); // Laplace smoothing
      logProb += Math.log(p);
    });
    logScores[c] = logProb;
  });

  const maxLog = Math.max(...Object.values(logScores));
  let sumExp = 0;
  const expScores = {};
  model.classes.forEach(c => { expScores[c] = Math.exp(logScores[c] - maxLog); sumExp += expScores[c]; });
  const probs = {};
  model.classes.forEach(c => { probs[c] = expScores[c] / sumExp; });

  const ranked = model.classes.slice().sort((a, b) => probs[b] - probs[a]);
  return { top: ranked[0], probs, ranked };
}

// Trained once, at module load (i.e. once per server process, not per request).
const categoryModel = trainNB(trainingData, 'category');
const urgencyModel = trainNB(trainingData, 'urgency');

/**
 * Runs the fallback classifier. Same return shape as the Gemini path in
 * classify.js, so the route can use either result interchangeably.
 */
function classifyWithFallback(description) {
  const catResult = classifyNB(categoryModel, description);
  const urgResult = classifyNB(urgencyModel, description);
  const category = CATEGORY_KEYS.includes(catResult.top) ? catResult.top : CATEGORY_KEYS[0];
  return {
    category,
    issue: ISSUE_BY_CATEGORY[category] || 'General inspection needed',
    urgency: urgResult.top,
    confidence: Math.round(catResult.probs[catResult.top] * 100) / 100,
    source: 'naive-bayes'
  };
}

module.exports = { classifyWithFallback, trainNB, classifyNB, tokenize, trainingDataSize: trainingData.length };
