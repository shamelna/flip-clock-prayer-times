// Parse devin-sessions.md → ops/devin-sessions.json for the Desk Deck tile.
// Run: node sessions-to-ops.js   (re-run whenever devin-sessions.md is regenerated)
const fs = require('fs'), path = require('path');
const ROOT = __dirname;
const src = fs.readFileSync(path.join(ROOT, 'devin-sessions.md'), 'utf8');
const items = [];
for (const line of src.split('\n')) {
  const m = line.match(/^\|\s*(\d{4}-\d{2}-\d{2} \d{2}:\d{2})\s*\|\s*([a-z0-9-]+)\s*\|\s*([^|]+?)\s*\|/);
  if (!m) continue;
  items.push({
    name: m[3].slice(0, 42),
    value: m[1].slice(5),
    url: 'https://app.devin.ai/sessions/' + m[2]
  });
  if (items.length >= 6) break;
}
fs.writeFileSync(path.join(ROOT, 'ops', 'devin-sessions.json'),
  JSON.stringify({ label: 'Devin sessions — recent', updated: new Date().toISOString().slice(0, 10), items }, null, 2));
console.log('wrote', items.length, 'sessions');
