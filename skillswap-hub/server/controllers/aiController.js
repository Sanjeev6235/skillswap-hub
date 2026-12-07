const User = require('../models/User');

const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions';
const MODEL = () => process.env.GROQ_MODEL || 'llama-3.1-8b-instant';

async function callGroq(messages, { maxTokens = 500, temperature = 0.7 } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20000);
  try {
    const res = await fetch(GROQ_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.GROQ_API_KEY}` },
      body: JSON.stringify({ model: MODEL(), messages, max_tokens: maxTokens, temperature }),
      signal: controller.signal,
    });
    if (!res.ok) throw new Error(`Groq responded with ${res.status}`);
    const data = await res.json();
    return data.choices?.[0]?.message?.content?.trim() || null;
  } finally {
    clearTimeout(timer);
  }
}

const profileSummary = (u) => `The current user is ${u.name}, a ${u.experienceLevel || 'Beginner'} level learner.
Skills offered: ${u.skillsOffered?.join(', ') || 'none yet'}.
Skills wanted: ${u.skillsWanted?.join(', ') || 'none yet'}.
Bio: ${u.bio || 'not set yet'}.`;

// Keyword-based replies used when no GROQ_API_KEY is configured
function demoReply(u, text) {
  const t = text.toLowerCase();
  const offered = u.skillsOffered?.[0] || 'your primary skill';
  const wanted = u.skillsWanted?.[0] || 'a new technology';
  if (/roadmap|path|learn/.test(t))
    return `Here's a learning path to get you from ${offered} toward ${wanted}:\n\n1. **Solidify the basics** – spend a week on fundamentals of ${wanted}\n2. **Build a small project** that combines ${offered} and ${wanted}\n3. **Swap sessions** – teach ${offered} to someone who can coach you in ${wanted}\n4. **Review & share** – write up what you learned in the forum\n\nWant a week-by-week breakdown? 🗺️`;
  if (/profile|bio|improve/.test(t))
    return `Quick wins for your profile:\n\n• ✍️ Write a bio of 200+ characters about how you teach\n• 🏷️ List specific skills (e.g. "React Hooks" beats "React")\n• 📸 Add a profile photo\n• 🔗 Link GitHub / LinkedIn\n\nProfiles with these get far more swap requests. 📈`;
  if (/mentor|find|match/.test(t))
    return `To find the right mentor for ${wanted}:\n\n• Filter Explore by **Expert** level\n• Look for 4.5+ ⭐ ratings and recent reviews\n• Offer something concrete in return (e.g. ${offered})\n• Keep your swap message short and specific\n\nShall I help draft the message? 🤝`;
  return `Happy to help! Based on your profile (${offered} → ${wanted}), I can build a roadmap, suggest mentors, or tune your profile. What would you like to focus on? 🚀`;
}

// POST /api/ai/chat  { messages: [{ role, content }] }
exports.chat = async (req, res) => {
  try {
    const incoming = Array.isArray(req.body.messages) ? req.body.messages : [];
    const history = incoming
      .filter(m => m && ['user', 'assistant'].includes(m.role) && typeof m.content === 'string')
      .slice(-8)
      .map(m => ({ role: m.role, content: m.content.slice(0, 2000) }));
    if (!history.length || history[history.length - 1].role !== 'user')
      return res.status(400).json({ message: 'A user message is required' });

    const me = await User.findById(req.user._id).select('name experienceLevel skillsOffered skillsWanted bio');

    if (!process.env.GROQ_API_KEY)
      return res.json({ reply: demoReply(me, history[history.length - 1].content), demo: true });

    const system = `You are an expert AI assistant for SkillSwap, a skill exchange and mentorship platform.
${profileSummary(me)}
Help with learning roadmaps, skill recommendations, mentor suggestions and profile improvements.
Be concise, practical and encouraging. Use emojis sparingly and bullet points for lists.`;

    try {
      const reply = await callGroq([{ role: 'system', content: system }, ...history]);
      res.json({ reply: reply || 'Sorry, I could not generate a response.', demo: false });
    } catch (err) {
      console.error('AI chat error:', err.message);
      res.json({ reply: demoReply(me, history[history.length - 1].content), demo: true, degraded: true });
    }
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/ai/analyze – real, data-driven profile analysis (+ optional LLM summary)
exports.analyzeProfile = async (req, res) => {
  try {
    const u = await User.findById(req.user._id);
    const offered = u.skillsOffered?.length || 0;
    const wanted = u.skillsWanted?.length || 0;
    const bioLen = u.bio?.length || 0;
    const portfolio = u.portfolio?.length || 0;

    const completeness = Math.round(([
      u.name, u.bio, u.profilePic, offered > 0, wanted > 0, u.location, u.github || u.linkedin || u.website,
    ].filter(Boolean).length / 7) * 100);

    const portfolioScore = Math.min(100, portfolio * 25 + (u.github ? 15 : 0) + (u.linkedin ? 10 : 0));
    const visibility = Math.min(100, Math.round(
      Math.min(bioLen, 300) / 300 * 30 + Math.min(offered, 5) / 5 * 25 + Math.min(wanted, 3) / 3 * 10 +
      (u.profilePic ? 15 : 0) + Math.min(u.ratingCount || 0, 5) / 5 * 20
    ));

    const suggestions = [];
    if (bioLen < 120) suggestions.push({ type: 'improvement', icon: '✍️', text: `Your bio is ${bioLen} characters. Aim for 200+ describing what you teach and how – it boosts discoverability.` });
    if (offered < 3) suggestions.push({ type: 'skills', icon: '🏷️', text: `You offer ${offered} skill${offered === 1 ? '' : 's'}. Adding 2–3 specific skills gives people more reasons to swap with you.` });
    if (wanted === 0) suggestions.push({ type: 'skills', icon: '📚', text: 'Add at least one skill you want to learn – it powers your suggested matches.' });
    if (!u.profilePic) suggestions.push({ type: 'tip', icon: '📸', text: 'Add a profile photo; profiles with a face build trust faster.' });
    if (!u.github && !u.linkedin && !u.website) suggestions.push({ type: 'tip', icon: '🔗', text: 'Link your GitHub, LinkedIn or website so partners can verify your experience.' });
    if (portfolio === 0) suggestions.push({ type: 'tip', icon: '📂', text: 'Add a project or certificate to your portfolio to showcase real work.' });
    if (!u.location) suggestions.push({ type: 'tip', icon: '📍', text: 'Set a location/timezone to make scheduling sessions easier.' });
    if ((u.ratingCount || 0) === 0) suggestions.push({ type: 'recommendation', icon: '🎯', text: 'Complete your first swap and ask for a rating – reviews are the biggest trust signal.' });
    if (!suggestions.length) suggestions.push({ type: 'recommendation', icon: '🌟', text: 'Your profile looks great! Keep your availability and skills up to date.' });

    let aiSummary = null;
    if (process.env.GROQ_API_KEY) {
      try {
        aiSummary = await callGroq([
          { role: 'system', content: 'You review profiles for a skill-exchange platform. Reply with 2-3 short, concrete sentences.' },
          { role: 'user', content: `${profileSummary(u)}\nPortfolio items: ${portfolio}. Rating: ${u.rating || 0} (${u.ratingCount || 0} reviews). Give your top improvement advice.` },
        ], { maxTokens: 200 });
      } catch (err) { console.error('AI analyze error:', err.message); }
    }

    res.json({ scores: { completeness, portfolio: portfolioScore, visibility }, suggestions, aiSummary });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
