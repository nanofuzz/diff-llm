import { validateImplementation } from './validator';
import { runDifferentialTest } from './evaluator';
import fc from 'fast-check';
import vm from 'node:vm';
import fs from 'node:fs';
import { GoogleGenerativeAI, SchemaType } from '@google/generative-ai';
import 'dotenv/config';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');

// 1. The Planner
async function planTask(userPrompt: string) {
  const model = genAI.getGenerativeModel({
	model: 'gemini-3.5-flash',
	generationConfig: {
	  responseMimeType: 'application/json',
	  responseSchema: {
		type: SchemaType.OBJECT,
		properties: {
		  prompt: { type: SchemaType.STRING },
		  signature: {
			type: SchemaType.OBJECT,
			properties: {
			  name: { type: SchemaType.STRING },
			  params: { type: SchemaType.ARRAY, items: { type: SchemaType.STRING } },
			  return: { type: SchemaType.STRING }
			},
			required: ["name", "params", "return"]
		  },
		  interfaces: { type: SchemaType.STRING },
		  arbitrariesCode: { type: SchemaType.STRING }
		},
		required: ["prompt", "signature", "interfaces", "arbitrariesCode"]
	  },
	}
  });

  const SYSTEM_INSTRUCTION = `
	You are an automated test-harness engineer.
	The user will give you a prompt for a function they want to build.
	Deduce the function name, parameters, and return type, and generate a
	fast-check arbitrary array to test it.

	AVAILABLE INTERFACES:
	export interface Point {
		readonly x: number;
		readonly y: number;
	}
	export interface Rectangle {
		readonly x: number;
		readonly y: number;
		readonly width: number;
		readonly height: number;
	}

	CRITICAL SIGNATURE RULES:
	'params' MUST be an array of ONLY the raw Typescript types.
	Example: ["Rectangle", "Rectangle"] (DO NOT include parameter names)
	'return' MUST be ONLY the raw type string. Example: "number".

	RULES FOR arbitrariesCode:
	It must be a valid JavaScript array string using the 'fc' library.

	CRITICAL FOR ROBUSTNESS TESTING:
  To find logical ambiguities AND test defensive programming, you MUST allow
	both coordinates AND dimensions (width/height) to be negative, zero, and positive.

	For Rectangle, use: 
		fc.record({ x: fc.integer({min: -20, max: 20}),
								y: fc.integer({min: -20, max: 20}),
								width: fc.integer({min: -20, max: 20}),
								height: fc.integer({min: -20, max: 20}) })
	For Point, use:
		fc.record({ x: fc.integer({min: -20, max: 20}),
								y: fc.integer({min: -20, max: 20}) })

	Set 'interfaces' to the raw TypeScript code for the interfaces needed.
	Do not use export keywords in the interface block here.
  `;

  console.log(`🧠 [Planner] Analyzing prompt using gemini-3.5-flash...`);
  const result = await model.generateContent(SYSTEM_INSTRUCTION + '\n\nUser Prompt: ' + userPrompt);
  return JSON.parse(result.response.text());
}

// 2. The Generator
async function generateImplementations(config: any, count: number): Promise<string[]> {
  const model = genAI.getGenerativeModel({
		model: 'gemini-3.5-flash',
		generationConfig: { responseMimeType: 'application/json' }
  });

  const systemInstruction = `
    You are an expert testing generator.
    Generate exactly ${count} different implementations of this function in TypeScript. 
    
    CRITICAL RULES:
    1. The functions must have the exact same signature, name, and parameters.
    2. The functions MUST be 100% pure, deterministic, and side-effect free. 
    3. Do NOT use Math.random(), Date.now(), or mutate any external state or input arguments.
    4. They should differ ONLY in their internal logic, edge case handling, or performance optimizations.
    5. Do not include interface definitions in your code.
    
    Return ONLY a JSON array of strings, where each string is raw code.
	`;

  console.log(`🤖 [Generator] Writing ${count} implementations...`);
  const result = await model.generateContent(systemInstruction + '\n\nUser Prompt: ' + config.prompt);

  const parsed = JSON.parse(result.response.text());
  return parsed.map((code: string) => `${config.interfaces}\n${code}`);
}

function loadArbitraries(codeString: string): fc.Arbitrary<any>[] {
  const sandbox = { fc, arbitraries: [] };
  vm.createContext(sandbox);
  vm.runInContext(`arbitraries = ${codeString};`, sandbox);
  return sandbox.arbitraries;
}

// 3. The Orchestrator
async function main() {
  if (!process.env.GEMINI_API_KEY) {
	console.error("❌ GEMINI_API_KEY is missing. Export it before running.");
	process.exit(1);
  }

  const userPrompt = process.argv[2];
  if (!userPrompt) {
	console.error("❌ Please provide a prompt. Example: npx ts-node src/run.ts 'write a function rotate(rect)'");
	process.exit(1);
  }

  // Step A: Plan (in-memory)
  const config = await planTask(userPrompt);
  console.log(`✅ [Planner] Setup complete for: ${config.signature.name}(${config.signature.params.join(', ')})`);

  // Step B: Generate
  const aiGenerations = await generateImplementations(config, 4);

  console.log("💾 Saving generated implementations to disk for inspection...");
  const formattedOutput = aiGenerations
    .map((code, index) => `// ==========================================\n// IMPLEMENTATION ${index + 1}\n// ==========================================\n${code}`)
    .join('\n\n');
  fs.writeFileSync('./generated_implementations.ts', formattedOutput, 'utf-8');
  console.log("✅ File saved: open 'generated_implementations.ts' to see the code.");

  // Step C: Validate
  console.log("🔍 [Validator] Checking ASTs...");
  const validGenerations = aiGenerations.filter((code, index) => {
	const isValid = validateImplementation(code, config.signature.name, config.signature.params, config.signature.return);
	if (!isValid) console.warn(`⚠️ Impl ${index + 1} failed AST validation. Dropping.`);
	return isValid;
  });

  if (validGenerations.length < 2) {
	throw new Error("Not enough valid implementations to run differential testing.");
  }

  // Step D: Evaluate
  console.log("⚡ [Evaluator] Running Differential Testing...");
  const dynamicArbitraries = loadArbitraries(config.arbitrariesCode);

  runDifferentialTest(
	validGenerations,
	config.signature.name,
	dynamicArbitraries
  );
}

main().catch(console.error);