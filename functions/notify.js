// Netlify-style serverless function to relay reminder events to chat webhooks
// Supports Slack, Discord, and (basic) Teams via environment variables.
// Do NOT hardcode secrets client-side. Deploy with env vars: SLACK_WEBHOOK_URL, DISCORD_WEBHOOK_URL, TEAMS_WEBHOOK_URL.

exports.handler = async function(event) {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: 'Method Not Allowed' };
  }

  try {
    const body = JSON.parse(event.body || '{}');
    const { event: evt, reminder } = body;

    const text = formatText(evt, reminder);

    const targets = [
      { name: 'slack', url: process.env.SLACK_WEBHOOK_URL, payload: { text } },
      { name: 'discord', url: process.env.DISCORD_WEBHOOK_URL, payload: { content: text } },
      { name: 'teams', url: process.env.TEAMS_WEBHOOK_URL, payload: { text } }
    ].filter(t => !!t.url);

    if (targets.length === 0) {
      return { statusCode: 200, body: JSON.stringify({ ok: true, message: 'No webhook URLs configured' }) };
    }

    const results = [];
    for (const t of targets) {
      try {
        const res = await fetch(t.url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(t.payload)
        });
        results.push({ name: t.name, ok: res.ok, status: res.status });
      } catch (e) {
        results.push({ name: t.name, ok: false, error: e.message });
      }
    }

    return { statusCode: 200, body: JSON.stringify({ ok: true, results }) };
  } catch (e) {
    return { statusCode: 400, body: JSON.stringify({ ok: false, error: e.message }) };
  }
};

function formatText(evt, rem) {
  const title = rem?.title || 'Reminder';
  const when = rem?.datetime ? new Date(rem.datetime).toLocaleString() : 'N/A';
  const prio = rem?.priority || 'medium';
  const msg = rem?.message ? `\n${rem.message}` : '';
  const ev = evt || 'event';
  return `TodoPro ${ev}: ${title} (priority: ${prio}) at ${when}${msg}`;
}
