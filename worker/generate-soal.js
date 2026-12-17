/**
 * SorakIN. — Production Cloudflare Worker AI Proxy (Keep GEMINI_API_KEY 100% Secret on Server!)
 * Deploy gratis di Cloudflare Workers (100.000 request/hari gratis).
 * Set secret: `wrangler secret put GEMINI_API_KEY`
 */
export default {
  async fetch(request, env) {
    const cors = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type'
    };
    if (request.method === 'OPTIONS') return new Response(null, { headers: cors });
    if (request.method !== 'POST') return new Response('Method Not Allowed', { status: 405, headers: cors });

    try {
      const { jenjang, mapel, topik, count = 15, style = 'Kurikulum Merdeka' } = await request.json();
      const safeCount = Math.min(30, Math.max(5, Number(count) || 15));
      const model = env.GEMINI_MODEL || 'gemini-2.5-flash';

      const prompt = [
        `Buat tepat ${safeCount} soal pilihan ganda Bahasa Indonesia baku sesuai KBBI untuk:`,
        `Jenjang: ${jenjang} | Mapel: ${mapel} | Topik / Instruksi: "${topik}" | Gaya: ${style}.`,
        `Setiap objek wajib: { "q": string, "opts": [4 string tanpa A./B./C./D.], "ans": 0..3, "hint": string }.`,
        `Pastikan seluruh soal 100% akurat secara matematis dan faktual terhadap topik "${topik}".`
      ].join('\n');

      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${env.GEMINI_API_KEY}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
              temperature: 0.65,
              responseMimeType: 'application/json',
              responseSchema: {
                type: 'ARRAY',
                items: {
                  type: 'OBJECT',
                  properties: {
                    q: { type: 'STRING' },
                    opts: { type: 'ARRAY', items: { type: 'STRING' } },
                    ans: { type: 'INTEGER' },
                    hint: { type: 'STRING' }
                  },
                  required: ['q', 'opts', 'ans', 'hint']
                }
              }
            }
          })
        }
      );

      if (!res.ok) {
        const errText = await res.text();
        return new Response(JSON.stringify({ error: errText }), { status: res.status, headers: { ...cors, 'Content-Type': 'application/json' } });
      }
      const data = await res.json();
      const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || '[]';
      const questions = JSON.parse(text);
      return new Response(JSON.stringify({ model, questions }), {
        headers: { ...cors, 'Content-Type': 'application/json' }
      });
    } catch (err) {
      return new Response(JSON.stringify({ error: err.message }), {
        status: 500,
        headers: { ...cors, 'Content-Type': 'application/json' }
      });
    }
  }
};
