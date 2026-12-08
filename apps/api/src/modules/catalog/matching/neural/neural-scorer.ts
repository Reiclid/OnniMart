import { Logger } from '@nestjs/common';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { NeuralLexicon, SlotRole } from '@repo/matching';
import { NEURAL_ACCEPT, pairInputIds } from '@repo/matching';

/** Токенізатор: текст → токени без службових */
export type Tokenize = (text: string) => number[];
/** Один прохід моделі: input_ids і attention_mask [batch, len] → логіт на рядок */
export type RunModel = (
  ids: BigInt64Array,
  mask: BigInt64Array,
  dims: [number, number],
) => Promise<Float32Array>;

/** Середовище виконання моделі; у тестах — заглушка без ONNX */
export interface NeuralRuntime {
  tokenizer(dir: string): Promise<Tokenize>;
  model(path: string, threads?: number): Promise<RunModel>;
}

/**
 * Справжнє середовище: @huggingface/transformers (лише токенізатор) і onnxruntime-node (CPU).
 * Обидва — необовʼязкові залежності й завантажуються лише тут, тож API, тести й CI їх не чіпають.
 */
export const onnxRuntime: NeuralRuntime = {
  async tokenizer(dir) {
    const { AutoTokenizer, env } = await import('@huggingface/transformers');
    env.allowRemoteModels = false;
    env.localModelPath = '';
    const tokenizer = await AutoTokenizer.from_pretrained(
      dir.replace(/\\/g, '/'),
      { local_files_only: true },
    );
    return (text) => tokenizer.encode(text, { add_special_tokens: false });
  },
  async model(path, threads) {
    const ort = await import('onnxruntime-node');
    const session = await ort.InferenceSession.create(
      path,
      threads ? { intraOpNumThreads: threads } : {},
    );
    return async (ids, mask, dims) => {
      const out = await session.run({
        input_ids: new ort.Tensor('int64', ids, dims),
        attention_mask: new ort.Tensor('int64', mask, dims),
      });
      return out.logits.data as Float32Array;
    };
  },
};

export interface NeuralBundle {
  maxLen: number;
  /** Поріг автоприйняття з manifest.json */
  accept: number;
  lexicon: NeuralLexicon;
}

interface Loaded extends NeuralBundle {
  tokenize: Tokenize;
  run: RunModel;
}

/** Послідовностей в одному проході моделі */
const BATCH = 16;
const PAD = 1n; // <pad> у XLM-R
const ROLES = new Set<SlotRole>([
  'type',
  'variation',
  'process',
  'other',
  'noise',
  'unit',
]);
const sigmoid = (x: number) => 1 / (1 + Math.exp(-x));

/**
 * Нейромережа зіставлення both_vary2 (MATCH-03): P «той самий товар» для пар текстів
 * `modelText`. Набір (manifest.json, tokenizer.json, lexicon.json, model.onnx) читається
 * з каталогу при першому використанні; будь-яка помилка — мережа недоступна (null),
 * а пари лишаються модератору, як без неї.
 */
export class NeuralScorer {
  private readonly logger = new Logger(NeuralScorer.name);
  private loading?: Promise<Loaded | null>;

  constructor(
    private readonly dir: string,
    private readonly threads?: number,
    private readonly runtime: NeuralRuntime = onnxRuntime,
  ) {}

  /** Словник і пороги набору або null — мережа недоступна */
  bundle(): Promise<NeuralBundle | null> {
    return (this.loading ??= this.load());
  }

  /**
   * P для кожної пари: сигмоїда середнього логіта (a, b) і (b, a), як у лабораторії.
   * null — мережа недоступна.
   */
  async score(pairs: { a: string; b: string }[]): Promise<number[] | null> {
    const m = await (this.loading ??= this.load());
    if (!m) return null;
    const p: number[] = [];
    const cached = new Map<string, number[]>();
    const tokens = (text: string) => {
      let ids = cached.get(text);
      if (!ids) {
        ids = m.tokenize(text);
        cached.set(text, ids);
      }
      return ids;
    };
    const half = BATCH / 2;
    for (let i = 0; i < pairs.length; i += half) {
      const part = pairs.slice(i, i + half);
      const seqs = [
        ...part.map(({ a, b }) => pairInputIds(tokens(a), tokens(b), m.maxLen)),
        ...part.map(({ a, b }) => pairInputIds(tokens(b), tokens(a), m.maxLen)),
      ];
      const logits = await this.forward(m, seqs);
      part.forEach((_, j) =>
        p.push(sigmoid((logits[j] + logits[part.length + j]) / 2)),
      );
    }
    return p;
  }

  private async forward(m: Loaded, seqs: number[][]): Promise<Float32Array> {
    const len = Math.max(...seqs.map((s) => s.length));
    const ids = new BigInt64Array(seqs.length * len).fill(PAD);
    const mask = new BigInt64Array(seqs.length * len);
    seqs.forEach((s, i) =>
      s.forEach((v, j) => {
        ids[i * len + j] = BigInt(v);
        mask[i * len + j] = 1n;
      }),
    );
    return m.run(ids, mask, [seqs.length, len]);
  }

  private async load(): Promise<Loaded | null> {
    try {
      const started = Date.now();
      const manifest: unknown = JSON.parse(
        await readFile(join(this.dir, 'manifest.json'), 'utf8'),
      );
      const bundle: NeuralBundle = {
        ...parseManifest(manifest),
        lexicon: parseLexicon(
          JSON.parse(await readFile(join(this.dir, 'lexicon.json'), 'utf8')),
        ),
      };
      const tokenize = await this.runtime.tokenizer(this.dir);
      const run = await this.runtime.model(
        join(this.dir, 'model.onnx'),
        this.threads,
      );
      this.logger.log(
        `Нейромережу завантажено з ${this.dir} за ${Date.now() - started} мс`,
      );
      return { ...bundle, tokenize, run };
    } catch (error) {
      this.logger.error(
        `Нейромережа недоступна (${this.dir}): ${error instanceof Error ? error.message : String(error)}`,
      );
      return null;
    }
  }
}

function parseManifest(json: unknown): Omit<NeuralBundle, 'lexicon'> {
  const m = (json ?? {}) as { max_len?: unknown; accept?: unknown };
  if (!Number.isInteger(m.max_len) || (m.max_len as number) < 8) {
    throw new Error('manifest.json: max_len має бути цілим ≥ 8');
  }
  const accept = m.accept ?? NEURAL_ACCEPT;
  if (typeof accept !== 'number' || accept <= 0 || accept >= 1) {
    throw new Error('manifest.json: accept має бути числом між 0 і 1');
  }
  return { maxLen: m.max_len as number, accept };
}

function parseLexicon(json: unknown): NeuralLexicon {
  if (!json || typeof json !== 'object' || Array.isArray(json)) {
    throw new Error('lexicon.json: очікується обʼєкт');
  }
  for (const [key, value] of Object.entries(json)) {
    if (
      !Array.isArray(value) ||
      !ROLES.has(value[0] as SlotRole) ||
      typeof value[1] !== 'string'
    ) {
      throw new Error(`lexicon.json: неправильний запис «${key}»`);
    }
  }
  return json as NeuralLexicon;
}
