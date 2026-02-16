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

/**
 * Publish command handler.
 * @param {string} [targetPath] - path to the MCP server project (default: cwd)
 * @param {object} options - CLI options
 */
module.exports = async function publish(targetPath, options) {
  const projectDir = path.resolve(targetPath || process.cwd());
  const dryRun = options.dryRun || false;
  const tag = options.tag || null;

  console.log(`\n${c.cyan}${c.bold}Publishing MCP server${c.reset} ${c.dim}${projectDir}${c.reset}`);
  if (dryRun) {
    console.log(`${c.yellow}${c.bold}DRY RUN${c.reset} ${c.dim}— no packages will be published${c.reset}`);
  }
  console.log();

  // 1. Check package.json exists
  const pkgPath = path.join(projectDir, 'package.json');
  if (!fs.existsSync(pkgPath)) {
    console.error(`${c.red}${c.bold}Error:${c.reset}${c.red} package.json not found in ${projectDir}${c.reset}`);
    console.error(`${c.yellow}Make sure you're in an MCP server project directory.${c.reset}`);
    process.exit(1);
  }

  let pkg;
  try {
    pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
  } catch (err) {
    console.error(`${c.red}${c.bold}Error:${c.reset}${c.red} package.json is not valid JSON: ${err.message}${c.reset}`);
    process.exit(1);
  }

  console.log(`  ${c.bold}Package:${c.reset}  ${pkg.name || 'unnamed'}`);
  console.log(`  ${c.bold}Version:${c.reset}  ${pkg.version || '0.0.0'}`);
  console.log();

  // 2. Run build (tsc compile)
  console.log(`${c.cyan}Building...${c.reset}`);

  if (pkg.scripts && pkg.scripts.build) {
    try {
      execFileSync('npm', ['run', 'build'], {
        cwd: projectDir,
        stdio: 'inherit',
        timeout: 120000,
        shell: true,
      });
      console.log(`${c.green}${c.bold}Build succeeded.${c.reset}\n`);
    } catch (err) {
      console.error(`\n${c.red}${c.bold}Build failed.${c.reset}`);
      console.error(`${c.yellow}Fix build errors before publishing.${c.reset}`);
      process.exit(1);
    }
  } else {
    console.warn(`${c.yellow}${c.bold}Warning:${c.reset}${c.yellow} No "build" script in package.json. Skipping build step.${c.reset}\n`);
  }

  // 3. Check dist/ directory was created
  const distDir = path.join(projectDir, 'dist');
  if (!fs.existsSync(distDir)) {
    console.error(`${c.red}${c.bold}Error:${c.reset}${c.red} dist/ directory not found after build.${c.reset}`);
    console.error(`${c.yellow}Ensure your build script outputs to dist/. Check your tsconfig.json "outDir" setting.${c.reset}`);
    process.exit(1);
  }

  // Check dist/ is not empty
  const distFiles = fs.readdirSync(distDir);
  if (distFiles.length === 0) {
    console.error(`${c.red}${c.bold}Error:${c.reset}${c.red} dist/ directory is empty after build.${c.reset}`);
    console.error(`${c.yellow}Check your build configuration.${c.reset}`);
    process.exit(1);
  }

  console.log(`${c.green}Found ${distFiles.length} file(s) in dist/${c.reset}\n`);

  // 4. Run npm publish
  console.log(`${c.cyan}Publishing${dryRun ? ' (dry run)' : ''}...${c.reset}\n`);

  const publishArgs = ['publish'];
  if (dryRun) {
    publishArgs.push('--dry-run');
  }
  if (tag) {
    publishArgs.push('--tag', tag);
  }

  try {
    execFileSync('npm', publishArgs, {
      cwd: projectDir,
      stdio: 'inherit',
      timeout: 120000,
      shell: true,
    });
  } catch (err) {
    console.error(`\n${c.red}${c.bold}Publish failed.${c.reset}`);
    if (!dryRun) {
      console.error(`${c.yellow}Common fixes:${c.reset}`);
      console.error(`  ${c.dim}- Run ${c.reset}${c.cyan}npm login${c.reset}${c.dim} if not authenticated${c.reset}`);
      console.error(`  ${c.dim}- Check the package name isn't already taken on npm${c.reset}`);
      console.error(`  ${c.dim}- Bump the version in package.json if already published${c.reset}`);
    }
    process.exit(1);
  }

  // 5. Report success
  if (dryRun) {
    console.log(`\n${c.green}${c.bold}Dry run complete!${c.reset} No package was published.`);
    console.log(`${c.dim}Run without --dry-run to publish for real.${c.reset}\n`);
  } else {
    console.log(`
${c.green}${c.bold}Published ${pkg.name}@${pkg.version} successfully!${c.reset}

${c.bold}Install it:${c.reset}
  ${c.cyan}npm install ${pkg.name}${c.reset}

${c.bold}Users can add it to Claude Desktop:${c.reset}
  ${c.dim}{
    "mcpServers": {
      "${pkg.name}": {
        "command": "npx",
        "args": ["${pkg.name}"]
      }
    }
  }${c.reset}
`);
  }
};
