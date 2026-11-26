// Single serverless function. Reads AI_GATEWAY_API_KEY from Vercel env.
// Uses AI Gateway's OpenAI-compatible REST endpoints directly.
export const config = { maxDuration: 60 };

const GATEWAY = 'https://ai-gateway.vercel.sh';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const key = process.env.AI_GATEWAY_API_KEY;
  if (!key) return res.status(500).json({ error: 'AI_GATEWAY_API_KEY missing in Vercel env vars' });

  try {
    const { prompt, type, model } = req.body || {};
    if (!prompt || !type) return res.status(400).json({ error: 'Missing prompt or type' });

    if (type === 'image') {
      const r = await fetch(`${GATEWAY}/v1/images/generations`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
        body: JSON.stringify({
          model: model || 'bfl/flux-2-flex',
          prompt,
          n: 1,
          size: '1024x1024',
          response_format: 'b64_json',
        }),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error?.message || j.error || 'Image generation failed');
      const b64 = j.data?.[0]?.b64_json;
      if (!b64) throw new Error('No image returned from gateway');
      return res.status(200).json({ type: 'image', data: `data:image/png;base64,${b64}`, mimeType: 'image/png' });
    }

    if (type === 'video') {
      const r = await fetch(`${GATEWAY}/v1/videos/generations`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
        body: JSON.stringify({
          model: model || 'google/veo-3.1-fast-generate-001',
          prompt,
          duration: 8,
          aspect_ratio: '16:9',
          response_format: 'b64_json',
        }),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error?.message || j.error || 'Video generation failed');
      const b64 = j.data?.[0]?.b64_json;
      if (!b64) throw new Error('No video returned from gateway');
      return res.status(200).json({ type: 'video', data: `data:video/mp4;base64,${b64}`, mimeType: 'video/mp4' });
    }

    return res.status(400).json({ error: 'Invalid type — use "image" or "video"' });
  } catch (err) {
    console.error('[690] generate error:', err);
    return res.status(500).json({ error: err.message || 'Generation failed' });
  }
          }
