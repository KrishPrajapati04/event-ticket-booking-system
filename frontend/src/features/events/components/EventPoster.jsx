import { ImageOff } from 'lucide-react';
import { useState } from 'react';

import { getEventCategory } from '../eventCategories.js';

export default function EventPoster({ event, className = '', loading = 'lazy', compact = false }) {
  const [failedUrl, setFailedUrl] = useState(null);
  const source = event.imageUrl?.trim();
  const hasPoster = source && source !== failedUrl;
  const fallbackUrl = `${import.meta.env.BASE_URL}images/demo/${getEventCategory(event.category).poster}`;

  return (
    <div className={`relative isolate overflow-hidden bg-deep ${className}`}>
      {hasPoster ? (
        <img
          src={source}
          alt={`Poster for ${event.name}`}
          loading={loading}
          decoding="async"
          onError={() => setFailedUrl(source)}
          className="event-poster-image absolute inset-0 size-full object-cover"
        />
      ) : (
        <>
          <img src={fallbackUrl} alt="" loading={loading} decoding="async"
            className="event-poster-image absolute inset-0 size-full object-cover opacity-25" />
          <span className={`absolute inset-0 grid place-content-center justify-items-center gap-2 text-center text-xs font-medium text-on-dark ${compact ? 'p-1' : 'p-4'}`}>
            <ImageOff size={22} aria-hidden="true" />
            <span className={compact ? 'sr-only' : undefined}>Poster unavailable</span>
          </span>
        </>
      )}
    </div>
  );
}
