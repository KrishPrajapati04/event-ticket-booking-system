# Demo events for development

The seeder creates 12 fictional listings across concert, music, theatre, film, workshop and sports categories. They use Indian venues, INR prices, and dates 3 to 32 days ahead in India Standard Time on initial insertion. The catalog includes free events, sold-out events and events with only a few seats remaining.

## Configure the development database

Use the existing `event_ticket_booking` database on your local MongoDB instance or a separate development deployment. If authentication is enabled, use credentials scoped to that development database. Configure these values in `backend/.env` or in the shell:

| Variable | Value |
| --- | --- |
| `NODE_ENV` | `development` |
| `MONGODB_DB_NAME` | `event_ticket_booking` |
| `MONGODB_URI` | The development connection URI shared by the API and seeder. For local MongoDB, use `mongodb://localhost:27017/event_ticket_booking`. |
| `DEMO_POSTER_BASE_URL` | Optional. Defaults to `http://localhost:5173/images/demo/`. Set it to the absolute HTTP(S) directory serving the demo posters if the frontend runs at a different address. |

The seeder requires the database name to be set explicitly and verifies the connected name before inserting events. If the URI includes a database path, it must also be `event_ticket_booking`.

From the repository root, with backend dependencies installed:

```sh
npm --prefix backend run seed:events
```

Start the API and frontend in separate terminals to browse the listings:

```sh
npm --prefix backend run dev
npm --prefix frontend run dev
```

Sign in to the development app and open Explore or Events. The frontend serves the bundled posters, so displaying them needs no request to a photo provider.

## Reruns

The command reports how many events it created and how many codes already existed. Each `DEMO-…` code is stable. A rerun only inserts missing codes, including after a partial failure. Existing listings, prices, dates, seats, archived records and bookings stay as they are. An event's original date can pass, and rerunning the command does not make that event upcoming again.

## Poster sources

These photographs illustrate fictional listings. They do not depict or advertise the named events or venues. The bundled copies are resized from the originals and used under the [Pexels License](https://www.pexels.com/license/).

| Demo poster | Credit and source |
| --- | --- |
| `blue-hour-live.jpg` | Andrius Šimkus · [Band performing on stage](https://www.pexels.com/photo/a-band-performing-on-stage-14267267/) |
| `courtyard-electric.jpg` | Harimadhav S · [Lights over a band on stage](https://www.pexels.com/photo/lights-over-band-on-stage-on-concert-15583331/) |
| `monsoon-jazz.jpg` | Yan Krukau · [Singer and saxophonist performing](https://www.pexels.com/photo/a-singer-and-a-saxophonist-doing-a-performance-9002831/) |
| `sunday-sax.jpg` | cottonbro studio · [Saxophone performance](https://www.pexels.com/photo/a-man-playing-a-saxophone-9418649/) |
| `last-local.jpg` | JIUN-JE LIN · [Illuminated theatre stage](https://www.pexels.com/photo/illuminated-stage-of-an-empty-theater-19658083/) |
| `letters-to-the-sea.jpg` | Ann H · [Empty seats in a theatre](https://www.pexels.com/photo/empty-seats-in-theater-12616962/) |
| `shorts-at-sundown.jpg` | İNZİLE DAL · [Cinema hall](https://www.pexels.com/photo/photo-of-a-cinema-hall-14746411/) |
| `celluloid-sundays.jpg` | 將將 王 · [Vintage projector with film roll](https://www.pexels.com/photo/old-movie-projector-with-film-roll-in-museum-2893694/) |
| `hands-in-clay.jpg` | Kewal Nagda · [Hands shaping pottery](https://www.pexels.com/photo/a-person-is-making-a-pottery-on-a-pottery-wheel-27808661/) |
| `filter-coffee-lab.jpg` | Cup of Couple · [Pour-over coffee](https://www.pexels.com/photo/a-close-up-shot-of-coffee-being-brewed-7658089/) |
| `weekend-cricket-cup.jpg` | Imtiaz Ahmed · [Cricket bat and ball](https://www.pexels.com/photo/cricket-bat-and-ball-20652481/) |
| `floodlight-five.jpg` | Siarhei Nester · [Football stadium at night](https://www.pexels.com/photo/illuminated-soccer-stadium-at-night-28827841/) |
