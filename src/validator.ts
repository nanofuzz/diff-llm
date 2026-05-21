import * as ts from 'typescript';

export interface Signature {
  name: string;
  parameters: string[];
  returnType: string;
}

export function extractSignature(codeString: string, targetFuncName: string): Signature | null {
  const sourceFile = ts.createSourceFile('ai.ts', codeString, ts.ScriptTarget.Latest, true);
  let found: Signature | null = null;

  function visit(node: ts.Node) {
    if (ts.isFunctionDeclaration(node) && node.name?.text === targetFuncName) {
      const params = node.parameters.map(p => p.type ? p.type.getText(sourceFile) : 'any');
      const returnType = node.type ? node.type.getText(sourceFile) : 'any';
      found = { name: node.name.text, parameters: params, returnType };
      return;
    }
    ts.forEachChild(node, visit);
  }

  visit(sourceFile);
  return found;
}

export function validateImplementation(code: string, expectedName: string, expectedParams: string[], expectedReturn: string): boolean {
  const sig = extractSignature(code, expectedName);
  
  if (!sig) {
    console.warn(`   [AST] ❌ Could not find a function named '${expectedName}'`);
    return false;
  }
  
  const expectedParamsStr = expectedParams.join(', ');
  const actualParamsStr = sig.parameters.join(', ');
  
  const paramsMatch = expectedParamsStr === actualParamsStr;
  const returnMatch = sig.returnType === expectedReturn;
  
  if (!paramsMatch || !returnMatch) {
    console.warn(`   [AST] ❌ Signature Mismatch!`);
    console.warn(`         Expected: (${expectedParamsStr}) => ${expectedReturn}`);
    console.warn(`         Actual:   (${actualParamsStr}) => ${sig.returnType}`);
    return false;
  }
  
  return true;
}