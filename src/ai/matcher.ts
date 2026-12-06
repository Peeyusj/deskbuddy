/**
 * On-device semantic matcher: free text ("my neck is stiff") → closest exercises
 * from the curated library. Runs a ~23 MB sentence-embedding model (MiniLM-L6)
 * on the CPU via WebAssembly. Model and runtime are bundled with the extension,
 * so nothing is downloaded and nothing leaves the machine.
 *
 * The model only *chooses* from our exercises. It never writes advice.
 */
import { browser } from 'wxt/browser';
// The CPU (WASM) build of ONNX Runtime, emitted by Vite as a local asset.
import ortWasmUrl from 'onnxruntime-web/ort-wasm-simd-threaded.wasm?url';
import { EXERCISES, exerciseText } from '../content/exercises';
import type { Exercise, ReminderType } from '../core/types';

export const MODEL_ID = 'Xenova/all-MiniLM-L6-v2';

type Extractor = (texts: string[], opts: { pooling: 'mean'; normalize: boolean }) => Promise<{ tolist(): number[][] }>;

let extractorPromise: Promise<Extractor> | null = null;
let exerciseVectors: Promise<number[][]> | null = null;

async function getExtractor(): Promise<Extractor> {
  if (!extractorPromise) {
    extractorPromise = (async () => {
      const { env, pipeline } = await import('@huggingface/transformers');
      env.allowRemoteModels = false;
      env.allowLocalModels = true;
      env.localModelPath = (browser.runtime.getURL as (path: string) => string)('/models/');
      env.useBrowserCache = false;
      env.useWasmCache = false;
      const onnx = env.backends.onnx;
      if (onnx.wasm) {
        // Point ONNX Runtime at the bundled .wasm (never a CDN). The JS glue is
        // already inside the bundle, so only the binary path is needed.
        onnx.wasm.wasmPaths = { wasm: ortWasmUrl };
        onnx.wasm.numThreads = 1;
        onnx.wasm.proxy = false;
      }
      const pipe = await pipeline('feature-extraction', MODEL_ID, { dtype: 'q8', device: 'wasm' });
      return pipe as unknown as Extractor;
    })();
    extractorPromise.catch(() => {
      extractorPromise = null;
    });
  }
  return extractorPromise;
}

export async function embed(texts: string[]): Promise<number[][]> {
  const extractor = await getExtractor();
  const out = await extractor(texts, { pooling: 'mean', normalize: true });
  return out.tolist();
}

function getExerciseVectors(): Promise<number[][]> {
  if (!exerciseVectors) {
    exerciseVectors = embed(EXERCISES.map(exerciseText));
    exerciseVectors.catch(() => {
      exerciseVectors = null;
    });
  }
  return exerciseVectors;
}

export function dot(a: number[], b: number[]): number {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i] * b[i];
  return s;
}

/**
 * Small lexical boost when the person names a body area that an exercise is
 * tagged with ("lower back", "wrists"). Embeddings alone sometimes rank a
 * related-but-wrong area first (upper back for "lower back").
 */
function keywordBoost(lowerQuery: string, e: Exercise): number {
  let boost = 0;
  for (const tag of e.tags) {
    if (lowerQuery.includes(` ${tag} `) || lowerQuery.includes(` ${tag}s `) || lowerQuery.includes(` ${tag},`)) {
      boost += tag.includes(' ') ? 0.12 : 0.06;
    }
  }
  return Math.min(boost, 0.2);
}

export interface Match {
  exercise: Exercise;
  score: number;
}

/** Warm up the model in the background (e.g. when the break window opens). */
export function preloadMatcher(): void {
  void getExerciseVectors().catch(() => undefined);
}

/**
 * Top matches for what the person typed. Vectors are normalised, so the dot
 * product is cosine similarity.
 */
export async function matchExercises(text: string, opts: { types?: ReminderType[]; k?: number } = {}): Promise<Match[]> {
  const query = text.trim().slice(0, 300);
  if (!query) return [];
  const [vectors, [q]] = await Promise.all([getExerciseVectors(), embed([query])]);
  const types = opts.types ?? ['move', 'eyes'];
  const lower = ` ${query.toLowerCase()} `;
  return EXERCISES.map((exercise, i) => ({ exercise, score: dot(q, vectors[i]) + keywordBoost(lower, exercise) }))
    .filter((m) => types.includes(m.exercise.type))
    .sort((a, b) => b.score - a.score)
    .slice(0, opts.k ?? 2);
}
