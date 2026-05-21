import fc from 'fast-check';
import vm from 'node:vm';
import * as ts from 'typescript';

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

  console.log(`⚡ Running specification discovery across ${compiledFuncs.length} implementations...`);

  // Use fc.check instead of fc.assert to get a clean result object without throwing
  const result = fc.check(
    (fc as any).property(...arbitraries, (...args: any[]) => {
      const results = compiledFuncs.map(fn => executeSafely(fn, args));
      const baseline = JSON.stringify(results[0]);
      return results.every(res => JSON.stringify(res) === baseline);
    }),
    { numRuns: 10000, seed: Date.now() }
  ) as any;

  if (!result.failed) {
    console.log("✅ CONSENSUS: All implementations interpreted your prompt the exact same way.");
    return true;
  } else {
    console.log("\n=======================================================");
    console.log("🤔 AMBIGUITY DISCOVERED IN YOUR PROMPT");
    console.log("=======================================================\n");
    console.log("The AI found an edge case where valid interpretations of your prompt disagree.");
    
    console.log("\n📍 SCENARIO (Minimal Input):");
    console.log(JSON.stringify(result.counterexample, null, 2));
    
    const behaviorGroups: Record<string, number[]> = {};
    
    compiledFuncs.forEach((fn, index) => {
      // Safely pass the clean counterexample array into the functions
      const res = executeSafely(fn, result.counterexample as any[]);
      const resultString = JSON.stringify(res);
      
      if (!behaviorGroups[resultString]) {
        behaviorGroups[resultString] = [];
      }
      behaviorGroups[resultString].push(index);
    });

    let groupNum = 1;
    for (const [resultStr, implIndices] of Object.entries(behaviorGroups)) {
      console.log(`\n🔹 OPTION ${groupNum}: Return ${resultStr}`);
      console.log(`   (Derived by ${implIndices.length} implementation${implIndices.length > 1 ? 's' : ''})`);
      
      const representativeIndex = implIndices[0];
      const code = implementations[representativeIndex];
      const functionOnly = code.substring(code.indexOf('function '));
      
      console.log(`   --- Logic approach ---`);
      console.log(functionOnly.trim());
      console.log(`   ----------------------`);
      groupNum++;
    }
    
    console.log("\n💡 NEXT STEP: Update your prompt to explicitly specify which option you want.");
    return false;
  }
}