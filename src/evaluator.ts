import fc from 'fast-check';
import vm from 'node:vm';
import * as ts from 'typescript';
import fs from 'node:fs';

function compileInSandbox(code: string, funcName: string): Function {
  const sandbox = { module: { exports: {} } };
  vm.createContext(sandbox);
  
  const jsCode = ts.transpileModule(code, {
    compilerOptions: { 
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022
    }
  }).outputText;
  
  const script = new vm.Script(`
    ${jsCode}
    module.exports = ${funcName};
  `);
  
  script.runInContext(sandbox, { timeout: 1000 });
  return sandbox.module.exports as Function;
}

const executeSafely = (fn: Function, args: any[]) => {
  try {
    return { status: 'success', value: fn(...args) };
  } catch (error: any) {
    return { status: 'crashed', errorName: error.name };
  }
};

export function runDifferentialTest(implementations: string[], funcName: string, arbitraries: fc.Arbitrary<any>[]) {
  const compiledFuncs = implementations.map(code => compileInSandbox(code, funcName));

  console.log(`⚡ Generating 10,000 inputs for comprehensive analysis...`);

  // Bypass the property runner and just use fast-check to generate raw inputs
  const combinedArbitrary = (fc as any).tuple(...arbitraries);
  const testInputs = fc.sample(combinedArbitrary, { numRuns: 10000, seed: Date.now() });

  const report = {
    totalInputsTested: 10000,
    consensusCount: 0,
    divergenceCount: 0,
    ambiguityClasses: {} as Record<string, any>
  };

  // Manually evaluate all 10,000 inputs
  for (const args of testInputs) {
    const results = compiledFuncs.map(fn => executeSafely(fn, args as any[]));
    const baseline = JSON.stringify(results[0]);
    const isConsensus = results.every(res => JSON.stringify(res) === baseline);

    if (isConsensus) {
      report.consensusCount++;
      continue;
    }

    report.divergenceCount++;

    // Group the results to see who agreed with who
    const behaviorGroups: Record<string, number[]> = {};
    results.forEach((res, index) => {
      const resStr = JSON.stringify(res);
      if (!behaviorGroups[resStr]) behaviorGroups[resStr] = [];
      behaviorGroups[resStr].push(index);
    });

    // Create a unique hash/key for this specific philosophical split
    const splitKey = Object.entries(behaviorGroups)
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([resStr, indices]) => `Group[${indices.length}]`)
      .join(' VS ');

    // If this is a new type of disagreement, set up the data structure
    if (!report.ambiguityClasses[splitKey]) {
      const breakdownWithCode: Record<string, any> = {};
      
      for (const [resStr, indices] of Object.entries(behaviorGroups)) {
        const representativeIndex = indices[0];
        const code = implementations[representativeIndex];
        const functionOnly = code.substring(code.indexOf('function ')).trim();
        
        breakdownWithCode[resStr] = {
           implementations: indices.map(i => i + 1), // 1-indexed for human readability
           representativeCode: functionOnly
        };
      }

      report.ambiguityClasses[splitKey] = {
        behaviors: breakdownWithCode,
        triggeringInputs: []
      };
    }

    // Save the input that caused this specific disagreement
    report.ambiguityClasses[splitKey].triggeringInputs.push(args);
  }

  // Print a clean, minimal summary to the console
  if (report.divergenceCount === 0) {
    console.log("✅ CONSENSUS: All implementations interpreted your prompt the exact same way.");
  } else {
    console.log(`\n🤔 Found ${report.divergenceCount} diverging inputs across ${Object.keys(report.ambiguityClasses).length} distinct ambiguity classes.`);
  }

  // Save the massive dataset to a file
  const outputPath = './specification_discovery_report.json';
  fs.writeFileSync(outputPath, JSON.stringify(report, null, 2), 'utf-8');
  console.log(`💾 Full analysis saved to: ${outputPath}\n`);

  return report.divergenceCount === 0;
}