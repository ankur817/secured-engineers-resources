import { copyFile, mkdir, rm } from 'node:fs/promises';
import path from 'node:path';
import { checkResources, root } from './check-resources.mjs';

const { files } = await checkResources();
const output = path.join(root, '_site');
await rm(output, { recursive: true, force: true });
for (const file of files) {
  const destination = path.join(output, file.outputPath);
  await mkdir(path.dirname(destination), { recursive: true });
  await copyFile(path.join(root, file.sourcePath), destination);
}
console.log(`Built ${files.length} public files in _site/.`);
