import {mountAmbientShell} from './shell.mjs';

// LOCAL SCAFFOLD ONLY. Same-origin demo plus the reserved cross-origin test host.
// Final release MUST replace this list with verified Nemi/Webflow parent origins.
const allowedParentOrigins = [location.origin, 'https://nemi-ambient-scaffold.example.invalid'];
mountAmbientShell({
  mount: document.querySelector('#ambient'),
  allowedParentOrigins,
  startSeconds: 0, // Internal only; final t=0 / t=15 selection remains open.
  loadAdapter: () => import('./stub-adapter.mjs')
});
