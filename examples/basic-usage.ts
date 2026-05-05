/**
 * Somagraph SDK — Basic Usage Example
 *
 * Demonstrates how to:
 * 1. Initialize the client with a JWT token
 * 2. Submit a biomarker panel for analysis
 * 3. Retrieve the biological age result
 * 4. Check protocol burn statistics
 */

import { SomagraphClient } from '@somagraph/sdk';

async function main() {
  // ─── INITIALIZE ─────────────────────────────────────────────────
  const client = new SomagraphClient({
    apiKey: process.env.SOMAGRAPH_API_KEY!,
    network: 'mainnet',
  });

  // ─── SUBMIT ANALYSIS ───────────────────────────────────────────
  // Example: 35-year-old male with a standard blood panel
  const result = await client.analyze({
    markers: [
      // PhenoAge markers (all 9 required)
      { name: 'Albumin', value: 4.3, unit: 'g/dL' },
      { name: 'Creatinine', value: 1.0, unit: 'mg/dL' },
      { name: 'Glucose, fasting', value: 94, unit: 'mg/dL' },
      { name: 'hs-CRP', value: 1.2, unit: 'mg/L' },
      { name: 'Lymphocyte %', value: 28.5, unit: '%' },
      { name: 'MCV', value: 89.0, unit: 'fL' },
      { name: 'RDW', value: 13.2, unit: '%' },
      { name: 'Alkaline Phosphatase', value: 65, unit: 'U/L' },
      { name: 'WBC', value: 6.1, unit: 'K/uL' },
      // KDM supplementary markers (optional, improves accuracy)
      { name: 'LDL Cholesterol', value: 110, unit: 'mg/dL' },
      { name: 'HDL Cholesterol', value: 58, unit: 'mg/dL' },
      { name: 'ApoB', value: 85, unit: 'mg/dL' },
      { name: 'Testosterone, total', value: 620, unit: 'ng/dL' },
      { name: 'TSH', value: 2.1, unit: 'uIU/mL' },
      { name: 'Vitamin D', value: 45, unit: 'ng/mL' },
      { name: 'Homocysteine', value: 9.8, unit: 'umol/L' },
    ],
    chronologicalAge: 35,
    sex: 'male',
    paymentMethod: 'free', // first analysis is free
  });

  // ─── DISPLAY RESULTS ───────────────────────────────────────────
  console.log('═══════════════════════════════════════════');
  console.log('  SOMAGRAPH ANALYSIS RESULT');
  console.log('═══════════════════════════════════════════');
  console.log(`  Chronological Age:  35`);
  console.log(`  Biological Age:     ${result.phenoAge}`);
  console.log(`  Age Acceleration:   ${result.ageAcceleration > 0 ? '+' : ''}${result.ageAcceleration} years`);
  console.log(`  Longevity Score:    ${result.longevityScore} / 100`);
  console.log(`  Composite Bio Age:  ${result.compositeBioAge}`);
  console.log('');
  console.log('  TOP PRIORITIES:');
  for (const p of result.priorities) {
    console.log(`    ${p.marker}: ${p.current} → ${p.target}`);
    console.log(`      Action: ${p.action}`);
    console.log(`      Impact: ${p.estimatedImpact} years`);
  }
  console.log('');
  console.log(`  On-chain attestation: ${result.attestation.txSignature}`);
  console.log('═══════════════════════════════════════════');

  // ─── BURN STATS ─────────────────────────────────────────────────
  const burns = await client.getBurnStats();
  console.log(`\n  Total $SOMAGRAPH burned: ${burns.totalBurned.toLocaleString()}`);
  console.log(`  Total analyses: ${burns.totalAnalyses.toLocaleString()}`);
  console.log(`  24h burn rate: ${burns.burnRate24h.toLocaleString()}`);
}

main().catch(console.error);
