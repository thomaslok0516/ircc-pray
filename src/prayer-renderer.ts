import { poseMesh, sampleBow } from './bow-motion.ts';

export type Renderer = { canvas: HTMLCanvasElement; draw: (sample: ReturnType<typeof sampleBow>) => void; dispose: () => void };
export function createCanvasRenderer(canvas: HTMLCanvasElement, images: HTMLImageElement[]): Renderer {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas unavailable');
    return { canvas,
      draw: ({ from, to, mix }) => {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 1 - mix;
        ctx.drawImage(images[from], 0, 0, canvas.width, canvas.height);
        ctx.globalAlpha = mix;
        ctx.drawImage(images[to], 0, 0, canvas.width, canvas.height);
        ctx.globalAlpha = 1;
      }, dispose: () => {},
    };
  }

export function createWebGLRenderer(canvas: HTMLCanvasElement, images: HTMLImageElement[]): Renderer {
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false });
  if (!gl) throw new Error('WebGL unavailable');
  const shaders: WebGLShader[] = [];
  const textures: WebGLTexture[] = [];
  const program = gl.createProgram()!;
  const buffer = gl.createBuffer()!;
  const dispose = () => {
    textures.forEach(t => gl.deleteTexture(t));
    shaders.forEach(s => gl.deleteShader(s));
    gl.deleteBuffer(buffer); gl.deleteProgram(program);
  };
  try {
    for (const [type, source] of [
      [gl.VERTEX_SHADER, `attribute vec2 a; attribute vec2 b; uniform mediump float amount;
        varying mediump vec2 uvA; varying mediump vec2 uvB;
        void main(){uvA=a/vec2(1024.,1536.);uvB=b/vec2(1024.,1536.);
        vec2 p=mix(uvA,uvB,amount);gl_Position=vec4(p.x*2.-1.,1.-p.y*2.,0.,1.);}`],
      [gl.FRAGMENT_SHADER, `precision mediump float; uniform sampler2D frameA; uniform sampler2D frameB;
        uniform mediump float amount; varying mediump vec2 uvA; varying mediump vec2 uvB;
        void main(){gl_FragColor=mix(texture2D(frameA,uvA),texture2D(frameB,uvB),amount);}`],
    ] as const) {
      const shader = gl.createShader(type)!; shaders.push(shader);
      gl.shaderSource(shader, source); gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader) || 'Shader compilation failed');
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) || 'Shader linking failed');
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    for (const [name, offset] of [['a', 0], ['b', 8]] as const) {
      const location = gl.getAttribLocation(program, name);
      gl.enableVertexAttribArray(location); gl.vertexAttribPointer(location, 2, gl.FLOAT, false, 16, offset);
    }
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    // Half-resolution GPU copies match the displayed size and keep memory use modest.
    const staging = document.createElement('canvas'); staging.width = 512; staging.height = 768;
    const ctx = staging.getContext('2d')!;
    for (const image of images) {
      ctx.clearRect(0, 0, 512, 768); ctx.drawImage(image, 0, 0, 512, 768);
      const texture = gl.createTexture()!; textures.push(texture);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, staging);
    }
    gl.uniform1i(gl.getUniformLocation(program, 'frameA'), 0);
    gl.uniform1i(gl.getUniformLocation(program, 'frameB'), 1);
    const amount = gl.getUniformLocation(program, 'amount');
    const meshes = images.map((_, i) => poseMesh(i));
    const pairs = meshes.slice(0, -1).map((mesh, i) => new Float32Array(mesh.flatMap((p, j) => [...p, ...meshes[i + 1][j]])));
    let previous = -1;
    return { canvas, draw: ({ from, to, mix }) => {
      if (gl.isContextLost()) return;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      if (from !== previous) {
        gl.bufferData(gl.ARRAY_BUFFER, pairs[from], gl.STATIC_DRAW);
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, textures[from]);
        gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, textures[to]);
        previous = from;
      }
      // Mix premultiplied pixels once, without an opacity dip between drawings.
      gl.uniform1f(amount, mix); gl.drawArrays(gl.TRIANGLES, 0, meshes[from].length);
    }, dispose };
  } catch (error) { dispose(); throw error; }
}

export function createRenderer(canvas: HTMLCanvasElement, fallback: HTMLCanvasElement, images: HTMLImageElement[]): Renderer {
  try {
    const renderer = createWebGLRenderer(canvas, images);
    try {
      renderer.draw(sampleBow(0));
      return renderer;
    } catch (error) { renderer.dispose(); throw error; }
  } catch (error) {
    console.warn('Prayer animation: using Canvas fallback.', error);
    // A canvas that acquired WebGL cannot switch to 2D, even after setup fails.
    return createCanvasRenderer(fallback, images);
  }
}
