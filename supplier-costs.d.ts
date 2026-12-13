export type Decimal = string | number;
export interface MaterialItem {name:string;unit:string;quantity:Decimal;priceA:Decimal;priceB:Decimal}
export interface Vendor {name:string;discount:Decimal;shipping:Decimal}
export interface ComparisonInput {items:MaterialItem[];vendorA:Vendor;vendorB:Vendor}
export type NormalizedItem = {name:string;unit:string;quantity:string;priceA:string;priceB:string};
export type NormalizedVendor = {name:string;discount:string;shipping:string};
export interface NormalizedComparison {items:NormalizedItem[];vendorA:NormalizedVendor;vendorB:NormalizedVendor}
export interface VendorResult {name:string;missing:number;subtotalCents:number;discountCents:number;shippingCents:number;totalCents:number|null}
export type ComparisonResult = {lines:(NormalizedItem & {amountACents:number|null;amountBCents:number|null})[];a:VendorResult;b:VendorResult;differenceCents:number|null;cheaper:'A'|'B'|'equal'|null};
export declare const MAX_COMPARISON_ROWS:100;
export declare function normalizeComparison(input:ComparisonInput):NormalizedComparison;
export declare function compareSuppliers(input:ComparisonInput):ComparisonResult;
export declare function comparisonProject(input:ComparisonInput):NormalizedComparison & {schema:'hanitools-supplier-comparison';version:1};
export declare function readComparisonProject(raw:string):NormalizedComparison;
export declare function csvCell(value:unknown):string;
