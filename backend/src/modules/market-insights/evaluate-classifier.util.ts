import { classifyIndustryTfIdf, INDUSTRY_TAXONOMY } from './market-taxonomy.util';

export interface LabeledJobSample {
  title: string;
  rawCategory?: string;
  skills?: string[];
  expectedCategory: string;
  language?: 'vi' | 'en' | 'de' | 'ko';
}

export interface ClassMetrics {
  category: string;
  support: number;
  tp: number;
  fp: number;
  fn: number;
  precision: number;
  recall: number;
  f1: number;
}

export interface MisclassifiedSample {
  sample: LabeledJobSample;
  predictedCategory: string;
  confidence: number;
}

export interface ClassificationReport {
  totalSamples: number;
  correct: number;
  accuracy: number;
  coverage: number;
  macroPrecision: number;
  macroRecall: number;
  macroF1: number;
  weightedF1: number;
  perClass: ClassMetrics[];
  misclassified: MisclassifiedSample[];
}

const FALLBACK_CATEGORY = 'Ngành nghề khác';

function round4(n: number): number {
  return Math.round(n * 10000) / 10000;
}

export function evaluateClassifier(samples: LabeledJobSample[]): ClassificationReport {
  const totalSamples = samples.length;
  const labels = [...INDUSTRY_TAXONOMY.map((e) => e.label), FALLBACK_CATEGORY];
  const counts = new Map<string, { tp: number; fp: number; fn: number; support: number }>();
  for (const label of labels) {
    counts.set(label, { tp: 0, fp: 0, fn: 0, support: 0 });
  }

  const ensureLabel = (label: string) => {
    if (!counts.has(label)) {
      counts.set(label, { tp: 0, fp: 0, fn: 0, support: 0 });
    }
    return counts.get(label)!;
  };

  let correct = 0;
  let covered = 0;
  const misclassified: MisclassifiedSample[] = [];

  for (const sample of samples) {
    const { category: predicted, confidence } = classifyIndustryTfIdf(
      sample.title,
      sample.rawCategory || '',
      sample.skills || [],
    );

    const expBucket = ensureLabel(sample.expectedCategory);
    const predBucket = ensureLabel(predicted);
    expBucket.support += 1;

    if (predicted !== FALLBACK_CATEGORY) {
      covered += 1;
    }

    if (predicted === sample.expectedCategory) {
      correct += 1;
      expBucket.tp += 1;
    } else {
      expBucket.fn += 1;
      predBucket.fp += 1;
      misclassified.push({ sample, predictedCategory: predicted, confidence });
    }
  }

  const perClass: ClassMetrics[] = [];
  for (const [category, c] of counts.entries()) {
    if (c.support === 0 && c.fp === 0) continue;
    const precision = c.tp + c.fp > 0 ? c.tp / (c.tp + c.fp) : 0;
    const recall = c.tp + c.fn > 0 ? c.tp / (c.tp + c.fn) : 0;
    const f1 = precision + recall > 0 ? (2 * precision * recall) / (precision + recall) : 0;
    perClass.push({
      category,
      support: c.support,
      tp: c.tp,
      fp: c.fp,
      fn: c.fn,
      precision: round4(precision),
      recall: round4(recall),
      f1: round4(f1),
    });
  }

  const activeClasses = perClass.filter((m) => m.support > 0);
  const numClasses = activeClasses.length || 1;
  const macroPrecision = round4(
    activeClasses.reduce((s, m) => s + m.precision, 0) / numClasses,
  );
  const macroRecall = round4(
    activeClasses.reduce((s, m) => s + m.recall, 0) / numClasses,
  );
  const macroF1 = round4(activeClasses.reduce((s, m) => s + m.f1, 0) / numClasses);
  const weightedF1 =
    totalSamples > 0
      ? round4(activeClasses.reduce((s, m) => s + m.f1 * m.support, 0) / totalSamples)
      : 0;

  return {
    totalSamples,
    correct,
    accuracy: totalSamples > 0 ? round4(correct / totalSamples) : 0,
    coverage: totalSamples > 0 ? round4(covered / totalSamples) : 0,
    macroPrecision,
    macroRecall,
    macroF1,
    weightedF1,
    perClass,
    misclassified,
  };
}
