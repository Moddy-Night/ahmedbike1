import { AuthUI } from './auth.js';
import { DB } from './db.js';
import { State } from './state.js';
import { Router } from './router.js';
import { UI } from './ui.js';

// Feature modules
import './dashboard.js';
import './pos.js';
import './inventory.js';
import './workshop.js';
import './customers.js';
import './archive.js';
import './reports.js';
import './settings.js';

document.addEventListener('DOMContentLoaded', () => {
    if ('serviceWorker' in navigator) {
        navigator.serviceWorker.register('./sw.js').then(() => {
            console.log('SW Registered');
        }).catch(err => console.error('SW Error:', err));
    }

    Router.init();
    
    AuthUI.init((uid) => {
        DB.init(uid);
        Router.navigate('dashboard', true);
    });
});
