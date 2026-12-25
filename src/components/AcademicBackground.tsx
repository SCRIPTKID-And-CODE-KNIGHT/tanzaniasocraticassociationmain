import { useEffect, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function AcademicBackground({ imageUrl, videoUrl }: { imageUrl: string; videoUrl: string }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [motionAllowed, setMotionAllowed] = useState(false);
  const [paused, setPaused] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setMotionAllowed(!preference.matches);
    update();
    preference.addEventListener('change', update);
    return () => preference.removeEventListener('change', update);
  }, []);

  const togglePlayback = async () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      try { await video.play(); } catch { setPaused(true); }
    } else {
      video.pause();
    }
  };

  return <>
    <img src={imageUrl} alt="Illustrative geography classroom scene with students working on a map" className="absolute inset-0 -z-20 h-full w-full object-cover object-[65%_center]" loading="eager" />
    {motionAllowed && videoUrl && !failed && <>
      <video ref={videoRef} data-testid="academic-background-video" src={videoUrl} poster={imageUrl} autoPlay muted loop playsInline preload="metadata" aria-hidden="true" className="pointer-events-none absolute inset-0 -z-20 h-full w-full object-cover object-[65%_center]" onPlay={() => setPaused(false)} onPause={() => setPaused(true)} onError={() => setFailed(true)} onLoadedData={() => { const video = videoRef.current; if (video) setPaused(video.paused); }} />
      <Button type="button" variant="ghost" size="icon" aria-label={paused ? 'Play background video' : 'Pause background video'} onClick={togglePlayback} className="absolute bottom-3 right-3 h-11 w-11 border border-hero-foreground/40 bg-background/80 text-foreground hover:bg-background focus-visible:ring-hero-foreground">
        {paused ? <Play className="h-4 w-4" aria-hidden="true" /> : <Pause className="h-4 w-4" aria-hidden="true" />}
      </Button>
    </>}
  </>;
}