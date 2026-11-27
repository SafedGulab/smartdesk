import { describe, it, expect } from 'vitest';
import { classify } from '../src/classify/classifier.js';

interface Labeled {
  text: string;
  expected: string;
}

const FIXTURES: Labeled[] = [
  { text: 'Cannot log in to the portal, password reset link is broken', expected: 'Account' },
  { text: 'I forgot my 2FA OTP code', expected: 'Account' },
  { text: 'VPN keeps disconnecting on wifi', expected: 'Network' },
  { text: 'Internet is extremely slow today', expected: 'Network' },
  { text: 'Printer in lab 4 is jammed again', expected: 'Hardware' },
  { text: 'My laptop battery no longer charges', expected: 'Hardware' },
  { text: 'App crashes when I click Save', expected: 'Software' },
  { text: 'Please install the latest driver', expected: 'Software' },
  { text: 'Need more storage quota on the shared drive', expected: 'Storage' },
  { text: 'Disk full on the project folder', expected: 'Storage' },
  { text: 'Cannot send email, attachment is too large', expected: 'Email' },
  { text: 'My outlook inbox is not syncing', expected: 'Email' },
  { text: 'Access denied when opening the finance folder', expected: 'Access' },
  { text: 'Need permission granted to the analytics role', expected: 'Access' },
  { text: 'Last month invoice has wrong charge', expected: 'Billing' },
  { text: 'Payment for subscription failed again', expected: 'Billing' },
];

describe('classifier metrics', () => {
  it('reports per-class precision, recall, F1 against labeled fixtures', () => {
    const labels = Array.from(new Set(FIXTURES.map((f) => f.expected)));

    const confusion: Record<string, Record<string, number>> = {};
    for (const a of labels) {
      confusion[a] = {};
      for (const b of labels) confusion[a][b] = 0;
    }

    let correct = 0;
    for (const { text, expected } of FIXTURES) {
      const predicted = classify(text).category ?? '(none)';
      if (!confusion[predicted]) confusion[predicted] = {};
      confusion[predicted][expected] = (confusion[predicted][expected] ?? 0) + 1;
      if (predicted === expected) correct += 1;
    }

    const report = labels.map((label) => {
      const tp = confusion[label]?.[label] ?? 0;
      let fp = 0;
      for (const actual of labels) if (actual !== label) fp += confusion[label]?.[actual] ?? 0;
      let fn = 0;
      for (const predicted of Object.keys(confusion))
        if (predicted !== label) fn += confusion[predicted]?.[label] ?? 0;
      const precision = tp + fp === 0 ? 0 : tp / (tp + fp);
      const recall = tp + fn === 0 ? 0 : tp / (tp + fn);
      const f1 = precision + recall === 0 ? 0 : (2 * precision * recall) / (precision + recall);
      return { label, precision, recall, f1 };
    });

    const macroF1 = report.reduce((s, r) => s + r.f1, 0) / report.length;
    const accuracy = correct / FIXTURES.length;

    console.log(
      '\nClassifier evaluation on ' + FIXTURES.length + ' labeled examples:',
    );
    console.log('Accuracy: ' + (accuracy * 100).toFixed(1) + '%');
    console.log('Macro F1: ' + macroF1.toFixed(3));
    for (const r of report) {
      console.log(
        `  ${r.label.padEnd(10)} P=${r.precision.toFixed(2)} R=${r.recall.toFixed(2)} F1=${r.f1.toFixed(2)}`,
      );
    }

    expect(accuracy).toBeGreaterThanOrEqual(0.6);
    expect(macroF1).toBeGreaterThan(0.5);
  });
});
