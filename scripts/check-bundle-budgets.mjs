import { spawnSync } from 'node:child_process';

const budgets = {
  '/': 200,
  '/cart/checkout': 250,
  '/dashboard/seller/profile': 250,
};

const build = spawnSync('npm', ['run', 'build'], {
  encoding: 'utf8',
  env: process.env,
  maxBuffer: 20 * 1024 * 1024,
});

const output = `${build.stdout || ''}${build.stderr || ''}`;
process.stdout.write(output);
if (build.status !== 0) process.exit(build.status || 1);

const plain = output.replace(/\u001b\[[0-9;]*m/g, '');
let failed = false;

for (const [route, budgetKb] of Object.entries(budgets)) {
  const escapedRoute = route.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = plain.match(new RegExp(
    `(?:^|\\n)[^\\n]*${escapedRoute.replace('/', '\\/')}\\s+\\d+(?:\\.\\d+)?\\s+(?:kB|MB)\\s+(\\d+(?:\\.\\d+)?)\\s+(kB|MB)`,
  ));

  if (!match) {
    console.error(`Bundle budget: route ${route} was not found in Next build output`);
    failed = true;
    continue;
  }

  const actualKb = Number(match[1]) * (match[2] === 'MB' ? 1024 : 1);
  const status = actualKb <= budgetKb ? 'PASS' : 'FAIL';
  console.log(`${status} ${route}: ${actualKb.toFixed(1)} kB / ${budgetKb} kB`);
  if (actualKb > budgetKb) failed = true;
}

if (failed) process.exit(1);
