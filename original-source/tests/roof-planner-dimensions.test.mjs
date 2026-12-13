import assert from 'node:assert/strict';
import { test } from 'node:test';
import { computePolygonRoof, samplePolygonRoofCut } from '../src/lib/calculators/polygon-roof.mjs';
import { parseRoofProject, roofProjectFromDimensions, roofProjectPolygon, serializeRoofProject } from '../src/lib/calculators/roof-planner-project.mjs';

for (const [length, width] of [[7.4, 4.2], [.5, .5], [.5, 25], [25, .5]]) {
  test(`initializes an editable ${length} × ${width} m detailed plan`, () => {
    const project = roofProjectFromDimensions(length, width);
    assert.equal(project.width, length);
    assert.equal(project.height, width);
    assert.equal(project.drains[0].x, length / 4);
    assert.equal(project.drains[1].y, width / 2);
    assert.deepEqual(parseRoofProject(serializeRoofProject(project)), project);

    const modelInput = { ...project, polygon: roofProjectPolygon(project) };
    const model = computePolygonRoof(modelInput);
    assert.equal(model.valid, true, model.errors?.join(', '));
    assert.ok(Math.abs(model.areaM2 - length * width) < 1e-8);
    for (const { from, to } of project.cuts) {
      assert.equal(samplePolygonRoofCut(model, { from, to }).valid, true);
    }
  });
}

test('retains the model limit on large roofs until the project sets a different limit', () => {
  const project = roofProjectFromDimensions(100, 100);
  assert.equal(project.maxThicknessMm, 600);
  const polygon = roofProjectPolygon(project);
  const oversized = computePolygonRoof({ ...project, polygon });
  assert.equal(oversized.valid, false);
  assert.equal(oversized.requiredMaxThicknessMm, 1110);
  assert.equal(computePolygonRoof({ ...project, polygon, maxThicknessMm: 1110 }).valid, true);
});

test('does not import invalid or missing measurements', () => {
  for (const invalid of ['', '7', null, NaN, Infinity, .49, 101]) {
    assert.equal(roofProjectFromDimensions(invalid, 3), null);
    assert.equal(roofProjectFromDimensions(6, invalid), null);
  }
});
