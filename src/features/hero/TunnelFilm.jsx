import { useEffect, useRef, useState } from 'react';
import { useMotion } from '../../components/MotionProvider';

// Seeking an all-intra film keeps the camera attached to the visitor's scroll.
export default function TunnelFilm({ className = 'tunnel-film', disabled = false }) {
  const ref = useRef(null);
  const [ready, setReady] = useState(false);
  const { enabled } = useMotion();
  useEffect(() => {
    const video = ref.current;
    let visible = false;
    let failed = false;
    let depth = Number(video.closest('.tunnel-viewport')?.dataset.depth || 0);
    const allowed = enabled && !disabled && !navigator.connection?.saveData;
    const seek = () => {
      if (!allowed || !visible || failed || document.hidden || !video.duration || video.seeking)
        return;
      const target = Math.max(0, Math.min(video.duration - 1 / 24, depth * video.duration));
      video.dataset.targetTime = target.toFixed(3);
      if (Math.abs(video.currentTime - target) >= 1 / 48) video.currentTime = target;
    };
    const update = () => {
      if (allowed && visible && !failed && !document.hidden) {
        if (!video.getAttribute('src')) {
          video.src = matchMedia('(max-width:767px)').matches
            ? '/videos/architectural-tunnel-mobile.mp4'
            : '/videos/architectural-tunnel.mp4';
          video.load();
        }
        seek();
      }
    };
    const depthChange = (event) => {
      depth = event.detail;
      seek();
    };
    const decoded = () => {
      if (video.readyState >= 2) setReady(true);
      seek();
    };
    const error = () => {
      failed = true;
      setReady(false);
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      update();
    });
    video.muted = true;
    observer.observe(video);
    video.addEventListener('loadedmetadata', seek);
    video.addEventListener('loadeddata', decoded);
    video.addEventListener('seeked', decoded);
    video.addEventListener('error', error);
    window.addEventListener('portfolio:tunnel-depth', depthChange);
    document.addEventListener('visibilitychange', update);
    return () => {
      observer.disconnect();
      video.pause();
      video.removeEventListener('loadedmetadata', seek);
      video.removeEventListener('loadeddata', decoded);
      video.removeEventListener('seeked', decoded);
      video.removeEventListener('error', error);
      window.removeEventListener('portfolio:tunnel-depth', depthChange);
      document.removeEventListener('visibilitychange', update);
    };
  }, [enabled, disabled]);
  return (
    <div className={className} aria-hidden="true">
      <img src="/videos/architectural-tunnel-poster.webp" width="1280" height="720" alt="" />
      <video
        ref={ref}
        className={ready ? 'is-decoded' : ''}
        muted
        playsInline
        preload="none"
        poster="/videos/architectural-tunnel-poster.webp"
        tabIndex={-1}
      />
    </div>
  );
}
