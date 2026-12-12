const demoEvents = [
  {
    eventCode: 'DEMO-BLUE-HOUR-LIVE',
    name: 'Blue Hour Live: Indie Night',
    venue: 'Phoenix Marketcity, Bengaluru',
    category: 'CONCERT',
    daysAhead: 3, localTime: '19:30', ticketPrice: 1499, seatsAvailable: 180,
    poster: 'blue-hour-live.jpg'
  },
  {
    eventCode: 'DEMO-SHORTS-SUNDOWN',
    name: 'Shorts at Sundown',
    venue: 'India Habitat Centre, New Delhi',
    category: 'FILM',
    daysAhead: 5, localTime: '18:15', ticketPrice: 0, seatsAvailable: 54,
    poster: 'shorts-at-sundown.jpg'
  },
  {
    eventCode: 'DEMO-MONSOON-JAZZ',
    name: 'Monsoon Jazz Sessions',
    venue: 'The Piano Man, New Delhi',
    category: 'MUSIC',
    daysAhead: 6, localTime: '20:00', ticketPrice: 899.50, seatsAvailable: 4,
    poster: 'monsoon-jazz.jpg'
  },
  {
    eventCode: 'DEMO-HANDS-IN-CLAY',
    name: 'Hands in Clay: Wheel Throwing',
    venue: 'Karnataka Chitrakala Parishath, Bengaluru',
    category: 'WORKSHOP',
    daysAhead: 8, localTime: '11:00', ticketPrice: 1250, seatsAvailable: 6,
    poster: 'hands-in-clay.jpg'
  },
  {
    eventCode: 'DEMO-LAST-LOCAL',
    name: 'The Last Local',
    venue: 'Prithvi Theatre, Mumbai',
    category: 'THEATRE',
    daysAhead: 10, localTime: '19:00', ticketPrice: 699, seatsAvailable: 0,
    poster: 'last-local.jpg'
  },
  {
    eventCode: 'DEMO-FLOODLIGHT-FIVE',
    name: 'Floodlight Five: Community Football Finals',
    venue: 'Salt Lake Stadium, Kolkata',
    category: 'SPORTS',
    daysAhead: 12, localTime: '18:30', ticketPrice: 350, seatsAvailable: 240,
    poster: 'floodlight-five.jpg'
  },
  {
    eventCode: 'DEMO-COURTYARD-ELECTRIC',
    name: 'Courtyard Electric',
    venue: 'Mehboob Studios, Mumbai',
    category: 'CONCERT',
    daysAhead: 15, localTime: '20:30', ticketPrice: 2499, seatsAvailable: 0,
    poster: 'courtyard-electric.jpg'
  },
  {
    eventCode: 'DEMO-CELLULOID-SUNDAYS',
    name: 'Celluloid Sundays: Restored Shorts',
    venue: 'National Film Archive of India, Pune',
    category: 'FILM',
    daysAhead: 17, localTime: '16:00', ticketPrice: 249, seatsAvailable: 43,
    poster: 'celluloid-sundays.jpg'
  },
  {
    eventCode: 'DEMO-SUNDAY-SAX',
    name: 'Sunday Sax Social',
    venue: 'Alliance Française de Bangalore, Bengaluru',
    category: 'MUSIC',
    daysAhead: 20, localTime: '17:30', ticketPrice: 550, seatsAvailable: 62,
    poster: 'sunday-sax.jpg'
  },
  {
    eventCode: 'DEMO-FILTER-COFFEE-LAB',
    name: 'Filter Coffee Lab: From Bean to Brew',
    venue: 'Coffee Board of India, Bengaluru',
    category: 'WORKSHOP',
    daysAhead: 23, localTime: '10:30', ticketPrice: 799, seatsAvailable: 2,
    poster: 'filter-coffee-lab.jpg'
  },
  {
    eventCode: 'DEMO-LETTERS-TO-THE-SEA',
    name: 'Letters to the Sea',
    venue: 'Ranga Shankara, Bengaluru',
    category: 'THEATRE',
    daysAhead: 27, localTime: '19:30', ticketPrice: 475, seatsAvailable: 90,
    poster: 'letters-to-the-sea.jpg'
  },
  {
    eventCode: 'DEMO-WEEKEND-CRICKET-CUP',
    name: 'Weekend Cricket Cup: Community Finals',
    venue: 'Gymkhana Grounds, Secunderabad',
    category: 'SPORTS',
    daysAhead: 32, localTime: '09:00', ticketPrice: 0, seatsAvailable: 120,
    poster: 'weekend-cricket-cup.jpg'
  }
];

const dayMs = 24 * 60 * 60 * 1000;
const indiaOffsetMs = (5 * 60 + 30) * 60 * 1000;

export function buildDemoEvents(now, posterBaseUrl) {
  const todayInIndia = now.getTime() + indiaOffsetMs;

  return demoEvents.map(({ daysAhead, localTime, poster, ...event }) => {
    const localDay = new Date(todayInIndia + daysAhead * dayMs).toISOString().slice(0, 10);

    return {
      ...event,
      dateTime: new Date(`${localDay}T${localTime}:00+05:30`).toISOString(),
      imageUrl: new URL(poster, posterBaseUrl).href
    };
  });
}
