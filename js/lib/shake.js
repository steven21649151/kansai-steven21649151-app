// 搖手機：御神籤（籤筒打開時）和華麗版的花吹雪共用。
// Android 直接就能用；iPhone 要先點一次按鈕同意，所以多一個 askShake()。
export const shakeSupported = () => 'DeviceMotionEvent' in window && 'ontouchstart' in window;
export const shakeNeedsAsk = () => shakeSupported() && typeof DeviceMotionEvent.requestPermission === 'function';
export async function askShake() {
  try { return (await DeviceMotionEvent.requestPermission()) === 'granted'; } catch { return false; }
}

/** 一秒內大力晃三下算「搖」；回傳停止監聽的函式 */
export function onShake(fn, force = 24) {
  let prev = null, hits = 0, t0 = 0;
  const read = (e) => {
    const a = e.accelerationIncludingGravity;
    if (!a || a.x == null) return;
    if (prev) {
      const jolt = Math.abs(a.x - prev.x) + Math.abs(a.y - prev.y) + Math.abs(a.z - prev.z);
      if (jolt > force) {
        const now = performance.now();
        if (now - t0 > 1000) { hits = 0; t0 = now; }
        if (++hits >= 3) { hits = 0; t0 = 0; fn(); }
      }
    }
    prev = { x: a.x, y: a.y, z: a.z };
  };
  window.addEventListener('devicemotion', read, { passive: true });
  return () => window.removeEventListener('devicemotion', read);
}
