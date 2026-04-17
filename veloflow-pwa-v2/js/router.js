import { State } from './state.js';
import { UI } from './ui.js';

export const Router = {
    init() {
        window.onpopstate = (e) => {
            if(!document.getElementById('modal-bg').classList.contains('hidden')) {
                UI.closeModal(true);
            } else if(e.state && e.state.tab) {
                this.navigate(e.state.tab, true);
            }
        };
    },

    navigate(id, skipPush = false) {
        State.currentTab = id;
        document.querySelectorAll('.tab-page').forEach(p => p.classList.toggle('active', p.id === id));
        document.querySelectorAll('.nav-item').forEach(n => n.classList.toggle('active', n.dataset.t === id));
        if(!skipPush) history.pushState({ tab: id }, '', '#' + id);
        State.notify();
    }
};

window.tab = (id) => Router.navigate(id);
