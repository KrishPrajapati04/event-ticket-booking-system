# Eventra frontend

React with JavaScript, Vite, Tailwind CSS v4, and React Router. Use Node.js 22.13 or newer in the Node 22 release line, Node.js 24, or Node.js 26 or newer. The foundation was checked on Node.js 22.17.1.

```sh
npm ci
npm run dev
```

Configure `VITE_API_BASE_URL` in a local `.env` using `.env.example` as a guide. It defaults to `http://localhost:5000/api`, matching the backend route prefix. Vite environment variables are public browser configuration; never store secrets in them. Restart the dev server after changing environment variables. The shell does not make API requests yet.

```sh
npm run build
npm run preview
npm run lint
npm test
npm run test:watch
```

- `src/app/`: application routes and entry-level tests.
- `src/components/`: shared layout and reusable UI.
- `src/features/`: feature pages and their future components and tests.
- `src/config/`: public runtime configuration.
- `src/styles/`: shared design tokens and responsive base styles.
- `src/test/`: Testing Library setup and cleanup.

Vitest uses jsdom and jest-dom. Follow Red-Green-Refactor for each new behavior. The initial shell tests do not connect to the backend or a database.

jsdom 26 is selected for Node.js 22.17.1 compatibility. ESLint 9 is used because the registry returned a missing dependency tarball for ESLint 10 during setup; ESLint 9 emits a support deprecation notice on installation. The installed versions passed lint, tests, and the production build.

Inter and Manrope variable fonts are bundled locally through Fontsource; their packages include the SIL Open Font License. No remote imagery is used in this foundation. Event imagery and API features will be introduced in subsequent tasks.
