import { State } from './state.js';
import { UI } from './ui.js';
import { DB } from './db.js';

let arcQuery = '';

State.onChange(() => {
    if(State.currentTab === 'archive') render();
});

window.setArcQuery = (q) => {
    arcQuery = q.toLowerCase();
    render();
};

window.showTxDetail = (id) => {
    const t = State.tx.find(x => x.id === id);
    if (!t) return;
    
    // Calculate debt details
    const debt = t.total - (t.paid || t.total);

    const html = `
        <div class="flex justify-between items-center mb-6">
            <button onclick="closeModal()" class="text-gray-500 text-[10px] font-bold">رجوع</button>
            <h3 class="font-black text-xl text-center flex-1 pr-6">وصل الفاتورة</h3>
        </div>
        <div class="space-y-4 mb-6">
            <div class="flex flex-col gap-2 pb-4 border-b border-gray-900 border-dashed">
                <div class="flex justify-between text-xs">
                    <span class="text-gray-500">الزبون:</span><span class="font-bold">${t.customer || 'غير محدد'}</span>
                </div>
                <div class="flex justify-between text-xs">
                    <span class="text-gray-500">التاريخ:</span><span class="font-bold">${new Date(t.date?.seconds*1000).toLocaleString('ar-DZ')}</span>
                </div>
            </div>
            
            <div class="space-y-3 py-2 bg-black/20 rounded-xl px-2">
                ${(t.items||[]).map(it => `<div class="text-[11px] text-gray-300 flex justify-between border-b mx-2 pb-2 border-white/5 last:border-0">• ${it}</div>`).join('')}
            </div>
            
            <div class="bg-gray-900 p-5 rounded-[2rem] flex flex-col gap-3">
                <div class="flex justify-between font-bold text-xs">
                    <span class="text-gray-400">الإجمالي:</span><span>${t.total} DA</span>
                </div>
                ${debt > 0 ? `
                <div class="flex justify-between font-bold text-xs text-neon-green">
                    <span>المدفوع:</span><span>${t.paid} DA</span>
                </div>
                <div class="flex justify-between font-bold text-xs text-neon-red">
                    <span>الباقي (دين):</span><span class="shadow-glow px-2 rounded line-through decoration-white/30 decoration-2">${debt} DA</span>
                </div>` : ''}
                
                <div class="flex justify-between font-black text-lg pt-3 border-t border-gray-800">
                     <span>النهائي:</span><span class="text-neon-blue">${t.total} DA</span>
                </div>
            </div>
        </div>
        
        <div class="flex gap-2">
            ${debt > 0 ? `<button onclick="markAsPaid('${t.id}')" class="flex-1 h-12 bg-neon-green text-black rounded-2xl font-bold text-xs shadow-lg shadow-neon-green/20">تأكيد سداد الدين</button>` : ''}
            <button onclick="showTxEditModal('${t.id}')" class="${debt > 0 ? 'w-12 mx-2' : 'flex-1'} h-12 bg-gray-800 text-white rounded-2xl flex items-center justify-center font-bold text-xs">تعديل</button>
            <button onclick="softDeleteTx('${t.id}')" class="w-12 h-12 bg-neon-red/10 text-neon-red rounded-2xl flex items-center justify-center border border-neon-red/20"><i class="fa-solid fa-trash"></i></button>
        </div>
    `;
    UI.showModal(html);
};

window.showTxEditModal = (id) => {
    const t = State.tx.find(x => x.id === id);
    if (!t) return;
    
    const html = `
        <div class="flex justify-between items-center mb-6">
            <button onclick="closeModal()" class="text-gray-600 text-[10px] font-bold">إلغاء</button>
            <h3 class="font-black text-xl text-center flex-1 pr-6">تعديل الفاتورة</h3>
        </div>
        <div class="space-y-4">
            <div>
                <label class="text-[9px] text-gray-500 mb-1 block px-2">اسم الزبون</label>
                <input id="tx-edit-cust" value="${t.customer || ''}" list="edit-cust-list" class="w-full h-14 bg-black rounded-2xl px-5 border border-gray-800 outline-none focus:border-neon-blue text-sm font-bold">
            </div>
            
            <div class="bg-gray-900/50 p-4 rounded-2xl border border-gray-800 mb-2">
                <div class="flex justify-between text-xs mb-2">
                    <span class="text-gray-400">قيمة الفاتورة الإجمالية:</span>
                    <span class="font-bold">${t.total} DA</span>
                </div>
            </div>

            <div>
                <label class="text-[9px] text-gray-500 mb-1 block px-2">تعديل المبلغ المدفوع (لإصلاح خطأ بشري)</label>
                <input type="number" id="tx-edit-paid" value="${t.paid !== undefined ? t.paid : t.total}" class="w-full h-14 bg-black rounded-2xl px-5 border border-gray-800 outline-none focus:border-neon-blue text-neon-green font-black">
            </div>

            <button onclick="saveTxEdit('${t.id}')" class="w-full h-16 bg-neon-blue rounded-[1.8rem] font-black shadow-lg shadow-neon-blue/20 mt-4">حفظ التعديل ✅</button>
            <datalist id="edit-cust-list">${State.customers.map(c=>`<option value="${c.name}">${c.phone}</option>`).join('')}</datalist>
        </div>
    `;
    UI.showModal(html);
};

window.saveTxEdit = async (id) => {
    const c = document.getElementById('tx-edit-cust').value;
    const p = Number(document.getElementById('tx-edit-paid').value) || 0;
    
    UI.showLoading();
    await DB.update('t', id, { customer: c, paid: p });
    UI.hideLoading();
    UI.showToast("تم تحديث الفاتورة", "success");
    UI.closeModal();
};

window.markAsPaid = async (id) => {
    const t = State.tx.find(x => x.id === id);
    if(t && confirm(`هل أنت متأكد من سداد ديون هذه الفاتورة؟ (${t.total - (t.paid||t.total)} DA)`)) {
        UI.showLoading();
        await DB.update('t', id, { paid: t.total });
        UI.hideLoading();
        UI.showToast('تم سداد الفاتورة بالكامل', 'success');
        UI.closeModal();
    }
};

window.softDeleteTx = async (id) => {
    if(confirm('هل حقاً تريد حذف الفاتورة من الأرشيف نهائياً؟ لا يمكن التراجع عن هذا.')) {
        UI.showLoading();
        await DB.softDelete('t', id);
        UI.hideLoading();
        UI.showToast('تم حذف الفاتورة', 'success');
        UI.closeModal();
    }
};

function render() {
    const el = document.getElementById('archive');
    if (!el) return;

    let filtered = State.tx;
    if(arcQuery) {
        filtered = filtered.filter(t => (t.customer||'').toLowerCase().includes(arcQuery) || (t.items||[]).join(' ').toLowerCase().includes(arcQuery));
    }

    const html = filtered.map(t => {
        const debt = t.total - (t.paid || t.total);
        return `
        <div onclick="showTxDetail('${t.id}')" class="premium-card p-4 rounded-3xl flex justify-between items-center cursor-pointer active:scale-95 transition-transform relative overflow-hidden">
            ${debt > 0 ? `<div class="absolute top-0 right-0 bg-neon-red text-white text-[8px] font-black px-2 py-0.5 rounded-bl-lg">مِديونية</div>` : ''}
            <div class="flex-1 pr-1 border-l border-gray-800 pl-4 py-1">
                <div class="font-bold text-sm mb-1">${t.customer || 'بدون اسم'}</div>
                <div class="text-[9px] text-gray-500 truncate w-32 md:w-56 mb-1">${(t.items||[]).join(', ')}</div>
                <div class="text-[8px] text-gray-600 flex items-center gap-1"><i class="fa-regular fa-clock"></i> ${new Date(t.date?.seconds*1000).toLocaleString('ar-DZ')}</div>
            </div>
            <div class="text-left">
                <div class="text-neon-blue font-black font-mono tracking-widest text-sm">${t.total} DA</div>
                ${debt > 0 ? `<div class="text-[9px] text-neon-red font-bold mt-1 bg-red-900/10 inline-block px-1.5 rounded">باقي: ${debt}</div>` : ''}
            </div>
        </div>
        `;
    }).join('') || '<p class="text-center text-[10px] text-gray-700 py-10 opacity-50 font-bold">لا توجد أي فواتير مسجلة هنا</p>';

    el.innerHTML = `
        <div class="space-y-4 pt-2">
            <h2 class="text-2xl font-black mb-2">الأرشيف</h2>
            <div class="relative mb-4">
                <i class="fa-solid fa-search absolute left-4 top-1/2 -translate-y-1/2 text-gray-600 text-xs"></i>
                <input id="arc-search-input" value="${arcQuery}" onkeyup="setArcQuery(this.value)" placeholder="ابحث باسم الزبون أو منتج..." class="w-full h-12 bg-gray-900 rounded-2xl px-10 text-xs outline-none border border-gray-800 focus:border-neon-blue shadow-inner">
            </div>
            <div class="space-y-3 pb-10">
                ${html}
            </div>
        </div>
    `;
    
    // Ensure input retains focus if it was typed
    const inp = document.getElementById('arc-search-input');
    if(inp && document.activeElement !== inp && arcQuery) {
        // focus manually handled but keeping it simple for now
    }
}
