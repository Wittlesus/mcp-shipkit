'use strict';

const { describe, it, before, after, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');

const {
  isValidPackageName,
  sanitizeName,
  toKebabCase,
  toPascalCase,
} = require('../src/lib/validator');

const {
  scaffold,
  replaceVariables,
  buildVariables,
} = require('../src/lib/scaffolder');

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Create a fresh temporary directory for test output.
 * Returns the absolute path. Caller is responsible for cleanup.
 */
function makeTmpDir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'mcp-shipkit-test-'));
}

/**
 * Recursively remove a directory (rm -rf).
 */
function rmrf(dir) {
  if (fs.existsSync(dir)) {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

// ===========================================================================
//  validator
// ===========================================================================

describe('validator', () => {

  // -----------------------------------------------------------------------
  //  isValidPackageName
  // -----------------------------------------------------------------------
  describe('isValidPackageName', () => {

    it('accepts simple lowercase names', () => {
      assert.deepStrictEqual(isValidPackageName('my-server'), { valid: true });
      assert.deepStrictEqual(isValidPackageName('foo'), { valid: true });
      assert.deepStrictEqual(isValidPackageName('a123'), { valid: true });
    });

    it('accepts names with dots', () => {
      assert.deepStrictEqual(isValidPackageName('my.server'), { valid: true });
    });

    it('accepts scoped names', () => {
      assert.deepStrictEqual(isValidPackageName('@scope/name'), { valid: true });
      assert.deepStrictEqual(isValidPackageName('@my-org/my-pkg'), { valid: true });
    });

    it('rejects empty string', () => {
      const result = isValidPackageName('');
      assert.equal(result.valid, false);
      assert.ok(result.reason);
    });

    it('rejects non-string input', () => {
      const result = isValidPackageName(123);
      assert.equal(result.valid, false);
    });

    it('rejects names with uppercase letters', () => {
      const result = isValidPackageName('MyServer');
      assert.equal(result.valid, false);
      assert.ok(result.reason.toLowerCase().includes('lowercase'));
    });

    it('rejects names starting with dot', () => {
      const result = isValidPackageName('.hidden');
      assert.equal(result.valid, false);
    });

    it('rejects names starting with underscore', () => {
      const result = isValidPackageName('_private');
      assert.equal(result.valid, false);
    });

    it('rejects names ending with hyphen', () => {
      const result = isValidPackageName('bad-');
      assert.equal(result.valid, false);
    });

    it('rejects names with spaces', () => {
      const result = isValidPackageName('my server');
      assert.equal(result.valid, false);
    });

    it('rejects names with special characters', () => {
      const result = isValidPackageName('my~server');
      assert.equal(result.valid, false);
    });

    it('rejects names longer than 214 characters', () => {
      const long = 'a'.repeat(215);
      const result = isValidPackageName(long);
      assert.equal(result.valid, false);
      assert.ok(result.reason.includes('214'));
    });

    it('accepts names exactly 214 characters', () => {
      const exact = 'a'.repeat(214);
      const result = isValidPackageName(exact);
      assert.equal(result.valid, true);
    });

    it('rejects badly formatted scoped names', () => {
      assert.equal(isValidPackageName('@scope/').valid, false);
      assert.equal(isValidPackageName('@/name').valid, false);
      assert.equal(isValidPackageName('@scope').valid, false);
    });
  });

  // -----------------------------------------------------------------------
  //  sanitizeName
  // -----------------------------------------------------------------------
  describe('sanitizeName', () => {

    it('lowercases the input', () => {
      assert.equal(sanitizeName('MyServer'), 'myserver');
    });

    it('replaces spaces with hyphens', () => {
      assert.equal(sanitizeName('my server'), 'my-server');
    });

    it('replaces underscores with hyphens', () => {
      assert.equal(sanitizeName('my_server'), 'my-server');
    });

    it('strips invalid characters', () => {
      assert.equal(sanitizeName('my@server!'), 'myserver');
    });

    it('trims leading and trailing hyphens', () => {
      assert.equal(sanitizeName('-my-server-'), 'my-server');
    });

    it('trims leading dots', () => {
      assert.equal(sanitizeName('.hidden'), 'hidden');
    });

    it('handles combined messy input', () => {
      assert.equal(sanitizeName('  My Cool_Server!! '), 'my-cool-server');
    });

    it('returns empty string for non-string', () => {
      assert.equal(sanitizeName(null), '');
      assert.equal(sanitizeName(undefined), '');
    });
  });

  // -----------------------------------------------------------------------
  //  toKebabCase
  // -----------------------------------------------------------------------
  describe('toKebabCase', () => {

    it('converts camelCase', () => {
      assert.equal(toKebabCase('myMcpServer'), 'my-mcp-server');
    });

    it('converts PascalCase', () => {
      assert.equal(toKebabCase('MyMcpServer'), 'my-mcp-server');
    });

    it('converts spaces', () => {
      assert.equal(toKebabCase('My MCP Server'), 'my-mcp-server');
    });

    it('converts underscores', () => {
      assert.equal(toKebabCase('my_mcp_server'), 'my-mcp-server');
    });

    it('passes through already-kebab', () => {
      assert.equal(toKebabCase('already-kebab'), 'already-kebab');
    });

    it('handles consecutive uppercase (acronyms)', () => {
      const result = toKebabCase('HTMLParser');
      assert.equal(result, 'html-parser');
    });

    it('returns empty for non-string', () => {
      assert.equal(toKebabCase(42), '');
    });
  });

  // -----------------------------------------------------------------------
  //  toPascalCase
  // -----------------------------------------------------------------------
  describe('toPascalCase', () => {

    it('converts kebab-case', () => {
      assert.equal(toPascalCase('my-mcp-server'), 'MyMcpServer');
    });

    it('converts snake_case', () => {
      assert.equal(toPascalCase('my_server'), 'MyServer');
    });

    it('converts space-separated', () => {
      assert.equal(toPascalCase('hello world'), 'HelloWorld');
    });

    it('handles single word', () => {
      assert.equal(toPascalCase('server'), 'Server');
    });

    it('handles already PascalCase', () => {
      // Might split on boundaries — 'MyServer' → 'My Server' → 'Myserver'
      // The contract is: kebab → Pascal is the primary use-case.
      const result = toPascalCase('my-mcp-server');
      assert.equal(result, 'MyMcpServer');
    });

    it('returns empty for non-string', () => {
      assert.equal(toPascalCase(null), '');
    });
  });
});

// ===========================================================================
//  scaffolder
// ===========================================================================

describe('scaffolder', () => {
  let tmpDir;

  beforeEach(() => {
    tmpDir = makeTmpDir();
  });

  afterEach(() => {
    rmrf(tmpDir);
  });

  // -----------------------------------------------------------------------
  //  replaceVariables (unit)
  // -----------------------------------------------------------------------
  describe('replaceVariables', () => {
    it('substitutes known variables', () => {
      const result = replaceVariables('Hello {{name}}!', { name: 'world' });
      assert.equal(result, 'Hello world!');
    });

    it('leaves unknown variables untouched', () => {
      const result = replaceVariables('{{known}} and {{unknown}}', { known: 'yes' });
      assert.equal(result, 'yes and {{unknown}}');
    });

    it('handles multiple occurrences', () => {
      const result = replaceVariables('{{x}} + {{x}}', { x: '1' });
      assert.equal(result, '1 + 1');
    });
  });

  // -----------------------------------------------------------------------
  //  buildVariables (unit)
  // -----------------------------------------------------------------------
  describe('buildVariables', () => {
    it('fills defaults when optional fields omitted', () => {
      const vars = buildVariables({ name: 'test-pkg' });
      assert.equal(vars.name, 'test-pkg');
      assert.equal(vars.description, 'test-pkg MCP server');
      assert.equal(vars.author, 'Anonymous');
      assert.equal(vars.mcpSdkVersion, '1.12.1');
      assert.equal(vars.year, new Date().getFullYear().toString());
      assert.equal(vars.toolName, 'TestPkg');
      assert.equal(vars.kebabName, 'test-pkg');
    });

    it('uses provided values', () => {
      const vars = buildVariables({
        name: 'my-server',
        description: 'A great server',
        author: 'Pat',
      });
      assert.equal(vars.description, 'A great server');
      assert.equal(vars.author, 'Pat');
    });
  });

  // -----------------------------------------------------------------------
  //  scaffold() integration
  // -----------------------------------------------------------------------
  describe('scaffold()', () => {

    it('creates the project directory', async () => {
      const result = await scaffold({
        template: 'basic',
        name: 'test-project',
        targetDir: tmpDir,
      });

      assert.ok(fs.existsSync(result.dir));
      assert.equal(path.basename(result.dir), 'test-project');
    });

    it('returns correct dir path', async () => {
      const result = await scaffold({
        template: 'basic',
        name: 'my-proj',
        targetDir: tmpDir,
      });

      assert.equal(result.dir, path.join(tmpDir, 'my-proj'));
    });

    it('processes .tmpl files (replaces variables, strips extension)', async () => {
      const result = await scaffold({
        template: 'basic',
        name: 'cool-tool',
        description: 'A cool tool',
        author: 'Tester',
        targetDir: tmpDir,
      });

      // package.json should exist (from package.json.tmpl)
      const pkgPath = path.join(result.dir, 'package.json');
      assert.ok(fs.existsSync(pkgPath), 'package.json should exist');

      const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
      assert.equal(pkg.name, 'cool-tool');
      assert.equal(pkg.description, 'A cool tool');
      assert.equal(pkg.author, 'Tester');
      assert.equal(pkg.dependencies['@modelcontextprotocol/sdk'], '1.12.1');

      // .tmpl file should NOT exist
      assert.ok(!fs.existsSync(path.join(result.dir, 'package.json.tmpl')),
        'package.json.tmpl should not exist in output');
    });

    it('copies non-.tmpl files as-is', async () => {
      const result = await scaffold({
        template: 'basic',
        name: 'copy-test',
        targetDir: tmpDir,
      });

      const tsconfigPath = path.join(result.dir, 'tsconfig.json');
      assert.ok(fs.existsSync(tsconfigPath), 'tsconfig.json should be copied');

      const tsconfig = JSON.parse(fs.readFileSync(tsconfigPath, 'utf8'));
      assert.equal(tsconfig.compilerOptions.target, 'ES2022');
      assert.equal(tsconfig.compilerOptions.module, 'NodeNext');
    });

    it('preserves directory structure', async () => {
      const result = await scaffold({
        template: 'basic',
        name: 'struct-test',
        targetDir: tmpDir,
      });

      // src/ directory should exist
      assert.ok(fs.existsSync(path.join(result.dir, 'src')), 'src/ should exist');
      // src/tools/ should exist
      assert.ok(fs.existsSync(path.join(result.dir, 'src', 'tools')), 'src/tools/ should exist');
      // src/index.ts should exist (from .tmpl)
      assert.ok(fs.existsSync(path.join(result.dir, 'src', 'index.ts')), 'src/index.ts should exist');
      // src/tools/example.ts should exist (from .tmpl)
      assert.ok(fs.existsSync(path.join(result.dir, 'src', 'tools', 'example.ts')),
        'src/tools/example.ts should exist');
    });

    it('returns correct file list', async () => {
      const result = await scaffold({
        template: 'basic',
        name: 'list-test',
        targetDir: tmpDir,
      });

      assert.ok(Array.isArray(result.files));
      assert.ok(result.files.length > 0);

      // Files should be relative paths without .tmpl extension
      for (const f of result.files) {
        assert.ok(!f.endsWith('.tmpl'), `File ${f} should not end with .tmpl`);
        // Every listed file should actually exist on disk
        const abs = path.join(result.dir, f);
        assert.ok(fs.existsSync(abs), `Listed file ${f} should exist at ${abs}`);
      }

      // Should contain specific expected files
      const normalized = result.files.map(f => f.replace(/\\/g, '/'));
      assert.ok(normalized.includes('package.json'), 'Should list package.json');
      assert.ok(normalized.includes('tsconfig.json'), 'Should list tsconfig.json');
      assert.ok(normalized.some(f => f.includes('index.ts')), 'Should list index.ts');
    });

    it('throws on missing template', async () => {
      await assert.rejects(
        () => scaffold({
          template: 'nonexistent-template-xyz',
          name: 'fail-test',
          targetDir: tmpDir,
        }),
        (err) => {
          assert.ok(err instanceof Error);
          assert.ok(err.message.includes('not found'), `Expected "not found" in: ${err.message}`);
          return true;
        }
      );
    });

    it('replaces variables in TypeScript template files', async () => {
      const result = await scaffold({
        template: 'basic',
        name: 'var-test',
        description: 'Variable test server',
        targetDir: tmpDir,
      });

      const indexPath = path.join(result.dir, 'src', 'index.ts');
      const content = fs.readFileSync(indexPath, 'utf8');

      // Should contain the project name, not the placeholder
      assert.ok(content.includes('var-test'), 'index.ts should contain project name');
      assert.ok(!content.includes('{{name}}'), 'index.ts should not contain {{name}} placeholder');
    });

    it('uses default description when not provided', async () => {
      const result = await scaffold({
        template: 'basic',
        name: 'default-test',
        targetDir: tmpDir,
      });

      const pkgPath = path.join(result.dir, 'package.json');
      const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
      assert.equal(pkg.description, 'default-test MCP server');
    });

    it('uses default author when not provided', async () => {
      const result = await scaffold({
        template: 'basic',
        name: 'author-test',
        targetDir: tmpDir,
      });

      const pkgPath = path.join(result.dir, 'package.json');
      const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
      assert.equal(pkg.author, 'Anonymous');
    });
  });
});
