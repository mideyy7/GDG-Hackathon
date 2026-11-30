#!/usr/bin/env node
// Local stand-in for `openclaw agent --local --json --message <prompt>`, used only for the demo
// recording. It sends DevCore's own planner prompt to OpenRouter and prints the reply as JSON,
// which openclawCliPlanner.ts parses exactly as it would OpenClaw's output.
const args = process.argv.slice(2);
const i = args.indexOf('--message');
const prompt = i >= 0 ? args[i + 1] : '';
if (!prompt) { console.error('openclaw-shim: no --message'); process.exit(2); }

const model = process.env.OR_REASONING_MODEL || 'z-ai/glm-4.7';
fetch('https://openrouter.ai/api/v1/chat/completions', {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${process.env.OPENROUTER_API_KEY}`,
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    model,
    messages: [
      { role: 'system', content: 'You are an architecture planner. Reply with a single JSON object only.' },
      { role: 'user', content: prompt },
    ],
    response_format: { type: 'json_object' },
  }),
})
  .then(async (r) => {
    const body = await r.json();
    if (!r.ok) throw new Error(`OpenRouter ${r.status}: ${JSON.stringify(body).slice(0, 300)}`);
    const text = body.choices?.[0]?.message?.content || '';
    process.stdout.write(JSON.stringify({ result: { text } }));
  })
  .catch((e) => { console.error(String(e)); process.exit(1); });
