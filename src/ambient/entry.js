import '../../scaffolds/ambient/frame.css';
import {mountAmbientShell} from '../../scaffolds/ambient/shell.mjs';

mountAmbientShell({
  mount: document.querySelector('#ambient'),
  allowedParentOrigins: [location.origin, ...__TOWER_PARENT_ORIGINS__],
  startSeconds: __TOWER_AMBIENT_START__,
  loadAdapter: () => import('./adapter.js')
});
