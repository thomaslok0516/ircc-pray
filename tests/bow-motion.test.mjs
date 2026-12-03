import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sampleBow, poseMesh } from '../src/bow-motion.ts';

test('three bows return upright, hold at depth, and finish once at 9.6 seconds', () => {
  for (let bow = 0; bow < 3; bow++) {
    const offset = bow * 3200;
    assert.equal(sampleBow(offset).mix, 0);
    for (const ms of [1150, 1500, 1849]) {
      const pose = sampleBow(offset + ms);
      assert.equal(pose.to, 8); assert.equal(pose.mix, 1); assert.equal(pose.step, bow);
    }
    assert.equal(sampleBow(offset + 3100).mix, 0);
  }
  assert.equal(sampleBow(9599).done, false);
  assert.equal(sampleBow(9600).done, true);
  assert.equal(sampleBow(9600).mix, 0);
});

test('all intermediate meshes retain winding and cover the canvas without folded triangles', () => {
  const meshes = Array.from({ length: 9 }, (_, i) => poseMesh(i));
  for (let frame = 0; frame < 8; frame++) for (let t = 0; t <= 1; t += .05) {
    const mesh = meshes[frame].map((p, i) => p.map((v, axis) => v * (1 - t) + meshes[frame + 1][i][axis] * t));
    let area = 0;
    for (let i = 0; i < mesh.length; i += 3) {
      const [a, b, c] = mesh.slice(i, i + 3);
      const triangle = ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / 2;
      assert.ok(triangle > 0); area += triangle;
    }
    assert.ok(Math.abs(area - 1024 * 1536) < .0001);
  }
  const feet = mesh => mesh.filter(p => p[1] >= 1180);
  for (const mesh of meshes) assert.deepEqual(feet(mesh), feet(meshes[0]));
});

test('head position progresses continuously with no frame-boundary jumps', () => {
  const meshes = Array.from({ length: 9 }, (_, i) => poseMesh(i));
  const head = ms => {
    const { from, to, mix } = sampleBow(ms);
    return meshes[from][60].map((v, axis) => v * (1 - mix) + meshes[to][60][axis] * mix);
  };
  for (let ms = 1; ms <= 9600; ms++) {
    const a = head(ms - 1), b = head(ms);
    assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) < 3);
  }
});
