import { Clapperboard, Drama, Guitar, Music2, Palette, Ticket, Trophy } from 'lucide-react';

const categories = {
  concert: { label: 'Concerts', icon: Guitar, poster: 'blue-hour-live.jpg' },
  music: { label: 'Music', icon: Music2, poster: 'monsoon-jazz.jpg' },
  theatre: { label: 'Theatre', icon: Drama, poster: 'last-local.jpg' },
  film: { label: 'Film', icon: Clapperboard, poster: 'shorts-at-sundown.jpg' },
  workshop: { label: 'Workshops', icon: Palette, poster: 'hands-in-clay.jpg' },
  sports: { label: 'Sports', icon: Trophy, poster: 'weekend-cricket-cup.jpg' }
};

export function getEventCategory(category) {
  const key = category.trim().toLowerCase();
  return categories[key] ?? {
    label: key.replace(/[_-]+/g, ' ').replace(/(^|\s)\p{L}/gu, letter => letter.toUpperCase()),
    icon: Ticket,
    poster: 'blue-hour-live.jpg'
  };
}
