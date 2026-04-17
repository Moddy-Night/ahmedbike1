import { State } from './state.js';
import { DB } from './db.js';
import { UI } from './ui.js';

let custQuery = '';
let sortMode = 'name';

State.onChange(() => {
    if(State.currentTab === 'customers') render();
});

window.setCustQuery = (q) => {
    custQuery = q.toLowerCase();
    render();
};

window.setCustSort = (mode) => {
    sortMode = mode;
    render();
};

window.showCustomerModal = (id) => {
    const c = id ? State.customers.find(x => x.id === id) : {name:"", phone:"", note:"", type:"عادي"};
    
    const html = `
        <div class="flex justify-between items-center mb-6">
            <button onclick="closeModal()" class="text-gray-600 text-[10px] font-bold">رجوع</button>
            <h3 class="font-black text-xl text-center flex-1 pr-6">${id?'تعديل':'إضافة'} زبون</h3>
        </div>
        <div class="space-y-4">
            <input id="c-name" placeholder="الاسم الكامل" value="${c.name}" class="w-full h-14 bg-black rounded-2xl px-5 border border-gray-800 outline-none focus:border-neon-blue font-bold">
            <input id="c-phone" type="tel" placeholder="رقم الهاتف" value="${c.phone}" class="w-full h-14 bg-black rounded-2xl px-5 border border-gray-800 outline-none focus:border-neon-blue">
            <select id="c-type" class="w-full h-14 bg-black rounded-2xl px-5 border border-gray-800 outline-none focus:border-neon-blue text-sm appearance-none text-gray-400">
                <option value="عادي" ${c.type==='عادي'?'selected':''}>زبون عادي</option>
                <option value="VIP" ${c.type==='VIP'?'selected':''}>VIP (زبون مميز)</option>
            </select>
            <textarea id="c-note" placeholder="ملاحظات (مقاس دراجة، تفضيلات...)" class="w-full h-24 bg-black rounded-2xl p-4 border border-gray-800 resize-none outline-none focus:border-neon-blue text-sm">${c.note || ''}</textarea>
            <button onclick="saveC('${id||''}')" class="w-full h-16 bg-neon-blue rounded-[1.8rem] font-black shadow-lg shadow-neon-blue/20 mt-4">حفظ بيانات الزبون ✅</button>
        </div>
    `;
    UI.showModal(html);
};

window.saveC = async (id) => {
    const data = { 
        name: document.getElementById('c-name').value, 
        phone: document.getElementById('c-phone').value, 
        type: document.getElementById('c-type').value, 
        note: document.getElementById('c-note').value, 
        is_deleted: false 
    };

    if(!data.name) return UI.showToast("الاسم ضروري", "error");

    UI.showLoading();
    let success = false;
    if(id) {
        success = await DB.update('c', id, data);
    } else {
        data.created_at = firebase.firestore.FieldValue.serverTimestamp();
        success = await DB.add('c', data);
    }
    UI.hideLoading();

    if(success) {
        UI.closeModal();
        UI.showToast("تم حفظ الزبون", "success");
    }
};

window.showCustomerDetail = (id) => {
    const c = State.customers.find(x => x.id === id);
    if (!c) return;
    
    const history = State.tx.filter(t => t.customer === c.name);
    const totalDebt = history.reduce((acc, t) => acc + (t.total - (t.paid || t.total)), 0);
    const totalSpent = history.reduce((acc, t) => acc + t.total, 0); // LTV
    const fullyPaidCount = history.filter(t => (t.paid || t.total) >= t.total).length;
    const debtCount = history.length - fullyPaidCount;
    
    // Sort history by date desc
    history.sort((a,b) => (b.date?.seconds||0) - (a.date?.seconds||0));
    const lastVisit = history.length > 0 && history[0].date ? new Date(history[0].date.seconds*1000).toLocaleDateString('ar-DZ') : 'غير متوفر';

    const histHtml = history.map(t => {
        const debt = t.total - (t.paid || t.total);
        return `
        <div onclick="UI.closeModal(); tab('archive'); setTimeout(()=>window.showTxDetail('${t.id}'), 100);" class="premium-card p-3 rounded-2xl flex justify-between items-center text-[10px] cursor-pointer hover:bg-white/5 transition-colors">
            <div class="flex-1 pr-2">
                <div class="font-bold mb-1">${(t.items || []).join(' + ')}</div>
                <div class="text-[8px] text-gray-500">${t.date ? new Date(t.date.seconds*1000).toLocaleDateString('ar-DZ') : ''}</div>
            </div>
            <div class="text-left border-r border-gray-800 pr-3 flex items-center gap-2">
                <div>
                    <div class="text-neon-blue font-black tracking-wider">${t.total} DA</div>
                    ${debt > 0 ? `<div class="text-neon-red font-bold text-[8px] mt-1 shadow-glow bg-red-900/10 px-1 rounded inline-block">دين: ${debt}</div>` : `<div class="text-neon-green font-bold text-[8px] mt-1 bg-green-900/10 px-1 rounded inline-block">خالص</div>`}
                </div>
                <button onclick="event.stopPropagation(); UI.closeModal(); tab('archive'); setTimeout(()=>window.showTxEditModal('${t.id}'), 100);" class="w-8 h-8 rounded-xl bg-black/40 text-gray-400 flex items-center justify-center active:scale-95"><i class="fa-solid fa-pen text-[8px]"></i></button>
            </div>
        </div>`;
    }).join('') || '<p class="text-center text-[9px] text-gray-700 py-4">لا توجد عمليات مسجلة</p>';

    // Repairs
    const myRepairs = State.repairs.filter(r => r.name === c.name);
    myRepairs.sort((a,b) => (b.date?.seconds||0) - (a.date?.seconds||0));
    
    const repairsHtml = myRepairs.map(r => `
        <div onclick="UI.closeModal(); tab('workshop'); setTimeout(()=>window.showRepairModal('${r.id}'), 100);" class="bg-gray-900/50 p-3 rounded-2xl border ${r.status==='جاهزة'?'border-neon-green/30': 'border-gray-800'} text-[10px] cursor-pointer hover:bg-white/5 transition-colors mb-2">
            <div class="flex justify-between items-center mb-1">
                <div class="font-bold truncate text-white w-48">${r.issue || 'صيانة عامة'}</div>
                <span class="${r.status==='جاهزة'?'text-neon-green font-bold text-[8px]': r.status==='مسلمة' ? 'text-gray-500' : 'text-neon-orange'}">${r.status}</span>
            </div>
            <div class="flex justify-between items-center mt-2 border-t border-gray-800/50 pt-2">
                <div class="text-[8px] text-gray-500">${r.date ? new Date(r.date.seconds*1000).toLocaleDateString('ar-DZ') : ''}</div>
                <div class="text-neon-blue font-black">${r.cost||0} DA</div>
            </div>
        </div>
    `).join('') || '<p class="text-center text-[9px] text-gray-700 py-4">لا توجد طلبات صيانة</p>';

    const html = `
        <div class="flex justify-between items-center mb-6">
            <button onclick="closeModal()" class="bg-white text-black font-black text-[10px] px-4 py-2 rounded-xl active:scale-95 transition-transform shadow-lg"><i class="fa-solid fa-arrow-right mr-1"></i> رجوع</button>
            <div class="flex gap-2">
                <button onclick="showCustomerModal('${c.id}')" class="w-8 h-8 rounded-full bg-gray-900 text-neon-blue border border-gray-800 flex items-center justify-center active:scale-95"><i class="fa-solid fa-pen text-xs"></i></button>
            </div>
        </div>
        <div class="text-center mb-6 relative">
            ${c.type === 'VIP' ? '<div class="absolute -top-2 left-1/2 -translate-x-1/2 bg-neon-orange text-black text-[9px] font-black px-2 py-0.5 rounded-full shadow-glow">VIP</div>' : ''}
            <div class="font-black text-2xl text-white mt-4">${c.name}</div>
            
            ${c.phone ? `
            <a href="tel:${c.phone}" class="inline-flex items-center gap-2 bg-gray-900 border border-gray-800 px-4 py-2 rounded-full mt-2 active:scale-95 transition-transform shadow-lg">
                <i class="fa-solid fa-phone text-neon-green text-[10px]"></i>
                <span class="text-xs text-white font-bold tracking-widest">${c.phone}</span>
            </a>` : `<div class="text-xs text-gray-500 font-bold mt-2">لا يوجد هاتف</div>`}
            
            <div class="mt-4 grid grid-cols-2 gap-2">
                <div class="bg-gray-900 border border-gray-800 rounded-2xl p-3">
                    <div class="text-[8px] text-gray-500 uppercase font-bold mb-1">المشتريات الكلية</div>
                    <div class="text-sm font-black text-white">${totalSpent.toLocaleString()}</div>
                </div>
                <div class="bg-gray-900 border border-gray-800 rounded-2xl p-3">
                    <div class="text-[8px] text-gray-500 uppercase font-bold mb-1">الديون المستحقة</div>
                    <div class="text-sm font-black text-neon-red">${totalDebt.toLocaleString()}</div>
                </div>
                <div class="bg-gray-900 border border-gray-800 rounded-2xl p-3">
                    <div class="text-[8px] text-gray-500 uppercase font-bold mb-1">نسبة التسديد للفواتير</div>
                    <div class="flex justify-center gap-1 text-[10px] font-black mt-1">
                        <span class="text-neon-green bg-neon-green/10 px-1 rounded" title="مدفوعة">✔️ ${fullyPaidCount}</span> 
                        <span class="text-neon-red bg-neon-red/10 px-1 rounded" title="بها دين">❌ ${debtCount}</span>
                    </div>
                </div>
                <div class="bg-gray-900 border border-gray-800 rounded-2xl p-3">
                    <div class="text-[8px] text-gray-500 uppercase font-bold mb-1">آخر زيارة مسجلة</div>
                    <div class="text-[10px] font-black text-white mt-1 w-full truncate">${lastVisit}</div>
                </div>
            </div>

            ${c.note ? `<div class="text-[10px] text-gray-300 mt-4 leading-relaxed px-4 bg-gray-900/40 p-4 border border-white/5 text-right rounded-2xl whitespace-pre-wrap">${c.note}</div>` : ''}
        </div>
        
        <div class="space-y-4 pb-4">
            <div>
                <h4 class="font-bold text-[10px] mb-3 text-gray-500 border-b border-gray-800 pb-2">سجل المعاملات السابقة (المبيعات)</h4>
                <div class="space-y-2 max-h-48 overflow-y-auto custom-scroll pr-1">
                    ${histHtml}
                </div>
            </div>
            
            <div>
                <h4 class="font-bold text-[10px] mb-3 text-neon-orange border-b border-gray-800 pb-2">سجل الصيانات والورشة</h4>
                <div class="space-y-2 max-h-48 overflow-y-auto custom-scroll pr-1">
                    ${repairsHtml}
                </div>
            </div>
        </div>
    `;
    UI.showModal(html);
};

window.softDeleteCust = async (id) => {
    if(confirm("هل أنت متأكد من حذف هذا الزبون نهائياً؟")) {
        UI.showLoading();
        await DB.softDelete('c', id);
        UI.hideLoading();
        UI.showToast('تم الحذف', 'success');
    }
};

function render() {
    const el = document.getElementById('customers');
    if (!el) return;

    let filtered = State.customers;
    if(custQuery) {
        filtered = filtered.filter(c => c.name.toLowerCase().includes(custQuery) || (c.phone && c.phone.includes(custQuery)));
    }
    
    filtered.sort((a,b) => {
        if(sortMode === 'debt') {
            const hA = State.tx.filter(t => t.customer === a.name);
            const dA = hA.reduce((acc, t) => acc + (t.total - (t.paid || t.total)), 0);
            
            const hB = State.tx.filter(t => t.customer === b.name);
            const dB = hB.reduce((acc, t) => acc + (t.total - (t.paid || t.total)), 0);
            
            if (dA !== dB) return dB - dA;
        } else if (sortMode === 'count') {
            const hA = State.tx.filter(t => t.customer === a.name).length;
            const hB = State.tx.filter(t => t.customer === b.name).length;
            if (hA !== hB) return hB - hA;
        }

        if(a.type === 'VIP' && b.type !== 'VIP') return -1;
        if(b.type === 'VIP' && a.type !== 'VIP') return 1;
        return a.name.localeCompare(b.name, 'ar');
    });

    const html = filtered.map(c => {
        const history = State.tx.filter(t => t.customer === c.name);
        const debt = history.reduce((acc, t) => acc + (t.total - (t.paid || t.total)), 0);

        return `
        <div onclick="showCustomerDetail('${c.id}')" class="premium-card p-4 rounded-3xl flex justify-between items-center cursor-pointer active:scale-95 transition-transform relative overflow-hidden">
            ${c.type === 'VIP' ? `<div class="absolute top-0 right-0 bg-neon-orange text-black font-black text-[8px] px-2 py-0.5 rounded-bl-lg">VIP</div>` : ''}
            <div class="flex items-center gap-4">
                <div class="w-12 h-12 rounded-full bg-gray-900 border ${debt > 0 ? 'border-neon-red text-neon-red' : 'border-gray-800 text-neon-blue'} flex items-center justify-center font-black text-lg">
                    ${c.name.charAt(0)}
                </div>
                <div>
                    <div class="font-bold text-sm mb-0.5">${c.name}</div>
                    <div class="flex gap-2 items-center">
                    <div class="flex gap-2 items-center mt-1">
                        <span class="text-[9px] text-gray-500"><i class="fa-solid fa-basket-shopping text-[8px] mx-1"></i>${history.length} زيارات</span>
                        ${debt > 0 ? `<span class="bg-neon-red/10 border border-neon-red/20 text-neon-red text-[8px] px-1.5 py-0.5 rounded-full font-bold">دين: ${debt}</span>` : ''}
                    </div>
                </div>
            </div>
            <div class="flex gap-1">
                 <button onclick="event.stopPropagation(); showCustomerModal('${c.id}')" class="w-8 h-8 flex items-center justify-center bg-black/40 rounded-xl text-gray-400 active:text-white"><i class="fa-solid fa-pen text-[10px]"></i></button>
                 <button onclick="event.stopPropagation(); softDeleteCust('${c.id}')" class="w-8 h-8 flex items-center justify-center bg-black/40 rounded-xl text-neon-red/50 active:text-neon-red"><i class="fa-solid fa-trash-can text-[10px]"></i></button>
            </div>
        </div>
        `;
    }).join('') || '<p class="text-center text-[10px] text-gray-700 py-10 opacity-50 font-bold">قائمة الزبائن فارغة</p>';

    el.innerHTML = `
        <div class="space-y-4 pt-2">
            <div class="flex justify-between items-center mb-2 border-b border-gray-800 pb-4">
                <h2 class="text-2xl font-black">الزبائن</h2>
                <div class="flex gap-2">
                    <button onclick="tab('dashboard')" class="bg-white text-black font-black text-[10px] px-4 py-2 rounded-xl active:scale-95 transition-transform shadow-lg"><i class="fa-solid fa-arrow-right mr-1"></i> رجوع</button>
                    <button onclick="showCustomerModal()" class="w-10 h-10 rounded-xl bg-neon-blue/10 text-neon-blue flex items-center justify-center border border-neon-blue/20 active:scale-95 transition-transform"><i class="fa-solid fa-user-plus text-sm"></i></button>
                </div>
            </div>
            
            <div class="flex gap-2 mb-2 overflow-x-auto custom-scroll pb-2">
                <button onclick="setCustSort('name')" class="px-4 py-2 rounded-xl text-[10px] font-bold whitespace-nowrap transition-all ${sortMode === 'name' ? 'bg-neon-blue text-white shadow-glow border-neon-blue' : 'bg-gray-900 text-gray-400 border-gray-800'} border">الاسم / VIP</button>
                <button onclick="setCustSort('debt')" class="px-4 py-2 rounded-xl text-[10px] font-bold whitespace-nowrap transition-all ${sortMode === 'debt' ? 'bg-neon-red text-white shadow-glow border-neon-red' : 'bg-gray-900 text-gray-400 border-gray-800'} border">الأكثر ديوناً</button>
                <button onclick="setCustSort('count')" class="px-4 py-2 rounded-xl text-[10px] font-bold whitespace-nowrap transition-all ${sortMode === 'count' ? 'bg-neon-green text-white shadow-glow border-neon-green' : 'bg-gray-900 text-gray-400 border-gray-800'} border">المبيعات المتكررة</button>
            </div>
            
            <div class="relative mb-4">
                <i class="fa-solid fa-search absolute left-4 top-1/2 -translate-y-1/2 text-gray-600 text-xs"></i>
                <input onkeyup="setCustQuery(this.value)" placeholder="ابحث باسم الزبون أو الهاتف..." class="w-full h-12 bg-gray-900 rounded-2xl px-10 text-xs outline-none border border-gray-800 focus:border-neon-blue">
            </div>
            
            <div class="space-y-3 pb-6">
                ${html}
            </div>
        </div>
    `;
}
