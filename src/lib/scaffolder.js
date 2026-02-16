'use strict';

const fs = require('fs');
const path = require('path');
const { toPascalCase, toKebabCase } = require('./validator');

/**
 * Resolve the absolute path to a built-in template directory.
 *
 * @param {string} template  Template name (e.g. 'basic')
 * @returns {string}
 */
function resolveTemplateDir(template) {
  return path.join(__dirname, '..', 'templates', template);
}

/**
 * Recursively walk a directory and return all file paths (no directories).
 *
 * @param {string} dir  Directory to walk
 * @param {string} [base='']  Base path for relative names
 * @returns {string[]}  Relative file paths
 */
function walkDir(dir, base) {
  if (base === undefined) base = '';
  const results = [];
  const entries = fs.readdirSync(dir, { withFileTypes: true });

  for (const entry of entries) {
    const rel = base ? path.join(base, entry.name) : entry.name;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkDir(full, rel));
    } else {
      results.push(rel);
    }
  }

  return results;
}

/**
 * Replace all `{{variableName}}` occurrences in `content` with values from
 * the `variables` map.
 *
 * @param {string} content
 * @param {Record<string, string>} variables
 * @returns {string}
 */
function replaceVariables(content, variables) {
  return content.replace(/\{\{(\w+)\}\}/g, (match, key) => {
    return key in variables ? variables[key] : match;
  });
}

/**
 * Build the standard variables map from scaffold options.
 *
 * @param {{ name: string, description?: string, author?: string }} opts
 * @returns {Record<string, string>}
 */
function buildVariables(opts) {
  return {
    name: opts.name,
    description: opts.description || `${opts.name} MCP server`,
    author: opts.author || 'Anonymous',
    mcpSdkVersion: '1.12.1',
    year: new Date().getFullYear().toString(),
    toolName: toPascalCase(opts.name),
    kebabName: toKebabCase(opts.name),
  };
}

/**
 * Scaffold a new MCP server project from a built-in template.
 *
 * 1. Resolves the template directory.
 * 2. Validates it exists.
 * 3. Creates `targetDir/name/`.
 * 4. Walks the template tree; for every file:
 *    - `.tmpl` files: variable-substitution then write without `.tmpl` suffix.
 *    - Other files: copied byte-for-byte.
 * 5. Returns `{ dir, files }`.
 *
 * @param {{
 *   template: string,
 *   name: string,
 *   description?: string,
 *   author?: string,
 *   targetDir: string,
 * }} opts
 * @returns {Promise<{ dir: string, files: string[] }>}
 */
async function scaffold(opts) {
  const { template, name, targetDir } = opts;

  // 1. Resolve template directory
  const templateDir = resolveTemplateDir(template);

  // 2. Validate template exists
  if (!fs.existsSync(templateDir)) {
    throw new Error(`Template "${template}" not found at ${templateDir}`);
  }

  const stat = fs.statSync(templateDir);
  if (!stat.isDirectory()) {
    throw new Error(`Template "${template}" is not a directory`);
  }

  // 3. Create project directory
  const projectDir = path.join(targetDir, name);
  fs.mkdirSync(projectDir, { recursive: true });

  // 4. Build variables map
  const variables = buildVariables(opts);

  // 5. Walk template and process files
  const templateFiles = walkDir(templateDir);
  const createdFiles = [];

  for (const relPath of templateFiles) {
    const srcPath = path.join(templateDir, relPath);

    // Determine destination path — strip .tmpl extension if present
    const isTmpl = relPath.endsWith('.tmpl');
    const destRelPath = isTmpl ? relPath.slice(0, -5) : relPath;
    const destPath = path.join(projectDir, destRelPath);

    // Ensure parent directory exists
    const destParent = path.dirname(destPath);
    fs.mkdirSync(destParent, { recursive: true });

    if (isTmpl) {
      // Read, substitute variables, write
      const content = fs.readFileSync(srcPath, 'utf8');
      const rendered = replaceVariables(content, variables);
      fs.writeFileSync(destPath, rendered, 'utf8');
    } else {
      // Copy as-is
      fs.copyFileSync(srcPath, destPath);
    }

    createdFiles.push(destRelPath);
  }

  return {
    dir: projectDir,
    files: createdFiles,
  };
}

module.exports = {
  scaffold,
  // Exported for testing
  replaceVariables,
  buildVariables,
  walkDir,
  resolveTemplateDir,
};
