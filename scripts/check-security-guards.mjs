import { readFile, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const failures = [];

async function listFiles(directory, extensions) {
  const absoluteDirectory = join(root, directory);
  const entries = await readdir(absoluteDirectory, { withFileTypes: true });
  const files = [];

  for (const entry of entries) {
    const absolutePath = join(absoluteDirectory, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await listFiles(`${directory}${entry.name}/`, extensions)));
    } else if (extensions.some((ext) => entry.name.endsWith(ext))) {
      files.push(absolutePath);
    }
  }

  return files;
}

// 1. Nenhuma ocorrência de v-html ou html: true em src/
const sourceFiles = await listFiles('src/', ['.vue', '.ts', '.js', '.mjs', '.cjs']);
const vHtmlPattern = /\bv-html\b/;
const htmlTruePattern = /\bhtml\s*:\s*true\b/;

for (const file of sourceFiles) {
  const content = await readFile(file, 'utf8');
  const relPath = relative(root, file);

  if (vHtmlPattern.test(content)) {
    failures.push(`${relPath} contém diretiva insegura v-html.`);
  }

  if (htmlTruePattern.test(content)) {
    failures.push(`${relPath} contém opção insegura html: true.`);
  }
}

// 2. Todos os componentes .vue em src/ com <apexchart devem importar SanitizeUtils
const vueFiles = sourceFiles.filter((file) => file.endsWith('.vue'));
const apexChartPattern = /<apexchart\b/i;
const sanitizeImportPattern = /import\s+[\s\S]*?\s+from\s+['"][^'"]*SanitizeUtils['"]/;

for (const file of vueFiles) {
  const content = await readFile(file, 'utf8');
  if (apexChartPattern.test(content) && !sanitizeImportPattern.test(content)) {
    failures.push(
      `${relative(root, file)} utiliza <apexchart> sem importar SanitizeUtils.`,
    );
  }
}

// 3. index.html não deve conter <script> inline (apenas scripts externos com src=)
const indexHtml = await readFile(join(root, 'index.html'), 'utf8');
const scriptTagPattern = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;
let scriptMatch;

while ((scriptMatch = scriptTagPattern.exec(indexHtml)) !== null) {
  const attrs = scriptMatch[1] ?? '';
  const body = (scriptMatch[2] ?? '').trim();
  const hasSrc = /\bsrc\s*=\s*['"][^'"]+['"]/i.test(attrs);

  if (!hasSrc || body.length > 0) {
    failures.push('index.html contém <script> inline; extraia-o para um arquivo externo em public/.');
  }
}

// 4. nginx.conf deve existir e declarar Content-Security-Policy e X-Frame-Options
const nginxConfPath = join(root, 'nginx.conf');
if (!existsSync(nginxConfPath)) {
  failures.push('nginx.conf não encontrado na raiz do projeto.');
} else {
  const nginxConf = await readFile(nginxConfPath, 'utf8');

  if (!/add_header\s+Content-Security-Policy\b/i.test(nginxConf)) {
    failures.push('nginx.conf deve declarar o header Content-Security-Policy.');
  }

  if (!/add_header\s+X-Frame-Options\b/i.test(nginxConf)) {
    failures.push('nginx.conf deve declarar o header X-Frame-Options.');
  }
}

if (failures.length > 0) {
  console.error('Falha nas guardas de segurança do Front-End:\n');
  failures.forEach((failure) => console.error(`- ${failure}`));
  process.exitCode = 1;
} else {
  console.log('Guardas de segurança validadas com sucesso.');
}
