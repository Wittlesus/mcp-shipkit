'use strict';

const path = require('path');
const fs = require('fs');
const { execFileSync } = require('child_process');

const c = {
  reset: '\x1b[0m',
  bold: '\x1b[1m',
  dim: '\x1b[2m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  cyan: '\x1b[36m',
};

const PASS = `${c.green}PASS${c.reset}`;
const FAIL = `${c.red}FAIL${c.reset}`;
const WARN = `${c.yellow}WARN${c.reset}`;

/**
 * Test/validate command handler.
 * @param {string} [targetPath] - path to the MCP server project (default: cwd)
 * @param {object} options - CLI options
 */
module.exports = async function test(targetPath, options) {
  const projectDir = path.resolve(targetPath || process.cwd());
  const strict = options.strict || false;

  console.log(`\n${c.cyan}${c.bold}Validating MCP server${c.reset} ${c.dim}${projectDir}${c.reset}\n`);

  let passed = 0;
  let failed = 0;
  let warned = 0;

  function pass(msg) {
    console.log(`  ${PASS}  ${msg}`);
    passed++;
  }

  function fail(msg) {
    console.log(`  ${FAIL}  ${msg}`);
    failed++;
  }

  function warn(msg) {
    console.log(`  ${WARN}  ${msg}`);
    warned++;
    if (strict) {
      failed++;
    }
  }

  // 1. Check package.json exists
  const pkgPath = path.join(projectDir, 'package.json');
  if (!fs.existsSync(pkgPath)) {
    fail('package.json not found');
    printSummary(passed, failed, warned, strict);
    process.exit(1);
  }
  pass('package.json exists');

  // 2. Check @modelcontextprotocol/sdk in dependencies
  let pkg;
  try {
    pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
  } catch (err) {
    fail(`package.json is not valid JSON: ${err.message}`);
    printSummary(passed, failed, warned, strict);
    process.exit(1);
  }

  const deps = pkg.dependencies || {};
  const devDeps = pkg.devDependencies || {};
  const hasMcpSdk = '@modelcontextprotocol/sdk' in deps || '@modelcontextprotocol/sdk' in devDeps;

  if (hasMcpSdk) {
    pass('@modelcontextprotocol/sdk found in dependencies');
  } else {
    fail('@modelcontextprotocol/sdk not found in dependencies or devDependencies');
  }

  // 3. Check src/index.ts exists
  const indexPath = path.join(projectDir, 'src', 'index.ts');
  if (fs.existsSync(indexPath)) {
    pass('src/index.ts exists');
  } else {
    fail('src/index.ts not found');
  }

  // 4. Check tsconfig.json exists
  const tsconfigPath = path.join(projectDir, 'tsconfig.json');
  if (fs.existsSync(tsconfigPath)) {
    pass('tsconfig.json exists');
  } else {
    warn('tsconfig.json not found (recommended for TypeScript projects)');
  }

  // 5. If tsconfig.json present, try running tsc --noEmit
  if (fs.existsSync(tsconfigPath)) {
    console.log(`\n  ${c.dim}Running TypeScript compiler check...${c.reset}`);
    try {
      execFileSync('npx', ['tsc', '--noEmit'], {
        cwd: projectDir,
        stdio: 'pipe',
        timeout: 60000,
        shell: true,
      });
      pass('TypeScript compilation (tsc --noEmit)');
    } catch (err) {
      const stderr = err.stderr ? err.stderr.toString().trim() : '';
      const stdout = err.stdout ? err.stdout.toString().trim() : '';
      const output = stderr || stdout;

      if (output.includes('is not recognized') || output.includes('command not found') || output.includes('not found')) {
        warn('TypeScript compiler (tsc) not found — install typescript to enable compilation checks');
      } else {
        fail('TypeScript compilation failed');
        if (output) {
          // Show up to 15 lines of error output
          const lines = output.split('\n').slice(0, 15);
          lines.forEach((line) => {
            console.log(`    ${c.dim}${line}${c.reset}`);
          });
          const remaining = output.split('\n').length - 15;
          if (remaining > 0) {
            console.log(`    ${c.dim}... and ${remaining} more lines${c.reset}`);
          }
        }
      }
    }
  }

  // 6. Additional checks
  // Check for build script
  if (pkg.scripts && pkg.scripts.build) {
    pass('Build script defined');
  } else {
    warn('No "build" script in package.json');
  }

  // Check for main/bin entry point
  if (pkg.main || pkg.bin) {
    pass('Entry point (main/bin) defined in package.json');
  } else {
    warn('No "main" or "bin" field in package.json');
  }

  console.log();
  printSummary(passed, failed, warned, strict);

  if (failed > 0) {
    process.exit(1);
  }
};

function printSummary(passed, failed, warned, strict) {
  const total = passed + failed + (strict ? 0 : warned);
  const status = failed > 0
    ? `${c.red}${c.bold}FAILED${c.reset}`
    : `${c.green}${c.bold}ALL CHECKS PASSED${c.reset}`;

  console.log(`${c.bold}Results:${c.reset} ${passed} passed, ${failed} failed${warned > 0 ? `, ${warned} warnings` : ''} ${c.dim}(${total} total)${c.reset}`);
  console.log(`${status}\n`);
}
