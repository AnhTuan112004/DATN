/**
 * [Giao diện Chung] Nền hiệu ứng ánh sáng mượt (Orb Surface) tạo điểm nhấn thị giác cho các khối anh hùng (Hero).
 * @author nat
 */
import { useEffect, useRef } from 'react';
import { WebGLRenderer, SphereGeometry, MeshPhysicalMaterial, Mesh, Scene, PerspectiveCamera, DirectionalLight, HemisphereLight } from 'three';

// [nat] Component giao diện OrbSurface (Orb Surface)
export default function OrbSurface() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const context = canvas.getContext('webgl2', { alpha: true, antialias: true });
    if (!context) return;
    const renderer = new WebGLRenderer({ canvas, context, alpha: true });
    renderer.setSize(440, 440, false);
    const scene = new Scene();
    const camera = new PerspectiveCamera(40, 1, .1, 10);
    camera.position.z = 2.92;
    const surface = new Mesh(new SphereGeometry(1, 56, 40), new MeshPhysicalMaterial({
      color: 0x858aff, clearcoat: 1, roughness: .32, clearcoatRoughness: .22,
    }));
    const key = new DirectionalLight(0xc9faff, 3.2);
    const rim = new DirectionalLight(0x33ffee, 3);
    rim.position.set(1,-1,-.2);
    scene.add(surface, key, rim, new HemisphereLight(0xc1caff, 0x391084, 1.4));
    let frame = 0, visible = false;
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const lowPower = (navigator as Navigator & { connection?: {saveData?:boolean} }).connection?.saveData;
    let last = -100;
    const draw = (time: number) => {
      if (visible && !motion.matches && !lowPower) frame = requestAnimationFrame(draw);
      if (time-last < (innerWidth<768 ? 40 : 16) && !motion.matches) return;
      last = time;
      key.position.set(-.8 + .6 * Math.sin(time / 3100), .9, .8);
      renderer.render(scene, camera);

    };
    const refresh = () => { cancelAnimationFrame(frame); if (visible) draw(performance.now()); };
    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; refresh(); });
    observer.observe(canvas);
    motion.addEventListener('change', refresh);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      motion.removeEventListener('change', refresh);
      surface.geometry.dispose();
      surface.material.dispose();
      renderer.dispose();
    };
  }, []);
  return <canvas ref={ref} className="absolute inset-0 h-full w-full" />;
}
