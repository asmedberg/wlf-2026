# Pixel Drift

An interactive, location-based art installation web experience presented by For Good & Company. Visitors at the physical installation in Portland, OR use their phones to participate in two real-time experiences powered by TouchDesigner.

Built with Next.js 16, React 19, Socket.io, and Tailwind CSS 4.

## Experiences

### AI Experience (`/ai`)

A multi-step creative flow where users answer three prompts (environment, tone, and style), enter their name, and join a real-time queue. Submissions are sent to TouchDesigner for visual rendering. Users see their queue position and estimated wait time via live Socket.io updates.

### Instant Experience (`/instant`)

A grid of 10 interactive objects connected to TouchDesigner. Users tap an available object to trigger it instantly. Object availability updates in real-time as TouchDesigner reports status changes.

## Architecture

```
Browser (React) <--Socket.io--> Node.js Server <--Socket.io--> TouchDesigner
```

The custom Node.js server (`server.js`) serves the Next.js frontend and manages all real-time communication via Socket.io. It maintains submission queues, object state, and logs analytics events.

Key server responsibilities:

- Submission queue with position tracking and estimated wait times
- Object availability state (10 objects, each tracked independently)
- TouchDesigner connection management and event relay
- Profanity filtering on name submissions
- Analytics logging (JSON Lines format to `analytics/analytics.json`)
- 30-second timeout for incomplete submissions

## Getting Started

### Prerequisites

- Node.js 24+
- npm

### Development

```bash
npm install
npm run dev
```

The app runs at [http://localhost:3000](http://localhost:3000).

### Production (Docker)

```bash
docker compose up --build
```

The Docker build accepts `NEXT_PUBLIC_SOCKET_URL` as a build argument to configure the Socket.io connection URL.

### Other Commands

```bash
npm run build    # Build for production
npm start        # Start production server
npm run lint     # Run ESLint
npm test         # Run tests (Vitest)
```

## Environment Variables

| Variable                 | Default                 | Description                                      |
| ------------------------ | ----------------------- | ------------------------------------------------ |
| `NEXT_PUBLIC_SOCKET_URL` | `http://localhost:3000` | Socket.io server URL (used by client and server) |
| `HOST_PORT`              | `3000`                  | Server port                                      |
| `NODE_ENV`               | `development`           | Set to `production` for production builds        |

## Location Gating

The app uses the browser Geolocation API to verify visitors are within 0.5 km of the installation site in Portland, OR. Users outside the radius see a message indicating the experience is location-restricted.
