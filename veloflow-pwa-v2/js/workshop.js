import { State } from './state.js';
import { DB } from './db.js';
import { UI } from './ui.js';

let filterStatus = 'الكل';

State.onChange(() => {
    if(State.currentTab === 'workshop') render();
});

window.setWorkshopFilter = (status) => {
    if(status === filterStatus) filterStatus = 'الكل';
    else filterStatus = status;
    render();
};

window.addToCartFromRepair = (id) => {
    const r = State.repairs.find(x => x.id === id);
    if(r) {
        State.addToCart({ id: r.id, name: `صيانة: ${r.name}`, price: r.cost, cost: 0, q: 1, type: 'service', customer: r.name, phone: r.phone });
        UI.showToast('تم نقل الخدمة إلى الفاتورة', 'success');
        tab('pos');
        showCart();
    }
};

window.autoFillWsPhone = (name) => {
    const c = State.customers.find(x => x.name === name);
    if(c && c.phone) document.getElementById('rp').value = c.phone;
};

window.showRepairModal = (id) => {
    const r = id ? State.repairs.find(x => x.id === id) : {name:"", phone:"", issue:"", cost:"", priority:"عادي", status:"قيد الانتظار"};
    
    const html = `
        <div class="flex justify-between items-center mb-6">
            <button onclick="closeModal()" class="bg-white text-black font-black text-[10px] px-4 py-2 rounded-xl active:scale-95 transition-transform shadow-lg"><i class="fa-solid fa-arrow-right mr-1"></i> رجوع</button>
            <h3 class="font-black text-xl text-center flex-1 pr-6">صيانة الورشة</h3>
        </div>
        <div class="space-y-4">
            <input id="rn" placeholder="اسم الزبون" value="${r.name}" oninput="autoFillWsPhone(this.value)" list="cust-list-ws" class="w-full h-14 bg-black rounded-2xl px-5 border border-gray-800 focus:border-neon-blue outline-none font-bold">
            <input id="rp" type="tel" placeholder="رقم الهاتف" value="${r.phone}" class="w-full h-14 bg-black rounded-2xl px-5 border border-gray-800 focus:border-neon-blue outline-none">
            
            <div class="grid grid-cols-2 gap-4">
                <select id="rprio" class="w-full h-14 bg-black rounded-2xl px-5 border border-gray-800 outline-none text-sm appearance-none">
                    <option value="عادي" ${r.priority==='عادي'?'selected':''}>أولوية: عادي</option>
                    <option value="عاجل" ${r.priority==='عاجل'?'selected':''}>أولوية: عاجل</option>
                </select>
                <select id="rs" class="w-full h-14 bg-black rounded-2xl px-5 border border-gray-800 outline-none text-sm appearance-none">
                    <option value="قيد الانتظار" ${r.status==='قيد الانتظار'?'selected':''}>قيد الانتظار</option>
                    <option value="جاهزة" ${r.status==='جاهزة'?'selected':''}>جاهزة للتسليم</option>
                    <option value="مسلمة" ${r.status==='مسلمة'?'selected':''}>مسلّمة (أرشيف)</option>
                </select>
            </div>
            
            <textarea id="ri" placeholder="تفاصيل العطل وملاحظات..." class="w-full h-24 bg-black rounded-2xl p-5 border border-gray-800 outline-none resize-none">${r.issue || ''}</textarea>
            
            <div class="px-2 block text-[9px] text-gray-500 mb-1">تكلفة الصيانة وقطع الغيار</div>
            <input id="rc" type="number" placeholder="DA" value="${r.cost}" class="w-full h-14 bg-black rounded-2xl px-5 border border-gray-800 text-neon-blue font-black focus:border-neon-blue outline-none">
            
            <div class="flex gap-3 mt-4">
                ${id ? `<button onclick="deleteR('${id}')" class="w-16 h-16 bg-red-900/30 border border-neon-red/50 text-neon-red rounded-[1.8rem] shadow-lg active:scale-95 transition-all flex items-center justify-center flex-shrink-0"><i class="fa-solid fa-trash text-xl"></i></button>` : ''}
                <button onclick="saveR('${id||''}')" class="flex-1 h-16 bg-neon-green text-black font-black flex items-center justify-center rounded-[1.8rem] shadow-lg shadow-neon-green/20 active:scale-95 transition-all text-lg">حفظ 🛠️</button>
            </div>
            <datalist id="cust-list-ws">${State.customers.map(c=>`<option value="${c.name}">${c.phone}</option>`).join('')}</datalist>
        </div>
    `;
    UI.showModal(html);
};

window.saveR = async (id) => {
    const data = {
        name: document.getElementById('rn').value, 
        phone: document.getElementById('rp').value, 
        priority: document.getElementById('rprio').value, 
        status: document.getElementById('rs').value, 
        issue: document.getElementById('ri').value, 
        cost: Number(document.getElementById('rc').value), 
        is_deleted: false
    };

    if(!data.name) return UI.showToast("اسم الزبون ضروري", "error");

    UI.showLoading();
    let success = false;
    if(id) {
        success = await DB.update('r', id, data);
    } else {
        data.date = firebase.firestore.FieldValue.serverTimestamp();
        success = await DB.add('r', data);
    }
    UI.hideLoading();

    if(success) {
        UI.closeModal();
        UI.showToast("تم الحفظ بنجاح", "success");
    }
};

window.deleteR = async (id) => {
    if(!confirm("هل أنت متأكد من حذف هذا الطلب نهائياً؟")) return;
    UI.showLoading();
    const success = await DB.update('r', id, { is_deleted: true });
    UI.hideLoading();
    if(success) {
        UI.closeModal();
        UI.showToast("تم حذف الطلب بنجاح", "success");
    }
};

function render() {
    const el = document.getElementById('workshop');
    if (!el) return;

    let filtered = State.repairs;
    if(filterStatus !== 'الكل') {
        filtered = filtered.filter(r => r.status === filterStatus);
    }

    const html = filtered.map(r => `
        <div class="premium-card p-4 rounded-3xl border-r-4 ${r.status==='جاهزة'?'border-neon-green': r.status==='مسلمة' ? 'border-gray-600' : (r.priority==='عاجل'?'border-neon-red':'border-neon-orange')} relative">
            <div class="flex justify-between items-start mb-2">
                <span class="font-bold text-sm truncate max-w-[150px]">${r.name}</span>
                ${r.status === 'جاهزة' ? `<button onclick="addToCartFromRepair('${r.id}')" class="bg-neon-blue/10 text-neon-blue text-[8px] px-2 py-1 rounded-lg border border-neon-blue/10 font-bold active:scale-95">فاتورة 📑</button>` : ''}
            </div>
            
            <div class="flex gap-2 items-center text-[8px] text-gray-500 mb-2">
                <span class="bg-gray-900 px-2 py-1 rounded font-bold">${r.priority === 'عاجل' ? '<span class="text-neon-red font-black">عاجل</span>' : 'عادي'}</span>
                <span>${r.phone || 'لا يوجد هاتف'}</span>
            </div>

            <div class="text-[10px] text-gray-400 mb-3 bg-black/30 p-3 rounded-2xl leading-relaxed">${r.issue || 'لا توجد تفاصيل'}</div>
            
            <div class="flex justify-between font-black text-xs items-center border-t border-gray-800/50 pt-3">
                <span class="${r.status==='جاهزة'?'text-neon-green': r.status==='مسلمة' ? 'text-gray-500' : 'text-neon-orange'}">${r.status}</span>
                <div class="flex items-center gap-3">
                    <span class="text-neon-blue font-bold tracking-wider">${r.cost} DA</span>
                    <button onclick="showRepairModal('${r.id}')" class="text-gray-500 active:scale-90 bg-gray-900 w-8 h-8 rounded-full flex items-center justify-center"><i class="fa-solid fa-pen"></i></button>
                </div>
            </div>
        </div>
    `).join('') || '<p class="text-center text-[10px] py-10 opacity-30 font-bold">كل شيء هادئ في الورشة 🛠️</p>';

    el.innerHTML = `
        <div class="space-y-4 pt-2">
            <h2 class="text-2xl font-black mb-2">الورشة</h2>
            
            <div class="flex gap-2 overflow-x-auto custom-scroll pb-2 mb-2">
                ${['قيد الانتظار', 'جاهزة', 'مسلمة', 'عاجل'].map(s => `
                    <button onclick="setWorkshopFilter('${s}')" class="px-4 py-2 rounded-2xl text-[10px] font-bold whitespace-nowrap border ${filterStatus===s ? 'bg-neon-blue text-white border-neon-blue shadow-glow' : 'bg-gray-900 border-gray-800 text-gray-400'} transition-all">${s}</button>
                `).join('')}
            </div>

            <div class="space-y-3 pb-20">
                ${html}
            </div>
            <button onclick="showRepairModal()" class="fixed bottom-24 right-5 w-14 h-14 bg-neon-green text-black rounded-[1.5rem] shadow-xl shadow-neon-green/20 z-20 flex items-center justify-center hover:scale-105 active:scale-95 transition-transform"><i class="fa-solid fa-plus text-xl"></i></button>
        </div>
    `;
}
