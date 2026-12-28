// 构建脚本：把 src/ 里的模板、样式、脚本拼成单文件 index.html
// 用法：node build.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const src = path.join(__dirname, 'src');
const template = fs.readFileSync(path.join(src, 'index.template.html'), 'utf8');
const css = fs.readFileSync(path.join(src, 'style.css'), 'utf8');
const jsFiles = ['data.js', 'game1.js', 'game2.js', 'game3.js'];
let js = '';
for (const f of jsFiles) js += '\n/* ===== ' + f + ' ===== */\n' + fs.readFileSync(path.join(src, f), 'utf8') + '\n';

fs.mkdirSync(path.join(__dirname, 'build'), { recursive: true });
fs.writeFileSync(path.join(__dirname, 'build', 'bundle.js'), js);
const html = template.replace('/*__STYLE__*/', () => css).replace('/*__SCRIPT__*/', () => js);
const out = path.join(__dirname, 'index.html');
fs.writeFileSync(out, html);
console.log('built', out, html.length, 'chars');
