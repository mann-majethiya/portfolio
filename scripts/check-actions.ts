import fs from 'node:fs';
import path from 'node:path';

/**
 * Static guard verifying every exported Server Action or Route Handler under
 * `src/actions`, `src/app/api`, and `src/app/admin` is guarded by `adminAction` or `requireAdmin`.
 * Public endpoints/actions must be listed explicitly below.
 */
const PUBLIC_ALLOWLIST = new Set<string>([
  'src/actions/auth.ts:loginAction',
  'src/actions/auth.ts:logoutAction',
  'src/app/api/auth/[...nextauth]/route.ts:GET',
  'src/app/api/auth/[...nextauth]/route.ts:POST',
]);

function walkFiles(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  const out: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...walkFiles(full));
    } else if (/\.(ts|tsx)$/.test(entry.name)) {
      out.push(full);
    }
  }
  return out;
}

function toPosix(filePath: string): string {
  return path.relative(process.cwd(), filePath).replace(/\\/g, '/');
}

function main() {
  const failures: string[] = [];

  // 1. Check Server Actions in src/actions/
  for (const file of walkFiles('src/actions')) {
    const rel = toPosix(file);
    const source = fs.readFileSync(file, 'utf8');

    // `export const foo = adminAction(...)`
    const constExports = [...source.matchAll(/export\s+const\s+(\w+)\s*=\s*([^\n;]+)/g)];
    for (const match of constExports) {
      const name = match[1]!;
      const rhs = match[2] ?? '';
      const key = `${rel}:${name}`;
      if (PUBLIC_ALLOWLIST.has(key)) continue;
      if (!rhs.includes('adminAction(')) {
        failures.push(`Unprotected exported action const: ${key}`);
      }
    }

    // `export async function foo(...)`
    const fnMatches = [...source.matchAll(/export\s+async\s+function\s+(\w+)\s*\(/g)];
    for (const match of fnMatches) {
      const name = match[1]!;
      const key = `${rel}:${name}`;
      if (PUBLIC_ALLOWLIST.has(key)) continue;
      const start = match.index ?? 0;
      const bodySlice = source.slice(start, start + 600);
      if (!bodySlice.includes('requireAdmin(')) {
        failures.push(`Unprotected exported action function: ${key}`);
      }
    }
  }

  // 2. Check Route Handlers under src/app/api/ and src/app/admin/
  for (const base of ['src/app/api', 'src/app/admin']) {
    for (const file of walkFiles(base)) {
      if (!file.endsWith('route.ts')) continue;
      const rel = toPosix(file);
      const source = fs.readFileSync(file, 'utf8');

      // Re-exported handlers: `export const { GET, POST } = handlers;`
      const destructured = [...source.matchAll(/export\s+const\s+\{([^}]+)\}/g)];
      for (const match of destructured) {
        for (const rawName of match[1]!.split(',')) {
          const name = rawName.trim().split(':')[0]!.trim();
          if (!name) continue;
          const key = `${rel}:${name}`;
          if (PUBLIC_ALLOWLIST.has(key)) continue;
          failures.push(`Unprotected route handler: ${key}`);
        }
      }

      const fnMatches = [
        ...source.matchAll(/export\s+async\s+function\s+(GET|POST|PUT|PATCH|DELETE)\s*\(/g),
      ];
      for (const match of fnMatches) {
        const name = match[1]!;
        const key = `${rel}:${name}`;
        if (PUBLIC_ALLOWLIST.has(key)) continue;
        const start = match.index ?? 0;
        const bodySlice = source.slice(start, start + 400);
        if (!bodySlice.includes('requireAdmin(')) {
          failures.push(`Unprotected route handler: ${key}`);
        }
      }
    }
  }

  if (failures.length > 0) {
    console.error('check:actions FAILED:');
    for (const f of failures) console.error(`  - ${f}`);
    process.exit(1);
  }

  console.log('check:actions PASSED: all exported actions and route handlers are guarded.');
}

main();
