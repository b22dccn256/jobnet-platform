import { evaluateClassifier } from '../evaluate-classifier.util';
import { LABELED_JOBS_BENCHMARK } from './labeled-jobs.dataset';

const report = evaluateClassifier(LABELED_JOBS_BENCHMARK);

console.log('=== TF-IDF Industry Classifier Benchmark ===');
console.log(`Samples  : ${report.totalSamples}`);
console.log(`Correct  : ${report.correct}/${report.totalSamples}`);
console.log(`Accuracy : ${(report.accuracy * 100).toFixed(2)}%`);
console.log(`Coverage : ${(report.coverage * 100).toFixed(2)}%`);
console.log(`Macro-P  : ${(report.macroPrecision * 100).toFixed(2)}%`);
console.log(`Macro-R  : ${(report.macroRecall * 100).toFixed(2)}%`);
console.log(`Macro-F1 : ${(report.macroF1 * 100).toFixed(2)}%`);
console.log(`WeightF1 : ${(report.weightedF1 * 100).toFixed(2)}%`);
console.log('\nPer-class metrics:');
for (const row of report.perClass) {
  console.log(
    `- ${row.category.padEnd(42)} n=${String(row.support).padStart(2)}  ` +
      `P=${(row.precision * 100).toFixed(1).padStart(5)}%  ` +
      `R=${(row.recall * 100).toFixed(1).padStart(5)}%  ` +
      `F1=${(row.f1 * 100).toFixed(1).padStart(5)}%`,
  );
}

if (report.misclassified.length > 0) {
  console.log(`\nMisclassified (${report.misclassified.length}):`);
  for (const m of report.misclassified) {
    console.log(
      `  * "${m.sample.title}" | expected="${m.sample.expectedCategory}" | predicted="${m.predictedCategory}" (${m.confidence})`,
    );
  }
}
