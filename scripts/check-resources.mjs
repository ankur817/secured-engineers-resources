import assert from 'node:assert/strict';
import { readdir, readFile, lstat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const root = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
const allowedExtensions = new Set(['.html', '.css', '.js', '.mjs', '.json', '.txt', '.xml', '.md', '.svg', '.png', '.jpg', '.jpeg', '.webp', '.ico']);

async function collect(directory, outputPrefix = '') {
  const found = [];
  for (const item of await readdir(path.join(root, directory), { withFileTypes: true })) {
    assert(!item.name.startsWith('.'), `Hidden path cannot be published: ${directory}/${item.name}`);
    assert(!['node_modules', 'private', 'campaign', 'output', 'outputs'].includes(item.name.toLowerCase()), `Non-public directory: ${directory}/${item.name}`);
    const sourcePath = path.posix.join(directory, item.name);
    const outputPath = path.posix.join(outputPrefix, item.name);
    assert(!item.isSymbolicLink(), `Symlinks cannot be published: ${sourcePath}`);
    if (item.isDirectory()) {
      found.push(...await collect(sourcePath, outputPath));
    } else {
      assert(item.isFile() && allowedExtensions.has(path.extname(item.name).toLowerCase()), `Unsupported public file: ${sourcePath}`);
      found.push({ sourcePath, outputPath });
    }
  }
  return found;
}

/** Explicit publication roots; repository metadata and working files never enter the build. */
export async function collectPublicFiles() {
  const engine = 'src/quote-comparison.mjs';
  const stat = await lstat(path.join(root, engine));
  assert(stat.isFile() && !stat.isSymbolicLink(), 'Comparison engine must be a regular file');
  return [
    ...await collect('site'),
    ...await collect('docs', 'docs'),
    ...await collect('templates', 'templates'),
    { sourcePath: engine, outputPath: engine },
  ];
}

function decodeAttribute(value) {
  return value.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
}

function localTarget(value, currentOutput, basePath) {
  const raw = decodeAttribute(value.trim());
  if (!raw || raw.startsWith('#') || /^(?:[a-z][a-z\d+.-]*:|\/\/)/i.test(raw)) return null;
  const url = new URL(raw, `https://resource-check.invalid${basePath}${currentOutput}`);
  let pathname = decodeURIComponent(url.pathname);
  if (pathname.startsWith(basePath)) pathname = pathname.slice(basePath.length);
  else if (pathname.startsWith('/')) pathname = pathname.slice(1);
  if (!pathname || pathname.endsWith('/')) pathname += 'index.html';
  return pathname;
}

export async function checkResources() {
  const files = await collectPublicFiles();
  const outputs = new Set(files.map(file => file.outputPath));
  assert.equal(outputs.size, files.length, 'Duplicate output paths');
  const pkg = JSON.parse(await readFile(path.join(root, 'package.json'), 'utf8'));
  const basePath = new URL(pkg.homepage).pathname.replace(/\/?$/, '/');
  let localLinkCount = 0;
  let jsonCount = 0;
  for (const file of files) {
    if (file.sourcePath.endsWith('.json')) {
      JSON.parse(await readFile(path.join(root, file.sourcePath), 'utf8'));
      jsonCount += 1;
    }
    if (!file.sourcePath.endsWith('.html')) continue;
    const html = await readFile(path.join(root, file.sourcePath), 'utf8');
    for (const match of html.matchAll(/\b(?:href|src)\s*=\s*(?:"([^"]*)"|'([^']*)')/gi)) {
      const target = localTarget(match[1] ?? match[2], file.outputPath, basePath);
      if (target === null) continue;
      assert(outputs.has(target), `Broken local link in ${file.sourcePath}: ${match[1] ?? match[2]} -> ${target}`);
      localLinkCount += 1;
    }
    for (const match of html.matchAll(/<script\b[^>]*\btype\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
      JSON.parse(match[1]);
      jsonCount += 1;
    }
  }
  const manifest = JSON.parse(await readFile(path.join(root, 'site/resources.json'), 'utf8'));
  assert(Array.isArray(manifest.resources), 'Resource manifest must contain a resources array');
  const ids = new Set();
  for (const resource of manifest.resources) {
    for (const key of ['id', 'title', 'url', 'format']) {
      assert(typeof resource[key] === 'string' && resource[key].trim(), `Resource is missing ${key}`);
    }
    assert(!ids.has(resource.id), `Duplicate resource id: ${resource.id}`);
    ids.add(resource.id);
    if (resource.sourcePath !== undefined) {
      assert(typeof resource.sourcePath === 'string' && !path.isAbsolute(resource.sourcePath), `Resource sourcePath must be relative: ${resource.id}`);
      assert(!resource.sourcePath.split(/[\\/]/).includes('..'), `Resource sourcePath cannot escape repository: ${resource.id}`);
      assert(files.some(file => file.sourcePath === resource.sourcePath), `Resource source is not a published file: ${resource.sourcePath}`);
    }
    const target = localTarget(resource.url, 'resources.json', basePath);
    if (target !== null) assert(outputs.has(target), `Broken resource URL: ${resource.url}`);
  }
  return { files, localLinkCount, jsonCount, resourceCount: manifest.resources.length };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const result = await checkResources();
    console.log(`Checked ${result.files.length} public files, ${result.localLinkCount} local links, ${result.jsonCount} JSON documents and ${result.resourceCount} resources.`);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
