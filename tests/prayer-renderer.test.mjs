import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRenderer } from '../src/prayer-renderer.ts';

function fallbackCanvas() {
  const draws = [];
  const context = { clearRect() {}, globalAlpha: 1, globalCompositeOperation: '',
    drawImage(image) { draws.push({ image, alpha: this.globalAlpha, composite: this.globalCompositeOperation }); } };
  return { width: 400, height: 600, draws, getContext(type) { assert.equal(type, '2d'); return context; } };
}

for (const failure of ['unavailable', 'context exception', 'compile', 'link']) {
  test(`animation can still draw when WebGL has a ${failure} failure`, t => {
    t.mock.method(console, 'warn', () => {});
    const deleted = [];
    const gl = {
      VERTEX_SHADER: 1, FRAGMENT_SHADER: 2,
      createProgram: () => ({}), createBuffer: () => ({}), createShader: () => ({}),
      shaderSource() {}, compileShader() {}, attachShader() {}, linkProgram() {},
      getShaderParameter: () => failure !== 'compile', getShaderInfoLog: () => 'compile error',
      getProgramParameter: () => false, getProgramInfoLog: () => 'link error',
      deleteTexture() {}, deleteShader() { deleted.push('shader'); },
      deleteBuffer() { deleted.push('buffer'); }, deleteProgram() { deleted.push('program'); },
    };
    const canvas = { getContext(type) {
      assert.equal(type, 'webgl', 'must not request 2D on the WebGL canvas');
      if (failure === 'context exception') throw new Error('GPU disabled');
      return failure === 'unavailable' ? null : gl;
    } };
    const fallback = fallbackCanvas();
    const images = [{ name: 'upright' }, { name: 'bow' }];
    const renderer = createRenderer(canvas, fallback, images);
    assert.equal(renderer.canvas, fallback);
    renderer.draw({ from: 0, to: 1, mix: .4 });
    assert.deepEqual(fallback.draws, [
      { image: images[0], alpha: .6, composite: 'lighter' },
      { image: images[1], alpha: .4, composite: 'lighter' },
    ]);
    if (failure === 'compile' || failure === 'link') {
      assert.ok(deleted.includes('program')); assert.ok(deleted.includes('buffer'));
      assert.equal(deleted.filter(v => v === 'shader').length, failure === 'compile' ? 1 : 2);
    }
    renderer.dispose();
  });
}

test('shared shader declarations have matching effective precision', t => {
  t.mock.method(console, 'warn', () => {});
  const shaders = [];
  const gl = {
    VERTEX_SHADER: 1, FRAGMENT_SHADER: 2,
    createProgram: () => ({}), createBuffer: () => ({}),
    createShader(type) { const shader = { type }; shaders.push(shader); return shader; },
    shaderSource(shader, source) { shader.source = source; }, compileShader() {}, attachShader() {},
    getShaderParameter: () => true, linkProgram() {}, getProgramParameter: () => false,
    getProgramInfoLog: () => 'Stop after capturing shaders',
    deleteShader() {}, deleteBuffer() {}, deleteProgram() {},
  };
  createRenderer({ getContext: () => gl }, fallbackCanvas(), []);
  const declarations = shader => {
    const defaultPrecision = shader.source.match(/precision\s+(\w+)\s+float/)?.[1]
      ?? (shader.type === gl.VERTEX_SHADER ? 'highp' : undefined);
    return Object.fromEntries([...shader.source.matchAll(/(uniform|varying)\s+(?:(lowp|mediump|highp)\s+)?(float|vec2)\s+(\w+)/g)]
      .map(([, kind, precision, type, name]) => [name, { kind, type, precision: precision ?? defaultPrecision }]));
  };
  const vertex = declarations(shaders[0]), fragment = declarations(shaders[1]);
  assert.ok(vertex.amount && fragment.amount);
  for (const name of Object.keys(vertex)) if (fragment[name]) assert.deepEqual(vertex[name], fragment[name], name);
});
