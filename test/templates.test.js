'use strict';

const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');

const { scaffold } = require('../src/lib/scaffolder');

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function makeTmpDir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'mcp-shipkit-tmpl-test-'));
}

function rmrf(dir) {
  if (fs.existsSync(dir)) {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

/**
 * Read a file from a scaffold result directory and return its content.
 */
function readFile(dir, ...segments) {
  return fs.readFileSync(path.join(dir, ...segments), 'utf8');
}

/**
 * Parse a JSON file from a scaffold result directory.
 */
function readJSON(dir, ...segments) {
  return JSON.parse(readFile(dir, ...segments));
}

// ===========================================================================
//  basic template
// ===========================================================================

describe('basic template', () => {
  let tmpDir;
  let result;

  before(async () => {
    tmpDir = makeTmpDir();
    result = await scaffold({
      template: 'basic',
      name: 'my-basic-server',
      description: 'A basic MCP server for testing',
      author: 'TestAuthor',
      targetDir: tmpDir,
    });
  });

  after(() => {
    rmrf(tmpDir);
  });

  it('renders package.json with correct name', () => {
    const pkg = readJSON(result.dir, 'package.json');
    assert.equal(pkg.name, 'my-basic-server');
  });

  it('renders package.json with correct description', () => {
    const pkg = readJSON(result.dir, 'package.json');
    assert.equal(pkg.description, 'A basic MCP server for testing');
  });

  it('renders package.json with correct author', () => {
    const pkg = readJSON(result.dir, 'package.json');
    assert.equal(pkg.author, 'TestAuthor');
  });

  it('renders package.json with MCP SDK dependency', () => {
    const pkg = readJSON(result.dir, 'package.json');
    assert.ok(pkg.dependencies, 'should have dependencies');
    assert.equal(
      pkg.dependencies['@modelcontextprotocol/sdk'],
      '1.12.1',
      'MCP SDK version should be 1.12.1'
    );
  });

  it('renders package.json with zod dependency', () => {
    const pkg = readJSON(result.dir, 'package.json');
    assert.ok(pkg.dependencies.zod, 'should have zod dependency');
  });

  it('renders package.json with TypeScript devDependency', () => {
    const pkg = readJSON(result.dir, 'package.json');
    assert.ok(pkg.devDependencies, 'should have devDependencies');
    assert.ok(pkg.devDependencies.typescript, 'should have typescript');
    assert.ok(pkg.devDependencies['@types/node'], 'should have @types/node');
  });

  it('renders package.json with build scripts', () => {
    const pkg = readJSON(result.dir, 'package.json');
    assert.ok(pkg.scripts, 'should have scripts');
    assert.equal(pkg.scripts.build, 'tsc');
    assert.ok(pkg.scripts.start, 'should have start script');
  });

  it('renders index.ts with correct server name', () => {
    const content = readFile(result.dir, 'src', 'index.ts');
    assert.ok(content.includes('"my-basic-server"'), 'Should contain server name');
    assert.ok(!content.includes('{{name}}'), 'Should not contain {{name}} placeholder');
  });

  it('renders index.ts with MCP SDK imports', () => {
    const content = readFile(result.dir, 'src', 'index.ts');
    assert.ok(
      content.includes('@modelcontextprotocol/sdk/server/mcp.js'),
      'Should import from MCP SDK mcp.js'
    );
    assert.ok(
      content.includes('@modelcontextprotocol/sdk/server/stdio.js'),
      'Should import from MCP SDK stdio.js'
    );
  });

  it('renders example tool with project name', () => {
    const content = readFile(result.dir, 'src', 'tools', 'example.ts');
    assert.ok(content.includes('my-basic-server'), 'Tool file should reference project name');
    assert.ok(!content.includes('{{name}}'), 'Should not contain placeholder');
  });

  it('copies tsconfig.json unchanged', () => {
    const tsconfig = readJSON(result.dir, 'tsconfig.json');
    assert.equal(tsconfig.compilerOptions.target, 'ES2022');
    assert.equal(tsconfig.compilerOptions.module, 'NodeNext');
    assert.equal(tsconfig.compilerOptions.moduleResolution, 'NodeNext');
    assert.equal(tsconfig.compilerOptions.outDir, 'dist');
    assert.equal(tsconfig.compilerOptions.rootDir, 'src');
    assert.equal(tsconfig.compilerOptions.strict, true);

    // tsconfig should NOT contain any template variables
    const raw = readFile(result.dir, 'tsconfig.json');
    assert.ok(!raw.includes('{{'), 'tsconfig.json should have no template variables');
  });

  it('renders README.md with project info', () => {
    const content = readFile(result.dir, 'README.md');
    assert.ok(content.includes('my-basic-server'), 'README should contain project name');
    assert.ok(content.includes('A basic MCP server for testing'), 'README should contain description');
    assert.ok(!content.includes('{{name}}'), 'README should not contain {{name}}');
    assert.ok(!content.includes('{{description}}'), 'README should not contain {{description}}');
  });
});

// ===========================================================================
//  api-wrapper template
// ===========================================================================

describe('api-wrapper template', () => {
  let tmpDir;
  let result;

  before(async () => {
    tmpDir = makeTmpDir();
    result = await scaffold({
      template: 'api-wrapper',
      name: 'my-api-wrapper',
      description: 'Wraps a REST API',
      author: 'ApiDev',
      targetDir: tmpDir,
    });
  });

  after(() => {
    rmrf(tmpDir);
  });

  it('renders package.json with correct name and description', () => {
    const pkg = readJSON(result.dir, 'package.json');
    assert.equal(pkg.name, 'my-api-wrapper');
    assert.equal(pkg.description, 'Wraps a REST API');
  });

  it('renders package.json with MCP SDK dependency', () => {
    const pkg = readJSON(result.dir, 'package.json');
    assert.equal(pkg.dependencies['@modelcontextprotocol/sdk'], '1.12.1');
  });

  it('renders package.json with zod dependency', () => {
    const pkg = readJSON(result.dir, 'package.json');
    assert.ok(pkg.dependencies.zod, 'should have zod');
  });

  it('renders index.ts with correct server name', () => {
    const content = readFile(result.dir, 'src', 'index.ts');
    assert.ok(content.includes('"my-api-wrapper"'), 'Should have correct server name');
    assert.ok(content.includes('registerApiTools'), 'Should register API tools');
  });

  it('renders api-client.ts with project name in comments', () => {
    const content = readFile(result.dir, 'src', 'lib', 'api-client.ts');
    assert.ok(content.includes('my-api-wrapper'), 'Should reference project name');
    assert.ok(!content.includes('{{name}}'), 'Should not contain placeholder');
  });

  it('renders api-client.ts with HTTP methods', () => {
    const content = readFile(result.dir, 'src', 'lib', 'api-client.ts');
    assert.ok(content.includes('async get('), 'Should have GET method');
    assert.ok(content.includes('async post('), 'Should have POST method');
    assert.ok(content.includes('async put('), 'Should have PUT method');
    assert.ok(content.includes('async delete('), 'Should have DELETE method');
  });

  it('renders api-tool.ts with tool definitions', () => {
    const content = readFile(result.dir, 'src', 'tools', 'api-tool.ts');
    assert.ok(content.includes('list_items'), 'Should have list_items tool');
    assert.ok(content.includes('get_item'), 'Should have get_item tool');
    assert.ok(!content.includes('{{name}}'), 'Should not contain placeholder');
  });

  it('copies tsconfig.json unchanged', () => {
    const raw = readFile(result.dir, 'tsconfig.json');
    assert.ok(!raw.includes('{{'), 'tsconfig should have no template variables');
    const tsconfig = readJSON(result.dir, 'tsconfig.json');
    assert.equal(tsconfig.compilerOptions.target, 'ES2022');
  });

  it('renders README.md', () => {
    const content = readFile(result.dir, 'README.md');
    assert.ok(content.includes('my-api-wrapper'), 'README should contain project name');
    assert.ok(!content.includes('{{'), 'README should not contain placeholders');
  });
});

// ===========================================================================
//  database template
// ===========================================================================

describe('database template', () => {
  let tmpDir;
  let result;

  before(async () => {
    tmpDir = makeTmpDir();
    result = await scaffold({
      template: 'database',
      name: 'my-db-server',
      description: 'Database connector',
      author: 'DbDev',
      targetDir: tmpDir,
    });
  });

  after(() => {
    rmrf(tmpDir);
  });

  it('renders package.json with correct name', () => {
    const pkg = readJSON(result.dir, 'package.json');
    assert.equal(pkg.name, 'my-db-server');
    assert.equal(pkg.description, 'Database connector');
  });

  it('renders package.json with better-sqlite3 dependency', () => {
    const pkg = readJSON(result.dir, 'package.json');
    assert.ok(
      pkg.dependencies['better-sqlite3'],
      'should have better-sqlite3 dependency'
    );
  });

  it('renders package.json with MCP SDK dependency', () => {
    const pkg = readJSON(result.dir, 'package.json');
    assert.equal(pkg.dependencies['@modelcontextprotocol/sdk'], '1.12.1');
  });

  it('renders package.json with @types/better-sqlite3 devDependency', () => {
    const pkg = readJSON(result.dir, 'package.json');
    assert.ok(
      pkg.devDependencies['@types/better-sqlite3'],
      'should have @types/better-sqlite3'
    );
  });

  it('renders index.ts with correct server name', () => {
    const content = readFile(result.dir, 'src', 'index.ts');
    assert.ok(content.includes('"my-db-server"'), 'Should have correct server name');
    assert.ok(content.includes('registerQueryTools'), 'Should register query tools');
  });

  it('renders db.ts with database connection wrapper', () => {
    const content = readFile(result.dir, 'src', 'lib', 'db.ts');
    assert.ok(content.includes('my-db-server'), 'Should reference project name');
    assert.ok(content.includes('better-sqlite3'), 'Should import better-sqlite3');
    assert.ok(content.includes('DATABASE_PATH'), 'Should reference DATABASE_PATH env var');
    assert.ok(!content.includes('{{name}}'), 'Should not contain placeholder');
  });

  it('renders db.ts with getDb and closeDb exports', () => {
    const content = readFile(result.dir, 'src', 'lib', 'db.ts');
    assert.ok(content.includes('export function getDb'), 'Should export getDb');
    assert.ok(content.includes('export function closeDb'), 'Should export closeDb');
  });

  it('renders query.ts with query and list_tables tools', () => {
    const content = readFile(result.dir, 'src', 'tools', 'query.ts');
    assert.ok(content.includes('"query"'), 'Should have query tool');
    assert.ok(content.includes('"list_tables"'), 'Should have list_tables tool');
    assert.ok(content.includes('SELECT'), 'Should reference SELECT for read-only check');
    assert.ok(!content.includes('{{name}}'), 'Should not contain placeholder');
  });

  it('copies tsconfig.json unchanged', () => {
    const raw = readFile(result.dir, 'tsconfig.json');
    assert.ok(!raw.includes('{{'), 'tsconfig should have no template variables');
    const tsconfig = readJSON(result.dir, 'tsconfig.json');
    assert.equal(tsconfig.compilerOptions.target, 'ES2022');
  });

  it('renders README.md', () => {
    const content = readFile(result.dir, 'README.md');
    assert.ok(content.includes('my-db-server'), 'README should contain project name');
    assert.ok(content.includes('DATABASE_PATH'), 'README should mention DATABASE_PATH');
    assert.ok(!content.includes('{{'), 'README should not contain placeholders');
  });
});
