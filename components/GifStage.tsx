'use client';

import { useState } from 'react';

interface GifStageProps {
  src: string;
  alt: string;
  showReplay?: boolean;
  lazy?: boolean;
}

export function GifStage({ src, alt, showReplay = true, lazy = false }: GifStageProps) {
  const [replayKey, setReplayKey] = useState(0);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  const effectiveSrc = replayKey === 0 ? src : `${src}?r=${replayKey}`;
  const failed = failedSrc === effectiveSrc;

  return (
    <div className="gif-stage">
      {failed ? (
        <div className="gif-error">
          <span>Animation didn’t load.</span>
          <button
            type="button"
            className="btn-pill btn-pill-light"
            onClick={() => {
              setFailedSrc(null);
              setReplayKey((k) => k + 1);
            }}
          >
            Retry
          </button>
        </div>
      ) : (
        <img
          key={effectiveSrc}
          src={effectiveSrc}
          alt={alt}
          width={800}
          height={500}
          loading={lazy ? 'lazy' : 'eager'}
          className="gif-img"
          onError={() => setFailedSrc(effectiveSrc)}
        />
      )}

      {showReplay && !failed && (
        <button
          type="button"
          className="replay-icon-btn"
          aria-label="Replay animation"
          title="Replay"
          onClick={() => {
            setFailedSrc(null);
            setReplayKey((k) => k + 1);
          }}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
            <path d="M3 3v5h5" />
          </svg>
        </button>
      )}
    </div>
  );
}
