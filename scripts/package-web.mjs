import { readdir, readFile, mkdir, writeFile } from 'node:fs/promises';
import JSZip from 'jszip';

const zip = new JSZip();
async function addDirectory(directory, prefix = '') {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const relative = `${prefix}${entry.name}`;
    if (entry.isDirectory()) await addDirectory(`${directory}/${entry.name}`, `${relative}/`);
    else if (entry.isFile()) zip.file(relative, await readFile(`${directory}/${entry.name}`));
  }
}
await addDirectory('dist');
zip.file('README.txt', `CharaScene Studio

展開先で python3 -m http.server 8000 --bind 127.0.0.1 を実行し、
http://127.0.0.1:8000/ を開いて自分のGemini APIキーを入力してください。
HTTPS対応の静的ホストへの配置も可能です。HTMLの直接ダブルクリックには非対応です。

Serve this folder with python3 -m http.server 8000 --bind 127.0.0.1
and open http://127.0.0.1:8000/ or upload these files to a static HTTPS host.
Enter your own Gemini API key. API usage may incur charges to its owner.
Keys stay in page memory only. Images and prompts go directly to Google.
History stays in this browser; download important images before clearing browser data.
`);
await mkdir('downloads', { recursive: true });
await writeFile('downloads/charascene-studio-web.zip', await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' }));
console.log('Created downloads/charascene-studio-web.zip');
