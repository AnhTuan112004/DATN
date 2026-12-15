/**
 * [Web Tuyển dụng] Khung xem ảnh không gian văn phòng góc rộng (Panorama) tương tác trên trang tuyển dụng.
 * @author nat
 */
import { useEffect, useRef, useState } from 'react';
import { WebGLRenderer, SphereGeometry, MeshBasicMaterial, Mesh, Scene, PerspectiveCamera, TextureLoader, SRGBColorSpace } from 'three';

// [nat] Component giao diện Panorama (Panorama)
export default function Panorama({ url }: { url: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    const canvas = ref.current!;
    const context = canvas.getContext('webgl2');
    if (!context) { setError(true); return; }
    const renderer = new WebGLRenderer({ canvas, context });
    const scene = new Scene();
    const camera = new PerspectiveCamera(75, 16/9, .1, 50);
    let active = true;
    function draw() { if (active) renderer.render(scene, camera); }
    const texture = new TextureLoader().load(url, draw, undefined, () => active && setError(true));
    texture.colorSpace = SRGBColorSpace;
    const sphere = new Mesh(new SphereGeometry(10, 64, 40).scale(-1, 1, 1), new MeshBasicMaterial({ map: texture }));
    scene.add(sphere);
    camera.rotation.order = 'YXZ';
    let x = 0, y = 0;
    canvas.onpointerdown = e => { canvas.setPointerCapture(e.pointerId); x = e.clientX; y = e.clientY; };
    canvas.onpointermove = e => {
      if (!canvas.hasPointerCapture(e.pointerId)) return;
      camera.rotation.y += (e.clientX - x) * .005;
      camera.rotation.x = Math.max(-1.45, Math.min(1.45, camera.rotation.x + (e.clientY - y) * .005));
      x = e.clientX; y = e.clientY; draw();
    };
    canvas.onkeydown = e => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      e.preventDefault(); camera.rotation.y += e.key === 'ArrowLeft' ? .16 : -.16; draw();
    };
    return () => {
      active = false; canvas.onpointerdown = canvas.onpointermove = canvas.onkeydown = null;
      sphere.geometry.dispose(); sphere.material.dispose(); texture.dispose(); renderer.dispose();
    };
  }, [url]);
  return error ? <a href={url}>Mở ảnh toàn cảnh</a> : <canvas tabIndex={0} aria-label="Kéo hoặc dùng phím trái, phải để xoay" width="1280" height="720" className="w-full touch-none cursor-grab rounded-xl" ref={ref} />;
}
