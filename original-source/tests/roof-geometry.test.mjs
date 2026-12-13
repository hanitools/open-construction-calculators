import assert from 'node:assert/strict';
import { computeRoofGeometry, roofHeightMmAt, roofGeometryDxf, ROOF_GEOMETRY_MODES } from '../src/lib/calculators/roof-geometry.mjs';
const roof = (mode, length = 6, width = 3, rest = {}) => computeRoofGeometry({ length, width, slope: 2, mode, ...rest });
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-8, `${a} differs from ${b}`);
near(roofHeightMmAt(roof('linie_vorne'), 1, 1), 20);
near(roof('linie_vorne', 3, 6).riseMm, 120);
for (const [L, B] of [[3, 6], [6, 3]]) {
  near(roof('linie_vorne', L, B).riseMm, B * 20);
  near(roof('linie_hinten', L, B).riseMm, B * 20);
  near(roof('schweineruecken_quer', L, B).riseMm, B * 10);
  near(roof('schweineruecken_laengs', L, B).riseMm, L * 10);
  near(roofHeightMmAt(roof('schweineruecken_quer', L, B), L / 2, B / 2), B * 10);
  near(roofHeightMmAt(roof('schweineruecken_quer', L, B), L / 2, 0), 0);
  near(roofHeightMmAt(roof('schweineruecken_laengs', L, B), L / 2, B / 2), L * 10);
  near(roofHeightMmAt(roof('schweineruecken_laengs', L, B), 0, B / 2), 0);
}
near(roof('doppelablauf_laengs').riseMm, 42.42640687119285);
near(roof('punkt').riseMm, Math.hypot(6, 3) * 20);
near(roofHeightMmAt(roof('doppelablauf_laengs'), 1.5, 1.5), 0);
near(roofHeightMmAt(roof('doppelablauf_laengs'), 4.5, 1.5), 0);
near(roofHeightMmAt(roof('linie_vorne', 6, 3, { baseThicknessMm: 50 }), 1, 1), 20);
for (const bad of [{ length: 0 }, { width: 101 }, { length: Infinity }, { width: NaN }, { slope: 0 }, { slope: 11 }, { mode: 'invented' }, { baseThicknessMm: -1 }]) assert.equal(roof('punkt', 6, 3, bad).valid, false);
assert.equal(roof('punkt', 0.5, 100, { slope: 10 }).valid, true);
assert.throws(() => roofHeightMmAt(roof('punkt'), -1, 0), RangeError);
assert.throws(() => roofGeometryDxf({ valid: false }), RangeError);
for (const mode of ROOF_GEOMETRY_MODES) {
  const model = roof(mode);
  for (let x = 0; x <= 6; x += 0.5) for (let y = 0; y <= 3; y += 0.5) assert.ok(roofHeightMmAt(model, x, y) <= model.riseMm + 1e-8);
  const dxf = roofGeometryDxf(model);
  assert.match(dxf, /9\n\$INSUNITS\n70\n4\n/);
  assert.match(dxf, /0\nLINE\n/);
  assert.match(dxf, /0\nTEXT\n/);
  assert.match(dxf, /0\nEOF\n$/);
  assert.doesNotMatch(dxf, /NaN|Infinity|undefined/);
  assert.equal(dxf.trim().split('\n').length % 2, 0, 'DXF consists of group-code/value pairs');
  if (model.drains.length) assert.match(dxf, /0\nCIRCLE\n/);
}
console.log('Roof geometry: all regressions passed (units, directions, ridges, drains, bounds, DXF).');

// Input coercion must not turn booleans/null/blank strings into dimensions.
for (const bad of [{ length: true }, { slope: true }, { baseThicknessMm: null }, { baseThicknessMm: '' }]) assert.equal(roof('punkt', 6, 3, bad).valid, false);
// Decimal mesh endpoints can exceed their nominal bounds by a few floating-point ULPs.
const decimal = roof('linie_vorne', 17.3, 3.67625);
near(roofHeightMmAt(decimal, 80 * decimal.length / 80, 80 * decimal.width / 80), decimal.riseMm);
assert.throws(() => roofHeightMmAt(decimal, decimal.length + 1e-8, 0), RangeError);
// A 2% plane has 20 mm/m gradient; a radial roof has the same gradient magnitude.
for (const mode of ROOF_GEOMETRY_MODES) {
  const g = roof(mode), x = .7, y = .6, h = 1e-5;
  const gx = (roofHeightMmAt(g, x + h, y) - roofHeightMmAt(g, x - h, y)) / (2 * h);
  const gy = (roofHeightMmAt(g, x, y + h) - roofHeightMmAt(g, x, y - h)) / (2 * h);
  assert.ok(Math.abs(Math.hypot(gx, gy) - 20) < 1e-6);
}
// Units must be supported by the declared DXF revision; extents include annotations.
const document = roofGeometryDxf(roof('linie_vorne', .5, .5));
assert.match(document, /\$ACADVER\n1\nAC1015/);
assert.match(document, /\$EXTMIN\n10\n-500\n20\n-736/);
assert.match(document, /\$EXTMAX\n10\n[0-9]+\n20\n1606/);
assert.match(document, /100\nAcDbLine/);
assert.match(document, /100\nAcDbLayerTableRecord/);
console.log('Roof geometry: physical gradient, decimal bounds, strict inputs and DXF version/extents passed.');

// Reported 20 x 20 m / 2% case: full longitudinal W, not the old 11.18m diagonal ramp.
const two20 = roof('doppelablauf_laengs',20,20);
assert.deepEqual(two20.section.from,{x:0,y:10});assert.deepEqual(two20.section.to,{x:20,y:10});
assert.deepEqual(two20.crossSection.from,{x:5,y:0});assert.deepEqual(two20.crossSection.to,{x:5,y:20});
for(const [x,h] of [[0,100],[5,0],[10,100],[15,0],[20,100]])near(roofHeightMmAt(two20,x,10),h);
for(const [y,h] of [[0,200],[10,0],[20,200]])near(roofHeightMmAt(two20,5,y),h);
near(two20.riseMm,Math.sqrt(125)*20);
assert.equal(two20.lines[0].kind,'ridge');
console.log('Reported 20x20m two-drain case: full W section 100/0/100/0/100 mm, cross section 200/0/200 mm.');

// Planar point funnels have constant-slope faces and diagonal valleys, not cones.
const planar20 = roof('doppelablauf_planar', 20, 20);
near(planar20.riseMm, 200);
near(planar20.meanRiseMm, 108.33333333333333);
near(planar20.riseVolumeM3, 43.333333333333336);
near(planar20.valleySlopePercent, Math.SQRT2);
for (const [x, h] of [[0,100],[5,0],[10,100],[15,0],[20,100]]) near(roofHeightMmAt(planar20, x, 10), h);
for (const [y, h] of [[0,200],[10,0],[20,200]]) near(roofHeightMmAt(planar20, 5, y), h);
assert.deepEqual(planar20.lines.filter(l => l.kind === 'ridge'), [{kind:'ridge',from:{x:10,y:5},to:{x:10,y:15}}]);
assert.equal(planar20.lines.filter(l => l.kind === 'valley').length, 8);
assert.equal(planar20.surfaceTriangles.length, 24);
near(roof('doppelablauf_laengs', 20, 20).riseMm, 223.60679774997897); // historic cone preserved
near(roofHeightMmAt(roof('punkt_planar', 20, 20), 20, 20), 400);
near(roofHeightMmAt(roof('punkt', 20, 20), 20, 20), 400 * Math.SQRT2);
const triangleArea = triangle => Math.abs((triangle[1].x-triangle[0].x)*(triangle[2].y-triangle[0].y)-(triangle[2].x-triangle[0].x)*(triangle[1].y-triangle[0].y))/2;
for (const mode of ['punkt_planar','doppelablauf_planar']) for (const [L,B] of [[20,20],[20,10],[3,7],[7,3],[.5,100],[100,.5],[17.3,6.9]]) {
  const g = roof(mode,L,B);
  near(g.surfaceTriangles.reduce((sum,t) => sum+triangleArea(t),0),L*B);
  near(g.surfaceTriangles.reduce((sum,t) => sum+triangleArea(t)*t.reduce((s,p) => s+p.heightMm,0)/3000,0),g.riseVolumeM3);
  near(g.boundarySegments.reduce((sum,s) => sum+Math.hypot(s.to.x-s.from.x,s.to.y-s.from.y),0),2*(L+B));
  for (const triangle of g.surfaceTriangles) {
    assert.ok(triangleArea(triangle)>0);
    for (const p of triangle) {
      assert.ok(p.x>=0 && p.x<=L && p.y>=0 && p.y<=B);
      near(p.heightMm,roofHeightMmAt(g,p.x,p.y));
    }
    for (const weights of [[.2,.3,.5],[1/3,1/3,1/3],[.7,.2,.1]]) {
      const v = key => triangle.reduce((sum,p,i) => sum+weights[i]*p[key],0);
      near(roofHeightMmAt(g,v('x'),v('y')),v('heightMm'));
    }
  }
  for (const l of g.lines.filter(l => l.kind==='valley')) {
    near(roofHeightMmAt(g,l.from.x,l.from.y),0);
    near((roofHeightMmAt(g,l.to.x,l.to.y)-roofHeightMmAt(g,l.from.x,l.from.y))/Math.hypot(l.to.x-l.from.x,l.to.y-l.from.y)/10,Math.SQRT2);
  }
  const dxf = roofGeometryDxf(g);
  assert.equal((dxf.match(/0\n3DFACE\n/g)||[]).length,g.surfaceTriangles.length);
  assert.match(dxf,/\nVALLEY\n/);
}
// Topology: beyond the finite middle ridge there is one continuous y-sloping plane.
near(roofHeightMmAt(planar20,9.9,1),roofHeightMmAt(planar20,10.1,1));
assert.ok(roofHeightMmAt(planar20,10,10)>roofHeightMmAt(planar20,9.9,10));
// Every sampled non-drain point has a downhill neighbour, including crease lines.
for(let ix=0;ix<=80;ix++) for(let iy=0;iy<=80;iy++) {
  const x=ix/4,y=iy/4,h=roofHeightMmAt(planar20,x,y);
  if(h===0)continue;
  assert.ok([[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[-1,1],[1,-1],[1,1]].some(([dx,dy]) => {const a=x+dx/4,b=y+dy/4;return a>=0&&a<=20&&b>=0&&b<=20&&roofHeightMmAt(planar20,a,b)<h;}));
}
console.log('Planar roofs: exact 20x20 heights/volume, legacy preserved, clipped valleys/ridge, exact facets/boundary/CAD and no sampled pockets passed.');
