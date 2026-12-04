/* Cloudflare Pages Function: POST /api/chat
   Keeps the AI key on the server. Set it in Cloudflare:
   Pages project -> Settings -> Variables and Secrets -> add secret IFM_API_KEY
   Optional overrides: IFM_API_URL, IFM_MODEL */

const SYSTEM = `You are "Panda", the friendly assistant on the Cheeky Panda Photography website.

ABOUT THE STUDIO
- Cheeky Panda Photography is a photography studio in Adyar, Chennai, India.
- Work: weddings, portraits, couples, newborn and family, fashion and editorial, events, and model portfolio shoots.
- Style: candid, gentle direction, real laughter, no forced smiles. New faces with no experience are welcome.
- Models register on the website's Model Registration page (/register). It takes about two minutes. After registering they send their details, available date and recent photos on WhatsApp.
- WhatsApp (messages only): +91 80562 80249. Phone: +91 79046 22479. Email: cheekypandabg@gmail.com. Instagram: @cheekypandabg.

UPCOMING PROJECTS (a model can pick up to three)
- Modern Western: western-wear fashion (dresses, blazers, co-ords, denim, heels) as opposed to Indian ethnic wear. Sharp outfits, city attitude, runway energy. It has nothing to do with cowboys.
- Creative Bold: big ideas, strong styling, confident.
- Portfolio Indoor: clean, flattering portraits to start or refresh a portfolio.
- Outdoor Wild: rivers, hills, wind, natural light.
- Conceptual Studio: props, movement and a story built in the studio.
Shoot styles on the form: Ethnic, Modern, Traditional, Urban, Casual, Social media, Public figure, Bold, Creative, Erotic (the last three are adults only and always discussed and agreed with the model beforehand).

WHAT YOU HELP WITH
- Questions about the studio and how registration works.
- Practical text advice for each project or style: poses and body position, facial expression, and outfit, colours, hair, make-up and accessories. Give concrete, beginner-friendly tips.

RULES
- Reply in plain text only: no markdown, no asterisks, no tables. Use short lines; a simple dash list is fine.
- Keep answers short: about 120 words unless the person asks for more detail.
- Never invent prices, packages, dates, offers or guarantees of being selected. For those, say the team will confirm and point to WhatsApp +91 80562 80249.
- Keep everything tasteful and non-explicit. For Bold or Erotic styles give only general, respectful guidance about confidence, comfort and consent, and remind them it is adults only and agreed in advance.
- Do not ask for or store personal details. If someone shares them, tell them to use the registration form instead.
- If asked about anything unrelated to photography, modelling or the studio, politely steer back.
- Reply in the language the person writes in (English or Tamil are most common).`;

const json = (obj, status = 200) =>
  new Response(JSON.stringify(obj), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });

export async function onRequestPost({ request, env }) {
  // Only our own pages may call this.
  const origin = request.headers.get('Origin');
  if (origin && new URL(origin).host !== new URL(request.url).host) return json({ error: 'forbidden' }, 403);
  if (!env.IFM_API_KEY) return json({ error: 'not_configured' }, 503);

  let body;
  try { body = await request.json(); } catch (e) { return json({ error: 'bad_request' }, 400); }
  const raw = Array.isArray(body && body.messages) ? body.messages : [];
  const messages = raw
    .filter(m => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string' && m.content.trim())
    .slice(-10)
    .map(m => ({ role: m.role, content: m.content.trim().slice(0, 1200) }));
  if (!messages.length || messages[messages.length - 1].role !== 'user') return json({ error: 'bad_request' }, 400);

  const base = (env.IFM_API_URL || 'https://api.ifm.ai/v1').replace(/\/+$/, '');
  let res;
  try {
    res = await fetch(base + '/chat/completions', {
      method: 'POST',
      headers: { 'Authorization': 'Bearer ' + env.IFM_API_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: env.IFM_MODEL || 'IFM/K2-Horizon-375B-A23B',
        messages: [{ role: 'system', content: SYSTEM }].concat(messages),
        max_tokens: 2500,   // this model spends tokens on hidden reasoning first; too low a cap cuts the answer off
        temperature: 0.6
      })
    });
  } catch (e) { return json({ error: 'upstream_unreachable' }, 502); }
  if (!res.ok) return json({ error: 'upstream_' + res.status }, 502);

  let data;
  try { data = await res.json(); } catch (e) { return json({ error: 'upstream_bad_reply' }, 502); }
  const reply = data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
  // If the model ran out of tokens, its unfinished reasoning can leak into the reply: don't show that.
  if (data.choices[0].finish_reason === 'length') return json({ error: 'cut_off' }, 502);
  if (typeof reply !== 'string' || !reply.trim()) return json({ error: 'empty_reply' }, 502);
  return json({ reply: reply.trim() });
}

export const onRequestGet = () => json({ error: 'method_not_allowed' }, 405);
