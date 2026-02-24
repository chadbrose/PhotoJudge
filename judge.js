export const config = { api: { bodyParser: { sizeLimit: '10mb' } } };

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const { image, category, categoryDesc } = req.body;
  if (!image) return res.status(400).json({ error: 'No image provided' });

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return res.status(500).json({ error: 'Server not configured' });

  const base64 = image.replace(/^data:image\/\w+;base64,/, '');

  const prompt = `You are a brutally honest, experienced photography contest judge with 20+ years of competition experience. You do NOT give flattering scores. You judge HARSHLY but FAIRLY.

SCORING CALIBRATION:
- 1-2: Not a photograph (screenshot, graphic, map, meme) or catastrophically bad
- 3-4: Poor amateur snapshot with multiple serious flaws
- 4-5: Average casual phone photo. Technically okay but nothing special
- 5-6: Decent photo showing some intentionality and basic skill
- 6-7: Good photo with clear strengths, competitive at local level
- 7-8: Strong image, competitive at regional/national level
- 8-9: Excellent — professional quality with real artistic merit
- 9-10: Extraordinary — gallery-worthy, virtually flawless

Most casual phone photos = 4-5. A 7+ means genuinely impressive. Do NOT inflate.

Category: "${category}" (${categoryDesc})

If NOT a photograph (screenshot, graphic, text, UI), score 1-2 and say why.

Evaluate the ACTUAL CONTENT. What is the subject? Is it compelling? Does it tell a story?

Score each 0.0-10.0. Respond ONLY with valid JSON, no markdown:
{"overall":5.0,"composition":5.0,"lighting":5.0,"technical":5.0,"subject":5.0,"creativity":5.0,"headline":"5-8 word honest verdict","strengths":["strength 1","strength 2","strength 3"],"improvements":["critique 1","critique 2","critique 3"],"narrative":"3-5 sentence brutally honest critique referencing SPECIFIC elements in the photo."}`;

  try {
    const resp = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [
            { inlineData: { mimeType: 'image/jpeg', data: base64 } },
            { text: prompt }
          ]}],
          generationConfig: { temperature: 0.7, maxOutputTokens: 1024 }
        })
      }
    );

    if (!resp.ok) {
      if (resp.status === 429) return res.status(429).json({ error: 'Busy — please wait a moment and try again.' });
      return res.status(502).json({ error: 'AI service error. Please try again.' });
    }

    const data = await resp.json();
    let text = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    text = text.replace(/```json|```/g, '').trim();
    const s = text.indexOf('{'), e = text.lastIndexOf('}');
    if (s === -1 || e === -1) return res.status(502).json({ error: 'Invalid AI response' });

    const rating = JSON.parse(text.substring(s, e + 1));
    ['overall','composition','lighting','technical','subject','creativity'].forEach(k => {
      rating[k] = Math.round(Math.max(0, Math.min(10, parseFloat(rating[k]) || 0)) * 10) / 10;
    });
    return res.status(200).json(rating);
  } catch (err) {
    console.error('Judge error:', err);
    return res.status(500).json({ error: 'Something went wrong. Please try again.' });
  }
}
