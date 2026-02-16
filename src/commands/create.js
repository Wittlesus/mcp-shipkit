'use strict';

const path = require('path');
const fs = require('fs');
const readline = require('readline');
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

const TEMPLATES = ['basic', 'api-wrapper', 'database'];

const TEMPLATE_DESCRIPTIONS = {
  'basic': 'Minimal MCP server with one example tool',
  'api-wrapper': 'MCP server that wraps a REST API',
  'database': 'MCP server with database connectivity (SQLite)',
};

/**
 * Prompt the user to select a template using readline (no inquirer).
 * Returns the selected template name.
 */
function promptTemplate() {
  return new Promise((resolve) => {
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
    });

    console.log(`\n${c.bold}Select a template:${c.reset}\n`);
    TEMPLATES.forEach((t, i) => {
      console.log(`  ${c.cyan}${i + 1}${c.reset}) ${c.bold}${t}${c.reset} ${c.dim}— ${TEMPLATE_DESCRIPTIONS[t]}${c.reset}`);
    });
    console.log();

    const ask = () => {
      rl.question(`${c.yellow}Choose (1-${TEMPLATES.length}):${c.reset} `, (answer) => {
        const num = parseInt(answer, 10);
        if (num >= 1 && num <= TEMPLATES.length) {
          rl.close();
          resolve(TEMPLATES[num - 1]);
        } else {
          console.log(`${c.red}Invalid choice. Please enter a number between 1 and ${TEMPLATES.length}.${c.reset}`);
          ask();
        }
      });
    };

    ask();
  });
}

/**
 * Create command handler.
 * @param {string} name - project name
 * @param {object} options - CLI options
 */
module.exports = async function create(name, options) {
  const validator = require('../lib/validator.js');
  const scaffolder = require('../lib/scaffolder.js');

  // 1. Validate project name
  const validation = validator.isValidPackageName(name);
  if (!validation.valid) {
    console.error(`${c.red}${c.bold}Invalid project name:${c.reset}${c.red} ${validation.reason}${c.reset}`);
    const suggested = validator.sanitizeName(name);
    if (suggested && suggested !== name) {
      console.log(`${c.yellow}Suggestion: ${c.bold}${suggested}${c.reset}`);
    }
    process.exit(1);
  }

  // 2. Check if target directory already exists
  const targetDir = process.cwd();
  const projectDir = path.join(targetDir, name);

  if (fs.existsSync(projectDir)) {
    console.error(`${c.red}${c.bold}Directory already exists:${c.reset}${c.red} ${projectDir}${c.reset}`);
    console.error(`${c.yellow}Choose a different name or remove the existing directory.${c.reset}`);
    process.exit(1);
  }

  // 3. Determine template — prompt if not specified or if default was used and stdin is a TTY
  let template = options.template;

  if (!template || (template === 'basic' && !process.argv.includes('-t') && !process.argv.includes('--template'))) {
    // If stdin is a TTY and no explicit --template flag was passed, offer selection
    if (process.stdin.isTTY) {
      template = await promptTemplate();
    } else {
      template = 'basic';
    }
  }

  // Validate template choice
  if (!TEMPLATES.includes(template)) {
    console.error(`${c.red}${c.bold}Unknown template:${c.reset}${c.red} ${template}${c.reset}`);
    console.error(`${c.yellow}Available templates: ${TEMPLATES.join(', ')}${c.reset}`);
    process.exit(1);
  }

  // 4. Scaffold the project
  console.log(`\n${c.cyan}${c.bold}Creating${c.reset} ${c.bold}${name}${c.reset} ${c.dim}(template: ${template})${c.reset}\n`);

  const description = options.description || `An MCP server built with mcp-shipkit`;
  const author = options.author || '';

  let result;
  try {
    result = await scaffolder.scaffold({
      template,
      name,
      description,
      author,
      targetDir,
    });
  } catch (err) {
    console.error(`${c.red}${c.bold}Scaffold failed:${c.reset}${c.red} ${err.message}${c.reset}`);
    process.exit(1);
  }

  console.log(`${c.green}${c.bold}Scaffolded ${result.files.length} files${c.reset}`);
  result.files.forEach((f) => {
    const relative = path.relative(projectDir, f);
    console.log(`  ${c.dim}${relative}${c.reset}`);
  });

  // 5. Optionally run npm install (using execFileSync to avoid shell injection)
  if (options.install !== false) {
    console.log(`\n${c.cyan}Installing dependencies...${c.reset}\n`);
    try {
      execFileSync('npm', ['install'], {
        cwd: result.dir,
        stdio: 'inherit',
        shell: true,
      });
      console.log(`\n${c.green}${c.bold}Dependencies installed.${c.reset}`);
    } catch (err) {
      console.warn(`\n${c.yellow}${c.bold}Warning:${c.reset}${c.yellow} npm install failed. You can run it manually.${c.reset}`);
    }
  } else {
    console.log(`\n${c.yellow}Skipping npm install (--no-install)${c.reset}`);
  }

  // 6. Print success message with next steps
  console.log(`
${c.green}${c.bold}Success!${c.reset} Created ${c.bold}${name}${c.reset} at ${c.dim}${result.dir}${c.reset}

${c.bold}Next steps:${c.reset}

  ${c.cyan}cd ${name}${c.reset}${options.install === false ? `\n  ${c.cyan}npm install${c.reset}` : ''}
  ${c.cyan}npm run build${c.reset}        ${c.dim}— Compile TypeScript${c.reset}
  ${c.cyan}npm start${c.reset}            ${c.dim}— Start the MCP server${c.reset}

${c.bold}Test with Claude Desktop:${c.reset}

  Add to your ${c.dim}claude_desktop_config.json${c.reset}:

  ${c.dim}{
    "mcpServers": {
      "${name}": {
        "command": "node",
        "args": ["${result.dir.replace(/\\/g, '/')}/dist/index.js"]
      }
    }
  }${c.reset}

${c.bold}When ready to publish:${c.reset}

  ${c.cyan}mcp-shipkit test${c.reset}      ${c.dim}— Validate your server${c.reset}
  ${c.cyan}mcp-shipkit publish${c.reset}   ${c.dim}— Build and publish to npm${c.reset}
`);
};
