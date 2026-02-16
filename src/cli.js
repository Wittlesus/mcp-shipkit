'use strict';

const { Command } = require('commander');
const pkg = require('../package.json');

const program = new Command();

program
  .name('mcp-shipkit')
  .description('Production-ready MCP server starter kit — scaffold, test, and publish MCP servers in minutes')
  .version(pkg.version);

program
  .command('create <name>')
  .description('Create a new MCP server project')
  .option('-t, --template <type>', 'Template: basic, api-wrapper, database', 'basic')
  .option('-d, --description <desc>', 'Project description')
  .option('-a, --author <name>', 'Author name')
  .option('--no-install', 'Skip npm install after scaffolding')
  .action(async (name, options) => {
    try {
      const create = require('./commands/create.js');
      await create(name, options);
    } catch (err) {
      console.error(`\x1b[31mError: ${err.message}\x1b[0m`);
      process.exit(1);
    }
  });

program
  .command('test [path]')
  .description('Validate your MCP server project')
  .option('--strict', 'Fail on warnings too')
  .action(async (targetPath, options) => {
    try {
      const test = require('./commands/test.js');
      await test(targetPath, options);
    } catch (err) {
      console.error(`\x1b[31mError: ${err.message}\x1b[0m`);
      process.exit(1);
    }
  });

program
  .command('publish [path]')
  .description('Build and publish your MCP server')
  .option('--dry-run', 'Run npm publish --dry-run')
  .option('--tag <tag>', 'npm publish tag (default: latest)')
  .action(async (targetPath, options) => {
    try {
      const publish = require('./commands/publish.js');
      await publish(targetPath, options);
    } catch (err) {
      console.error(`\x1b[31mError: ${err.message}\x1b[0m`);
      process.exit(1);
    }
  });

program.parse(process.argv);
