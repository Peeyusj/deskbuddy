// Puts the on-device AI model into public/ so it ships inside the extension:
// all-MiniLM-L6-v2 sentence embeddings, downloaded once from Hugging Face.
// (The ONNX Runtime .wasm is bundled by Vite from node_modules.)
// Chrome Web Store rules forbid loading code from a CDN at runtime, and bundling
// also means the model works offline and nothing is fetched while you use it.
import { existsSync, mkdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

const MODEL = 'Xenova/all-MiniLM-L6-v2';
const FILES = ['config.json', 'tokenizer.json', 'tokenizer_config.json', 'special_tokens_map.json', 'onnx/model_quantized.onnx'];
const base = `https://huggingface.co/${MODEL}/resolve/main/`;

for (const f of FILES) {
  const out = join('public/models', MODEL, f);
  if (existsSync(out) && statSync(out).size > 0) continue;
  mkdirSync(dirname(out), { recursive: true });
  process.stdout.write(`Downloading ${f}… `);
  const res = await fetch(base + f);
  if (!res.ok) throw new Error(`Failed to download ${f}: HTTP ${res.status}`);
  writeFileSync(out, Buffer.from(await res.arrayBuffer()));
  console.log('ok');
}
console.log('AI assets ready.');
