import './shared/styles/base.css';
import './platform/styles/platform.css';
import { RELEASED } from './games/registry';
import { App } from './platform/App';
import { Drafts } from './platform/services/drafts';
import { ProgressService } from './shared/progress/ProgressService';
import { openAccountStore } from './shared/storage/AccountStore';
import { browserStorage } from './shared/storage/safeStorage';

const progress = new ProgressService(browserStorage(), RELEASED);
if ('claude' in window) progress.connect(openAccountStore());
const drafts = new Drafts(browserStorage('sessionStorage'));
new App(document.getElementById('platform')!, document.getElementById('game')!, progress, drafts).start();
