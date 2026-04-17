import { db } from './config.js';
import { State } from './state.js';
import { UI } from './ui.js';

export const DB = {
    uid: null,
    unsubscribe: [],

    init(userId) {
        this.uid = userId;
        this.sync();
    },

    sync() {
        this.unsubscribe.forEach(unsub => unsub());
        this.unsubscribe = [];

        this.unsubscribe.push(
            db.collection('u').doc(this.uid).collection('p').onSnapshot(s => { 
                const all = s.docs.map(d => ({id: d.id, ...d.data()}));
                State.products = all.filter(p => !p.is_deleted);
                State.notify();
            })
        );
        this.unsubscribe.push(
            db.collection('u').doc(this.uid).collection('t').orderBy('date', 'desc').onSnapshot(s => { 
                const all = s.docs.map(d => ({id: d.id, ...d.data()}));
                State.tx = all.filter(t => !t.is_deleted);
                State.notify();
            })
        );
        this.unsubscribe.push(
            db.collection('u').doc(this.uid).collection('r').orderBy('date', 'desc').onSnapshot(s => { 
                const all = s.docs.map(d => ({id: d.id, ...d.data()}));
                State.repairs = all.filter(r => !r.is_deleted);
                State.notify();
            })
        );
        this.unsubscribe.push(
            db.collection('u').doc(this.uid).collection('c').onSnapshot(s => { 
                const all = s.docs.map(d => ({id: d.id, ...d.data()}));
                State.customers = all.filter(c => !c.is_deleted);
                State.notify();
            })
        );
    },

    async add(colName, data) {
        try {
            await db.collection('u').doc(this.uid).collection(colName).add(data);
            return true;
        } catch(e) {
            UI.showToast('خطأ في الحفظ', 'error');
            return false;
        }
    },

    async update(colName, id, data) {
        try {
            await db.collection('u').doc(this.uid).collection(colName).doc(id).update(data);
            return true;
        } catch(e) {
            UI.showToast('خطأ في التحديث', 'error');
            return false;
        }
    },

    async softDelete(colName, id) {
        return await this.update(colName, id, { is_deleted: true });
    }
};
