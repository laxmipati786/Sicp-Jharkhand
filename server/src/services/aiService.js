// Stage 2 of the portal: categorize, prioritize, de-duplicate, route.
// Version 1 is rule-based on purpose: easy to understand, easy to replace later
// with an LLM or embeddings without touching the controllers.
const User = require('../models/User');
const Problem = require('../models/Problem');

const DOMAINS = {
  Agriculture: ['farm', 'farmer', 'crop', 'irrigation', 'seed', 'soil', 'harvest', 'paddy', 'fertilizer', 'livestock', 'agriculture'],
  'Water & Sanitation': ['water', 'well', 'handpump', 'drinking', 'toilet', 'sanitation', 'drain', 'sewage', 'borewell', 'tap'],
  Health: ['health', 'hospital', 'doctor', 'clinic', 'medicine', 'malnutrition', 'anaemia', 'disease', 'ambulance', 'patients', 'maternal'],
  Education: ['school', 'student', 'teacher', 'education', 'literacy', 'classroom', 'dropout', 'learning', 'college'],
  Energy: ['electricity', 'power', 'solar', 'energy', 'grid', 'transformer', 'fuel'],
  'Livelihood & Skills': ['job', 'employment', 'skill', 'income', 'artisan', 'handicraft', 'market', 'training', 'livelihood', 'migration'],
  'Infrastructure & Transport': ['road', 'bridge', 'transport', 'bus', 'connectivity', 'pothole', 'building', 'internet', 'network'],
  'Environment & Mining': ['forest', 'mining', 'pollution', 'waste', 'garbage', 'air', 'deforestation', 'flood', 'drought', 'climate'],
  'Governance & Services': ['certificate', 'scheme', 'pension', 'ration', 'document', 'corruption', 'office', 'application', 'records'],
};

const URGENT_WORDS = ['urgent', 'emergency', 'immediately', 'outbreak', 'death', 'died', 'flood', 'no water', 'severe', 'dangerous', 'collapsed', 'children', 'pregnant', 'epidemic', 'critical'];
const STOP = new Set(['the', 'and', 'for', 'are', 'was', 'with', 'this', 'that', 'have', 'has', 'from', 'our', 'not', 'but', 'can', 'there', 'their', 'they', 'since', 'very']);

const tokenize = (text) => (text.toLowerCase().match(/[a-z]{3,}/g) || []).filter((w) => !STOP.has(w));

function categorize(text) {
  const words = tokenize(text);
  let best = 'General';
  let bestHits = 0;
  for (const [domain, keys] of Object.entries(DOMAINS)) {
    const hits = words.filter((w) => keys.some((k) => w.startsWith(k))).length;
    if (hits > bestHits) {
      best = domain;
      bestHits = hits;
    }
  }
  return best;
}

function estimateUrgency(text) {
  const t = text.toLowerCase();
  const hits = URGENT_WORDS.filter((w) => t.includes(w)).length;
  return Math.min(5, 1 + hits);
}

function estimateImpact(text) {
  const t = text.toLowerCase();
  let score = 1;
  const m = t.match(/(\d[\d,]*)\s*(families|households|people|villagers|students|farmers|children|residents)/);
  if (m) {
    const n = parseInt(m[1].replace(/,/g, ''), 10);
    score = n >= 1000 ? 5 : n >= 300 ? 4 : n >= 100 ? 3 : n >= 20 ? 2 : 1;
  }
  if (/(whole|entire|all)\s+(village|block|district|town)/.test(t)) score = Math.max(score, 4);
  if (/\b(village|panchayat|block|district)\b/.test(t)) score = Math.max(score, 2);
  if (/(school|hospital|health centre|market)/.test(t)) score += 1;
  return Math.min(5, Math.max(1, score));
}

// returns { domain, urgency, impact, priorityScore (0-100) }
exports.analyze = (text) => {
  const urgency = estimateUrgency(text);
  const impact = estimateImpact(text);
  return {
    domain: categorize(text),
    urgency,
    impact,
    priorityScore: Math.round((urgency * 0.6 + impact * 0.4) * 20),
  };
};

// Jaccard similarity between two bags of words (0 to 1)
function similarity(a, b) {
  const A = new Set(tokenize(a));
  const B = new Set(tokenize(b));
  if (!A.size || !B.size) return 0;
  let common = 0;
  A.forEach((w) => B.has(w) && common++);
  return common / (A.size + B.size - common);
}

exports.findDuplicate = (problem, existing) => {
  const text = `${problem.title} ${problem.description}`;
  const district = (problem.location?.district || '').toLowerCase();
  return (
    existing.find((e) => {
      const sameDistrict = !district || !e.location?.district || e.location.district.toLowerCase() === district;
      return sameDistrict && similarity(text, `${e.title} ${e.description}`) >= 0.5;
    }) || null
  );
};

// Route to the university whose expertise matches the domain (least busy wins)
exports.pickUniversity = async (domain, district) => {
  const unis = await User.find({ role: 'university' });
  if (!unis.length) return null;

  const loads = await Problem.aggregate([
    { $match: { assignedUniversity: { $ne: null }, status: { $in: ['assigned', 'in_progress'] } } },
    { $group: { _id: '$assignedUniversity', n: { $sum: 1 } } },
  ]);
  const load = Object.fromEntries(loads.map((l) => [String(l._id), l.n]));
  const domainWords = domain.toLowerCase().split(/[^a-z]+/).filter((w) => w.length > 3);

  const scored = unis
    .map((u) => {
      const exp = (u.expertise || []).map((e) => e.toLowerCase());
      const match = exp.some((e) => e === domain.toLowerCase() || domainWords.some((w) => e.includes(w) || w.includes(e)));
      let score = match ? 3 : 0;
      if (district && u.district && u.district.toLowerCase() === district.toLowerCase()) score += 1;
      score -= 0.2 * (load[String(u._id)] || 0);
      return { u, score, match };
    })
    .filter((x) => x.match)
    .sort((a, b) => b.score - a.score);

  return scored.length ? scored[0].u : null;
};
