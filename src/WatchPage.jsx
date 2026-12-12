import { useState, useRef, useEffect, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Play, Volume2, VolumeX, ArrowRight, RotateCcw, CalendarDays } from 'lucide-react';
import useSEO from './useSEO.js';

/*
  /watch — the link marketing drops into an email.

  Someone clicking a link in an email has already decided to watch something,
  so the page does not ask them again: the video starts on its own, muted
  (every browser blocks autoplay with sound), and a single "Turn on sound"
  button is the only thing between them and the audio. If the browser refuses
  to autoplay at all — some mobile data-saver modes do — the poster stays up
  with a normal play button, so the page never dead-ends.

  ?v=demo swaps in the short product demo; the default is the 2-minute explainer.
*/

const VIDEOS = {
  explainer: {
    src:    '/explainer.mp4',
    poster: '/explainer-poster.jpg',
    ogImage: '/explainer-poster.jpg',
    length: '2 min',
    title:  'See what Dolphin AI actually does',
    blurb:  'From a dozen messy exports to one clean, classified view of your spend — the whole idea in two minutes.',
    seoTitle: 'Watch: See what Dolphin AI actually does (2 min) | Dolphin AI',
    seoDesc:  'A two-minute look at how Dolphin AI turns messy ERP and Excel exports into one clean, classified view of your spend.',
  },
  demo: {
    src:    '/demo.mp4',
    // No poster frame has been cut for this one — preload="auto" paints the
    // first frame instead, so don't point at a file that isn't there.
    poster: undefined,
    ogImage: '/logowebsite.png',
    length: '1 min',
    title:  'Dolphin AI, classifying spend live',
    blurb:  'Watch raw transaction lines get normalized, classified, and rolled up into a clean taxonomy — in real time.',
    seoTitle: 'Watch: Dolphin AI classifying spend live | Dolphin AI',
    seoDesc:  'Watch Dolphin AI normalize supplier names and classify raw transaction lines into your spend taxonomy in real time.',
  },
};

export default function WatchPage() {
  const [params]   = useSearchParams();
  const key        = VIDEOS[params.get('v')] ? params.get('v') : 'explainer';
  const video      = VIDEOS[key];

  const videoRef              = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted]     = useState(true);
  const [blocked, setBlocked] = useState(false);   // autoplay refused outright
  const [ended, setEnded]     = useState(false);
  const [progress, setProgress] = useState(0);

  useSEO({
    title:       video.seoTitle,
    description: video.seoDesc,
    image:       `https://www.dolphinaipro.com${video.ogImage}`,
    url:         `https://www.dolphinaipro.com/watch${key === 'explainer' ? '' : `?v=${key}`}`,
    type:        'video.other',
    canonical:   'https://www.dolphinaipro.com/watch',
  });

  // Start it ourselves rather than relying on the autoPlay attribute, which
  // Safari applies inconsistently to a freshly mounted element.
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    v.muted = true;
    const attempt = v.play();
    if (attempt?.catch) attempt.catch(() => setBlocked(true));
  }, [key]);

  const unmute = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;
    v.muted = false;
    v.volume = 1;
    setMuted(false);
    v.play().catch(() => {});
  }, []);

  function toggleSound() {
    const v = videoRef.current;
    if (!v) return;
    if (v.muted) { unmute(); } else { v.muted = true; setMuted(true); }
  }

  function startFromPoster() {
    const v = videoRef.current;
    if (!v) return;
    setBlocked(false);
    v.muted = false;
    setMuted(false);
    v.play().catch(() => {
      // Still refused with sound — fall back to muted playback.
      v.muted = true;
      setMuted(true);
      v.play().catch(() => {});
    });
  }

  function replay() {
    const v = videoRef.current;
    if (!v) return;
    v.currentTime = 0;
    setEnded(false);
    v.play().catch(() => {});
  }

  function onTimeUpdate() {
    const v = videoRef.current;
    if (!v || !v.duration) return;
    setProgress((v.currentTime / v.duration) * 100);
  }

  return (
    <div className="watch-page">

      {/* Deliberately not the full navbar: one link home, nothing else to click away to. */}
      <header className="watch-bar">
        <Link to="/" className="watch-logo" aria-label="Dolphin AI home">
          <img src="/logowebsite.png" alt="Dolphin AI" />
        </Link>
        <Link to="/book-demo" className="watch-bar-cta">
          <CalendarDays size={15} /> <span>Book a demo</span>
        </Link>
      </header>

      <main className="watch-main">

        <div className="watch-head">
          <span className="watch-eyebrow">Watch · {video.length}</span>
          <h1>{video.title}</h1>
          <p>{video.blurb}</p>
        </div>

        <div className="watch-stage">
          <div className="watch-frame">
            <video
              ref={videoRef}
              src={video.src}
              poster={video.poster}
              className="watch-video"
              playsInline
              muted
              controls
              preload="auto"
              onPlay={() => { setPlaying(true); setEnded(false); }}
              onPause={() => setPlaying(false)}
              onTimeUpdate={onTimeUpdate}
              onEnded={() => { setEnded(true); setProgress(100); }}
            />

            {/* Autoplay refused — offer the ordinary play button. */}
            {blocked && !playing && !ended && (
              <button type="button" className="watch-poster-btn" onClick={startFromPoster}>
                <span className="watch-scrim" />
                <span className="watch-play"><Play size={30} fill="currentColor" /></span>
                <span className="watch-poster-text">Play the {video.length} video</span>
              </button>
            )}

            {/* Playing muted — the one thing worth tapping. */}
            {playing && muted && !ended && (
              <button type="button" className="watch-sound" onClick={unmute}>
                <VolumeX size={17} />
                <span>Tap for sound</span>
              </button>
            )}

            {/* Playing with sound — small, unobtrusive toggle. */}
            {playing && !muted && !ended && (
              <button
                type="button"
                className="watch-sound watch-sound-on"
                onClick={toggleSound}
                aria-label="Mute"
              >
                <Volume2 size={17} />
              </button>
            )}

            {/* Finished — cover the last frame with the next steps. */}
            {ended && (
              <div className="watch-end">
                <p className="watch-end-title">That&apos;s Dolphin AI.</p>
                <p className="watch-end-sub">See it run on your own spend data.</p>
                <div className="watch-end-actions">
                  <Link to="/book-demo" className="btn btn-primary btn-lg">
                    Book a demo <ArrowRight size={17} />
                  </Link>
                  <Link to="/classify" className="btn btn-outline-copper btn-lg">
                    Try the classifier
                  </Link>
                </div>
                <button type="button" className="watch-replay" onClick={replay}>
                  <RotateCcw size={13} /> Watch again
                </button>
              </div>
            )}
          </div>

          <div className="watch-progress">
            <div className="watch-progress-fill" style={{ width: `${progress}%` }} />
          </div>
        </div>

        {/* Always reachable, not only once the video ends. */}
        <div className="watch-actions">
          <Link to="/book-demo" className="btn btn-primary btn-lg">
            Book a demo <ArrowRight size={17} />
          </Link>
          <Link to="/classify" className="btn btn-outline-copper btn-lg">
            Try the live classifier
          </Link>
        </div>
        <p className="watch-note">No account needed to try the classifier.</p>

      </main>

      <footer className="watch-foot">
        <Link to="/">dolphinaipro.com</Link>
        <span aria-hidden="true">·</span>
        <Link to="/product">Product</Link>
        <span aria-hidden="true">·</span>
        <Link to="/pricing">Pricing</Link>
        <span aria-hidden="true">·</span>
        <Link to="/contact">Contact</Link>
      </footer>
    </div>
  );
}
