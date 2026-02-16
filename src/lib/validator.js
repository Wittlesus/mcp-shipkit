'use strict';

/**
 * npm package name validation and case-conversion utilities.
 *
 * Rules follow the npm-package-name specification:
 *   https://github.com/npm/validate-npm-package-name
 *
 * CommonJS only. No external dependencies.
 */

/**
 * Validate whether `name` is a legal npm package name.
 *
 * @param {string} name
 * @returns {{ valid: boolean, reason?: string }}
 */
function isValidPackageName(name) {
  if (typeof name !== 'string') {
    return { valid: false, reason: 'Name must be a string' };
  }

  if (name.length === 0) {
    return { valid: false, reason: 'Name must not be empty' };
  }

  if (name.length > 214) {
    return { valid: false, reason: 'Name must be 214 characters or fewer' };
  }

  // Scoped package: @scope/name
  if (name.startsWith('@')) {
    const parts = name.slice(1).split('/');
    if (parts.length !== 2 || !parts[0] || !parts[1]) {
      return { valid: false, reason: 'Scoped package must be in @scope/name format' };
    }
    const scopeResult = _validateBareName(parts[0]);
    if (!scopeResult.valid) {
      return { valid: false, reason: `Invalid scope: ${scopeResult.reason}` };
    }
    const nameResult = _validateBareName(parts[1]);
    if (!nameResult.valid) {
      return { valid: false, reason: `Invalid name: ${nameResult.reason}` };
    }
    return { valid: true };
  }

  return _validateBareName(name);
}

/**
 * Validate a bare (unscoped) package name segment.
 * @private
 */
function _validateBareName(segment) {
  if (segment !== segment.toLowerCase()) {
    return { valid: false, reason: 'Name must be lowercase' };
  }

  if (/^\.|^_/.test(segment)) {
    return { valid: false, reason: 'Name must not start with a dot or underscore' };
  }

  if (/\.$|-$/.test(segment)) {
    return { valid: false, reason: 'Name must not end with a dot or hyphen' };
  }

  if (/[~'!()*]/.test(segment)) {
    return { valid: false, reason: 'Name contains invalid characters' };
  }

  if (/\s/.test(segment)) {
    return { valid: false, reason: 'Name must not contain spaces' };
  }

  // Only lowercase letters, digits, hyphens, dots are allowed
  if (!/^[a-z0-9][a-z0-9.\-]*$/.test(segment)) {
    return { valid: false, reason: 'Name contains invalid characters' };
  }

  return { valid: true };
}

/**
 * Sanitize arbitrary input into a valid npm package name.
 *
 * - Lowercases everything
 * - Replaces spaces and underscores with hyphens
 * - Strips characters that are not lowercase alpha, digit, hyphen, or dot
 * - Trims leading/trailing hyphens and dots
 *
 * @param {string} input
 * @returns {string}
 */
function sanitizeName(input) {
  if (typeof input !== 'string') return '';

  let result = input
    .toLowerCase()
    .replace(/[\s_]+/g, '-')       // spaces & underscores → hyphens
    .replace(/[^a-z0-9.\-]/g, '')  // strip invalid chars
    .replace(/^[.\-]+/, '')        // trim leading dots/hyphens
    .replace(/[.\-]+$/, '');       // trim trailing dots/hyphens

  return result;
}

/**
 * Convert a string to kebab-case.
 *
 * Handles camelCase, PascalCase, spaces, underscores, existing hyphens.
 * Examples:
 *   'myMcpServer'  → 'my-mcp-server'
 *   'My MCP Server' → 'my-mcp-server'
 *   'already-kebab' → 'already-kebab'
 *
 * @param {string} str
 * @returns {string}
 */
function toKebabCase(str) {
  if (typeof str !== 'string') return '';

  return str
    // Insert hyphen before uppercase letters that follow lowercase letters or digits
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    // Insert hyphen between consecutive uppercase letters followed by lowercase
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1-$2')
    .toLowerCase()
    .replace(/[\s_]+/g, '-')       // spaces & underscores → hyphens
    .replace(/[^a-z0-9\-]/g, '')   // strip anything else
    .replace(/-+/g, '-')           // collapse consecutive hyphens
    .replace(/^-+|-+$/g, '');      // trim leading/trailing hyphens
}

/**
 * Convert a string to PascalCase.
 *
 * Handles kebab-case, snake_case, spaces, camelCase.
 * Examples:
 *   'my-mcp-server' → 'MyMcpServer'
 *   'my_server'     → 'MyServer'
 *   'hello world'   → 'HelloWorld'
 *
 * @param {string} str
 * @returns {string}
 */
function toPascalCase(str) {
  if (typeof str !== 'string') return '';

  return str
    // Split on hyphens, underscores, spaces, or camelCase boundaries
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .split(/[\s\-_]+/)
    .filter(Boolean)
    .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join('');
}

module.exports = {
  isValidPackageName,
  sanitizeName,
  toKebabCase,
  toPascalCase,
};
