type Decimal = string | number;
export interface LayerInput {name:string;thicknessMm:Decimal;lambda:Decimal}
export interface AssemblyInput {name:string;rsi:Decimal;rse:Decimal;layers:LayerInput[]}
export interface NormalizedAssembly {name:string;rsi:string;rse:string;layers:{name:string;thicknessMm:string;lambda:string}[]}
export interface AssemblyResult {name:string;layers:{name:string;thicknessMm:number;lambda:number;resistance:number}[];thicknessMm:number;layerResistance:number;totalResistance:number;uValue:number}
export interface AssemblyComparison {a:AssemblyInput;b:AssemblyInput}
export declare const MAX_LAYERS:20;
export declare function normalizeAssembly(input:AssemblyInput):NormalizedAssembly;
export declare function calculateAssembly(input:AssemblyInput):AssemblyResult;
export declare function compareAssemblies(input:AssemblyComparison):{a:AssemblyResult;b:AssemblyResult;relativeReductionPercent:number;difference:number};
export declare function assemblyProject(input:AssemblyComparison):{schema:'hanitools-thermal-layers';version:1;a:NormalizedAssembly;b:NormalizedAssembly};
export declare function readAssemblyProject(raw:string):{a:NormalizedAssembly;b:NormalizedAssembly};
