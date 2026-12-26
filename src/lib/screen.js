// The part of the screen that is really visible: without the browser's bars, and above the phone's keyboard. iPhones slide the
// page up under the keyboard instead of shrinking it, so its offset is followed too (but not while the player zooms in).
export function initScreen() {
  const vv = window.visualViewport;
  if (!vv) return;
  const root = document.documentElement.style;
  const fit = () => {
    const zoomed = vv.scale > 1.01;
    root.setProperty('--vh', `${vv.height * vv.scale}px`);
    root.setProperty('--vtop', `${zoomed ? 0 : Math.max(0, vv.offsetTop)}px`);
  };
  vv.addEventListener('resize', fit);
  vv.addEventListener('scroll', fit);
  fit();
}
