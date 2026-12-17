/**
 * [Tuyển dụng & Cổng công khai] Hộp thoại xem trước mô hình 3D (.glb) trong trang Design System.
 * @author nat
 */
import React, { PointerEvent, useEffect, useRef, useState } from 'react';
import { RotateCcw, X } from 'lucide-react';
import { useDialogA11y } from '../../hooks/useDialogA11y';

type ModelSelection = { url: string; title: string } | null;
type Matrix = Float32Array;
type DrawItem = { position: WebGLBuffer; normal: WebGLBuffer; indices: WebGLBuffer; count: number; type: number; color: number[]; local: Matrix };

const identity = (): Matrix => new Float32Array([1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1]);
const multiply = (a: Matrix, b: Matrix): Matrix => {
  const out = new Float32Array(16);
  for (let col = 0; col < 4; col += 1) for (let row = 0; row < 4; row += 1) {
    out[col * 4 + row] = a[row] * b[col * 4] + a[4 + row] * b[col * 4 + 1] + a[8 + row] * b[col * 4 + 2] + a[12 + row] * b[col * 4 + 3];
  }
  return out;
};
const translate = (v: number[]): Matrix => { const out = identity(); out[12] = v[0]; out[13] = v[1]; out[14] = v[2]; return out; };
const scale = (v: number[]): Matrix => { const out = identity(); out[0] = v[0]; out[5] = v[1]; out[10] = v[2]; return out; };
const rotateX = (angle: number): Matrix => { const c = Math.cos(angle); const s = Math.sin(angle); return new Float32Array([1,0,0,0, 0,c,s,0, 0,-s,c,0, 0,0,0,1]); };
const rotateY = (angle: number): Matrix => { const c = Math.cos(angle); const s = Math.sin(angle); return new Float32Array([c,0,-s,0, 0,1,0,0, s,0,c,0, 0,0,0,1]); };
const quaternion = (q: number[]): Matrix => {
  const [x,y,z,w] = q; const x2=x+x; const y2=y+y; const z2=z+z;
  return new Float32Array([
    1-(y*y2+z*z2), x*y2+z*w, x*z2-y*w, 0,
    x*y2-z*w, 1-(x*x2+z*z2), y*z2+x*w, 0,
    x*z2+y*w, y*z2-x*w, 1-(x*x2+y*y2), 0,
    0,0,0,1,
  ]);
};
const perspective = (fov: number, aspect: number, near: number, far: number): Matrix => {
  const f = 1 / Math.tan(fov / 2); const out = new Float32Array(16);
  out[0] = f / aspect; out[5] = f; out[10] = (far + near) / (near - far); out[11] = -1; out[14] = (2 * far * near) / (near - far);
  return out;
};
const normalize = (v: number[]) => { const length = Math.hypot(v[0],v[1],v[2]) || 1; return v.map((value) => value / length); };
const dot = (a: number[], b: number[]) => a[0]*b[0] + a[1]*b[1] + a[2]*b[2];
const cross = (a: number[], b: number[]) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
const lookAt = (eye: number[], center: number[], up: number[]): Matrix => {
  const z = normalize([eye[0]-center[0], eye[1]-center[1], eye[2]-center[2]]);
  const x = normalize(cross(up, z)); const y = cross(z, x); const out = identity();
  out[0]=x[0]; out[1]=y[0]; out[2]=z[0]; out[4]=x[1]; out[5]=y[1]; out[6]=z[1]; out[8]=x[2]; out[9]=y[2]; out[10]=z[2];
  out[12]=-dot(x,eye); out[13]=-dot(y,eye); out[14]=-dot(z,eye); return out;
};

function compileShader(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) throw new Error('Không thể khởi tạo shader WebGL.');
  gl.shaderSource(shader, source); gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) { const message = gl.getShaderInfoLog(shader); gl.deleteShader(shader); throw new Error(message || 'Shader WebGL không biên dịch được.'); }
  return shader;
}

function accessorView(gltf: any, binary: ArrayBuffer, accessorIndex: number) {
  const accessor = gltf.accessors[accessorIndex];
  const view = gltf.bufferViews[accessor.bufferView];
  if (!accessor || !view) throw new Error('GLB có tham chiếu mesh không hợp lệ.');
  const bytesPerComponent = ({ 5121: 1, 5123: 2, 5125: 4, 5126: 4 } as Record<number, number>)[accessor.componentType];
  if (!bytesPerComponent || view.byteStride) throw new Error('Định dạng mesh chưa được trình xem hỗ trợ.');
  const start = (view.byteOffset || 0) + (accessor.byteOffset || 0);
  const end = start + accessor.count * bytesPerComponent * (accessor.type === 'VEC3' ? 3 : 1);
  if (start < 0 || end > binary.byteLength) throw new Error('Dữ liệu mesh GLB nằm ngoài vùng tệp.');
  if (accessor.componentType === 5126) return new Float32Array(binary.slice(start, end));
  if (accessor.componentType === 5123) return new Uint16Array(binary.slice(start, end));
  if (accessor.componentType === 5125) return new Uint32Array(binary.slice(start, end));
  return new Uint8Array(binary.slice(start, end));
}

function createGlbRenderer(canvas: HTMLCanvasElement, arrayBuffer: ArrayBuffer, rotation: { yaw: number; pitch: number }) {
  const view = new DataView(arrayBuffer);
  if (view.getUint32(0, true) !== 0x46546c67 || view.getUint32(4, true) !== 2) throw new Error('Tệp không phải GLB 2.0 hợp lệ.');
  const jsonLength = view.getUint32(12, true); const jsonType = view.getUint32(16, true);
  if (jsonType !== 0x4e4f534a || 20 + jsonLength + 8 > arrayBuffer.byteLength) throw new Error('Không đọc được phần mô tả GLB.');
  const gltf = JSON.parse(new TextDecoder().decode(new Uint8Array(arrayBuffer, 20, jsonLength)).trim());
  const binHeader = 20 + jsonLength; const binLength = view.getUint32(binHeader, true); const binType = view.getUint32(binHeader + 4, true);
  if (binType !== 0x004e4942 || binHeader + 8 + binLength > arrayBuffer.byteLength) throw new Error('Không đọc được dữ liệu mesh GLB.');
  const binary = arrayBuffer.slice(binHeader + 8, binHeader + 8 + binLength);
  const gl = canvas.getContext('webgl', { antialias: true, alpha: false, powerPreference: 'low-power' });
  if (!gl) throw new Error('Trình duyệt hiện không hỗ trợ WebGL.');

  const vertex = compileShader(gl, gl.VERTEX_SHADER, `
    attribute vec3 aPosition; attribute vec3 aNormal;
    uniform mat4 uMvp; uniform mat4 uModel; varying vec3 vNormal;
    void main(){ gl_Position=uMvp*vec4(aPosition,1.0); vNormal=normalize(mat3(uModel)*aNormal); }
  `);
  const fragment = compileShader(gl, gl.FRAGMENT_SHADER, `
    precision mediump float; uniform vec4 uColor; varying vec3 vNormal;
    void main(){ vec3 lightDir=normalize(vec3(-0.45,0.82,0.60)); float light=0.42+0.58*max(dot(normalize(vNormal),lightDir),0.0); gl_FragColor=vec4(uColor.rgb*light,uColor.a); }
  `);
  const program = gl.createProgram();
  if (!program) throw new Error('Không thể khởi tạo chương trình WebGL.');
  gl.attachShader(program, vertex); gl.attachShader(program, fragment); gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) || 'Không thể liên kết chương trình WebGL.');
  const aPosition = gl.getAttribLocation(program, 'aPosition'); const aNormal = gl.getAttribLocation(program, 'aNormal');
  const uMvp = gl.getUniformLocation(program, 'uMvp'); const uModel = gl.getUniformLocation(program, 'uModel'); const uColor = gl.getUniformLocation(program, 'uColor');
  const draws: DrawItem[] = []; const buffers: WebGLBuffer[] = [];
  const nodes = gltf.scenes?.[gltf.scene || 0]?.nodes || gltf.nodes.map((_node: unknown, index: number) => index);

  for (const nodeIndex of nodes) {
    const node = gltf.nodes[nodeIndex]; if (node.mesh === undefined) continue;
    let local = translate(node.translation || [0,0,0]);
    if (node.rotation) local = multiply(local, quaternion(node.rotation));
    local = multiply(local, scale(node.scale || [1,1,1]));
    for (const primitive of gltf.meshes[node.mesh].primitives) {
      if (primitive.mode !== undefined && primitive.mode !== 4) continue;
      const positions = accessorView(gltf, binary, primitive.attributes.POSITION) as Float32Array;
      const normals = accessorView(gltf, binary, primitive.attributes.NORMAL) as Float32Array;
      const indices = accessorView(gltf, binary, primitive.indices) as Uint16Array | Uint32Array | Uint8Array;
      const positionBuffer = gl.createBuffer(); const normalBuffer = gl.createBuffer(); const indexBuffer = gl.createBuffer();
      if (!positionBuffer || !normalBuffer || !indexBuffer) throw new Error('Không thể cấp bộ nhớ WebGL cho mô hình.');
      gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer); gl.bufferData(gl.ARRAY_BUFFER, positions, gl.STATIC_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER, normalBuffer); gl.bufferData(gl.ARRAY_BUFFER, normals, gl.STATIC_DRAW);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
      buffers.push(positionBuffer, normalBuffer, indexBuffer);
      const material = gltf.materials?.[primitive.material]?.pbrMetallicRoughness?.baseColorFactor || [0.3,0.5,0.8,1];
      const type = indices instanceof Uint32Array ? gl.UNSIGNED_INT : indices instanceof Uint8Array ? gl.UNSIGNED_BYTE : gl.UNSIGNED_SHORT;
      draws.push({ position: positionBuffer, normal: normalBuffer, indices: indexBuffer, count: indices.length, type, color: material, local });
    }
  }
  if (!draws.length) throw new Error('Mô hình không có mesh tam giác để hiển thị.');

  const glResources = { buffers, program, vertex, fragment };
  const draw = () => {
    const rect = canvas.getBoundingClientRect(); const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.max(1, Math.round(rect.width*dpr)); const height = Math.max(1, Math.round(rect.height*dpr));
    if (canvas.width !== width || canvas.height !== height) { canvas.width=width; canvas.height=height; }
    gl.viewport(0,0,width,height); gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.clearColor(.035,.055,.11,1); gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.useProgram(program); gl.enableVertexAttribArray(aPosition); gl.enableVertexAttribArray(aNormal);
    const projection = perspective(Math.PI/4, width/height, .1, 100);
    const camera = lookAt([0,3.65,7.2], [0,1.45,0], [0,1,0]);
    const global = multiply(rotateY(rotation.yaw), rotateX(rotation.pitch));
    for (const item of draws) {
      const model = multiply(global,item.local); const mvp = multiply(multiply(projection,camera),model);
      gl.bindBuffer(gl.ARRAY_BUFFER,item.position); gl.vertexAttribPointer(aPosition,3,gl.FLOAT,false,0,0);
      gl.bindBuffer(gl.ARRAY_BUFFER,item.normal); gl.vertexAttribPointer(aNormal,3,gl.FLOAT,false,0,0);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,item.indices); gl.uniformMatrix4fv(uMvp,false,mvp); gl.uniformMatrix4fv(uModel,false,model); gl.uniform4fv(uColor,item.color); gl.drawElements(gl.TRIANGLES,item.count,item.type,0);
    }
    canvas.dataset.yaw = rotation.yaw.toFixed(2); canvas.dataset.modelLoaded = 'true';
  };
  draw();
  return { draw, dispose: () => { buffers.forEach((buffer) => gl.deleteBuffer(buffer)); gl.deleteProgram(program); gl.deleteShader(vertex); gl.deleteShader(fragment); glResources.buffers.length = 0; } };
}

export const GlbModelPreviewModal: React.FC<{ model: ModelSelection; onClose: () => void }> = ({ model, onClose }) => {
  const dialogRef = useDialogA11y<HTMLDivElement>(Boolean(model), onClose);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rotationRef = useRef({ yaw: -0.48, pitch: -0.18 });
  const rendererRef = useRef<ReturnType<typeof createGlbRenderer> | null>(null);
  const dragRef = useRef<{ x: number; y: number } | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [message, setMessage] = useState('Đang tải mô hình 3D…');

  useEffect(() => {
    if (!model || !canvasRef.current) return undefined;
    const canvas = canvasRef.current; const controller = new AbortController(); let resizeObserver: ResizeObserver | null = null;
    let disposed = false; let timedOut = false;
    const timeout = window.setTimeout(() => { timedOut = true; controller.abort(); }, 20000);
    setStatus('loading'); setMessage('Đang tải mô hình 3D…'); rotationRef.current = { yaw: -0.48, pitch: -0.18 };
    fetch(model.url, { signal: controller.signal }).then((response) => {
      if (!response.ok) throw new Error('Không tải được mô hình 3D.');
      return response.arrayBuffer();
    }).then((data) => {
      if (disposed) return;
      rendererRef.current?.dispose(); rendererRef.current = createGlbRenderer(canvas,data,rotationRef.current);
      resizeObserver = new ResizeObserver(() => rendererRef.current?.draw()); resizeObserver.observe(canvas);
      setStatus('ready'); setMessage('Dùng chuột hoặc phím mũi tên để xoay mô hình.');
    }).catch((error: unknown) => {
      if (disposed) return;
      setStatus('error'); setMessage(timedOut ? 'Tải mô hình quá lâu. Đóng rồi mở lại để thử lại.' : error instanceof Error ? error.message : 'Không thể hiển thị mô hình 3D.');
    }).finally(() => window.clearTimeout(timeout));
    return () => { disposed = true; window.clearTimeout(timeout); controller.abort(); resizeObserver?.disconnect(); rendererRef.current?.dispose(); rendererRef.current = null; };
  }, [model]);

  const rotate = (yaw: number, pitch = 0) => {
    rotationRef.current.yaw += yaw; rotationRef.current.pitch = Math.max(-0.95, Math.min(0.95, rotationRef.current.pitch + pitch)); rendererRef.current?.draw();
  };
  const handlePointerDown = (event: PointerEvent<HTMLCanvasElement>) => { dragRef.current = { x: event.clientX, y: event.clientY }; event.currentTarget.setPointerCapture(event.pointerId); };
  const handlePointerMove = (event: PointerEvent<HTMLCanvasElement>) => {
    if (!dragRef.current) return; const dx = event.clientX-dragRef.current.x; const dy = event.clientY-dragRef.current.y; dragRef.current = { x:event.clientX,y:event.clientY }; rotate(dx*.009,dy*.007);
  };
  const handleKeyDown = (event: React.KeyboardEvent<HTMLCanvasElement>) => {
    const changes: Record<string, [number,number]> = { ArrowLeft:[-.12,0], ArrowRight:[.12,0], ArrowUp:[0,-.10], ArrowDown:[0,.10] };
    const change = changes[event.key]; if (!change) return; event.preventDefault(); rotate(change[0],change[1]);
  };

  if (!model) return null;
  return <div className="fixed inset-0 z-[100] grid place-items-center bg-black/70 p-3 sm:p-6" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <div ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="glb-viewer-title" aria-describedby="glb-viewer-help" className="flex max-h-full w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-2xl">
      <header className="flex items-start justify-between gap-4 border-b border-line p-4 sm:px-6">
        <div><h2 id="glb-viewer-title" className="text-lg font-semibold">Xem mô hình 3D · {model.title}</h2><p id="glb-viewer-help" className="mt-1 text-xs text-muted">Kéo để xoay; có thể dùng phím mũi tên. Mô hình được đọc trực tiếp trong trình duyệt.</p></div>
        <button type="button" onClick={onClose} aria-label="Đóng trình xem mô hình 3D" className="grid h-10 w-10 shrink-0 place-items-center rounded-lg border border-line text-muted hover:bg-surface-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"><X size={18} aria-hidden="true" /></button>
      </header>
      <div className="relative min-h-[180px] flex-1 bg-[#090f20] sm:min-h-[360px]">
        <canvas ref={canvasRef} tabIndex={0} aria-label={`Mô hình 3D ${model.title}; kéo hoặc dùng phím mũi tên để xoay`} onPointerDown={handlePointerDown} onPointerMove={handlePointerMove} onPointerUp={() => { dragRef.current = null; }} onPointerCancel={() => { dragRef.current = null; }} onKeyDown={handleKeyDown} className="h-[42vh] min-h-[180px] max-h-[620px] w-full touch-none outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary" />
        <p role={status === 'error' ? 'alert' : 'status'} aria-live="polite" className={`pointer-events-none absolute bottom-3 left-3 rounded-lg bg-black/55 px-3 py-2 text-xs ${status === 'error' ? 'text-rose-200' : 'text-white'}`}>{message}</p>
      </div>
      <footer className="flex items-center justify-between gap-3 border-t border-line p-3 sm:px-6">
        <p className="text-xs text-muted">Chỉ mô hình đang mở được tải vào WebGL.</p>
        <button type="button" onClick={() => { rotationRef.current = { yaw: -0.48, pitch: -0.18 }; rendererRef.current?.draw(); canvasRef.current?.focus(); }} className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-line px-3 text-xs font-semibold hover:bg-surface-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"><RotateCcw size={15} aria-hidden="true" /> Đặt lại góc nhìn</button>
      </footer>
    </div>
  </div>;
};
