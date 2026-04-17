import { State } from './state.js';
import { DB } from './db.js';
import { UI } from './ui.js';

let posQuery = '';

State.onChange(() => {
    if(State.currentTab === 'pos') render();
    upC(); 
});

window.setPosQuery = (q) => {
    posQuery = q.toLowerCase();
    render();
};

window.addC = (id) => {
    const p = State.products.find(x => x.id === id);
    if(p) {
        if(p.stock <= 0) {
            UI.showToast('عذراً المنُتج نفد من المخزن', 'error');
            return;
        }
        State.addToCart({ id: p.id, name: p.name, price: p.price, cost: p.cost, q: 1, type: 'product', stock: p.stock });
        UI.showToast('تمت الإضافة للسلة', 'success');
    }
};

window.openCart = () => {
    document.getElementById('cart-box').classList.remove('hidden');
};

window.closeCart = () => {
    document.getElementById('cart-box').classList.add('hidden');
};

// legacy compatibility
window.showCart = (skipBack = false) => {
    const box = document.getElementById('cart-box');
    if(box.classList.contains('hidden')) {
        box.classList.remove('hidden');
    } else {
        box.classList.add('hidden');
    }
};

window.editQLocal = (idx, delta) => {
    State.updateCartItemQuantity(idx, delta);
};

window.updateCustStatus = () => {
    const input = document.getElementById('checkout-customer');
    const status = document.getElementById('cust-status');
    if(!input || !status) return;
    
    const val = input.value.trim();
    if(!val || val === "زبون عام") {
        status.innerHTML = '';
        return;
    }
    
    const exists = State.customers.find(c => c.name === val);
    if(!exists) {
        status.innerHTML = '<span class="text-neon-red font-black animate-pulse">[ زبون جديد ]</span>';
    } else {
        status.innerHTML = '<span class="text-neon-green font-black">[ زبون مسجل ✅ ]</span>';
    }
};

window.doCheckout = async () => {
    if(State.cart.length === 0) return;
    
    const custInput = document.getElementById('checkout-customer')?.value?.trim();
    if(!custInput) {
        UI.showToast("يرجى إدخال اسم الزبون أولاً", "error");
        return;
    }
    
    const existingCust = State.customers.find(c => c.name === custInput);
    if (!existingCust && custInput !== "زبون عام") {
        UI.showToast("هذا زبون غير مسجل، يرجى ملئ بياناته", "info");
        showQuickRegisterModal(custInput);
        return;
    }

    const paidStr = document.getElementById('checkout-paid')?.value;
    const paid = paidStr === '' ? undefined : Number(paidStr);
    processCheckout(custInput, document.getElementById('checkout-phone')?.value || "", paid);
};

window.showQuickRegisterModal = (initialName) => {
    // FORCE z-index dynamically to bypass ANY CSS cache
    const bg = document.getElementById('modal-bg');
    if (bg) bg.style.setProperty('z-index', '99999', 'important');
    const cBox = document.getElementById('cart-box');
    if (cBox) cBox.style.setProperty('z-index', '88888', 'important');

    const html = `
        <div class="flex justify-between items-center mb-6">
            <button onclick="closeModal()" class="text-gray-600 text-[10px] font-bold">إلغاء</button>
            <h3 class="font-black text-xl text-center flex-1 pr-6">الزبون غير مسجل</h3>
        </div>
        <p class="text-xs text-gray-400 text-center mb-4 leading-relaxed">يبدو أن <strong>${initialName}</strong> زبون جديد، يرجى حفظ بياناته أولاً ليتم إرفاقه بالفاتورة وإدارة ديونه.</p>
        <div class="space-y-4">
            <input id="qr-name" placeholder="الاسم الكامل" value="${initialName}" class="w-full h-14 bg-black rounded-2xl px-5 border border-gray-800 outline-none focus:border-neon-blue font-bold">
            <input id="qr-phone" type="tel" placeholder="رقم الهاتف (اختياري)" class="w-full h-14 bg-black rounded-2xl px-5 border border-gray-800 outline-none focus:border-neon-blue">
            <button onclick="saveQuickRegister()" class="w-full h-16 bg-neon-blue rounded-[1.8rem] font-black shadow-lg shadow-neon-blue/20 mt-4">حفظ الزبون ومتابعة الدفع</button>
        </div>
    `;
    UI.showModal(html);
};

window.saveQuickRegister = async () => {
    const data = { 
        name: document.getElementById('qr-name').value.trim(), 
        phone: document.getElementById('qr-phone').value.trim(), 
        type: 'عادي', 
        note: '', 
        is_deleted: false,
        created_at: firebase.firestore.FieldValue.serverTimestamp()
    };

    if(!data.name) return UI.showToast("اسم الزبون ضروري", "error");

    UI.showLoading();
    await DB.add('c', data);
    UI.hideLoading();
    UI.showToast("تم الحفظ، جاري تأكيد الدفع...", "success");
    UI.closeModal(true);
    
    // Resume Checkout
    document.getElementById('checkout-customer').value = data.name;
    const paidStr = document.getElementById('checkout-paid')?.value;
    const paid = paidStr === '' ? undefined : Number(paidStr);
    processCheckout(data.name, data.phone, paid);
};

window.processCheckout = async (cust, phone, paidAmount) => {
    try {
        const total = State.cart.reduce((a,c)=>a+(c.price*c.q), 0);
        const profit = State.cart.reduce((a,c)=>a+((c.price - (c.cost||0))*c.q), 0);
        const paid = paidAmount === undefined ? total : paidAmount;
        
        UI.showLoading();
        
        const txData = { 
            items: State.cart.map(i=>`${i.name}(${i.q})`), 
            total, profit, 
            customer: cust, phone, paid, 
            date: firebase.firestore.FieldValue.serverTimestamp(), 
            is_deleted:false 
        };
        
        const success = await DB.add('t', txData);
        
        if(success) {
            for(const i of State.cart) {
                if(i.type==='product') {
                    await DB.update('p', i.id, { stock: parseInt(i.stock) - parseInt(i.q) });
                }
                if(i.type==='service') {
                    await DB.update('r', i.id, { is_deleted: true });
                }
            }
            
            State.clearCart();
            closeCart(); 
            UI.showToast("تم الحفظ في الأرشيف بنجاح! 📦✅", "success");
        }
        UI.hideLoading();
    } catch(err) {
        UI.hideLoading();
        alert("حدث خطأ تقني أثناء الدفع: " + err.message);
        console.error(err);
    }
};

function upC() {
    const cartQ = document.getElementById('cart-q');
    const fab = document.getElementById('cart-fab');
    if(!cartQ || !fab) return;

    cartQ.textContent = State.cart.length;
    fab.classList.toggle('hidden', State.cart.length === 0);

    const lBox = document.getElementById('cart-box-inner');
    if(!lBox) return;

    const itemsHtml = State.cart.map((c, i)=>`
        <div class="flex justify-between items-center p-4 bg-gray-900 border border-gray-800 rounded-3xl mb-4">
            <div class="text-[11px] font-bold truncate flex-1 leading-tight">${c.name}</div>
            <div class="flex items-center gap-4">
                <div class="text-xs text-neon-blue font-black">${c.price * c.q} DA</div>
                <div class="flex items-center gap-2 bg-black/50 border border-gray-800 rounded-2xl p-1.5">
                    <button onclick="editQLocal(${i}, -1)" class="w-8 h-8 flex items-center justify-center text-neon-red bg-white/5 rounded-xl font-black text-lg">-</button>
                    <span class="text-xs font-mono font-bold w-4 text-center">${c.q}</span>
                    <button onclick="editQLocal(${i}, 1)" class="w-8 h-8 flex items-center justify-center text-neon-green bg-white/5 rounded-xl font-black text-lg">+</button>
                </div>
            </div>
        </div>
    `).join('') || '<div class="text-center text-gray-500 py-10 text-xs">السلة فارغة</div>';

    const t = State.cart.reduce((a,c)=>a+(c.price*c.q), 0);

    const svc = State.cart.find(i => i.type === 'service' && i.customer);
    const existingCustUser = document.getElementById('checkout-customer')?.value;
    const defaultCust = svc ? svc.customer : (existingCustUser || "");
    const defaultPhone = svc ? svc.phone : "";

    lBox.innerHTML = `
        <div class="flex justify-between items-center mb-6"><span class="font-black text-xl">الفاتورة النهائية</span><button onclick="closeCart()" class="w-10 h-10 rounded-full bg-gray-900 text-xl font-black">×</button></div>
        <div class="flex-1 overflow-y-auto custom-scroll mb-6">${itemsHtml}</div>
        <div class="space-y-4 mb-6 bg-gray-900/40 p-5 rounded-3xl border border-gray-800">
            <div class="flex justify-between items-center"><span class="text-xs text-gray-500 font-bold uppercase">الزبون: <span class="text-neon-red">*</span></span>
                <div class="flex flex-col items-end gap-1">
                    <div class="flex items-center gap-2">
                        <button onclick="showQuickRegisterModal(document.getElementById('checkout-customer').value)" class="w-8 h-8 rounded-xl bg-neon-blue/10 text-neon-blue flex items-center justify-center border border-neon-blue/20 active:scale-95 transition-transform" title="إضافة زبون جديد"><i class="fa-solid fa-user-plus text-[10px]"></i></button>
                        <input id="checkout-customer" oninput="updateCustStatus()" placeholder="ابحث أو اكتب اسم الزبون..." value="${defaultCust}" list="cust-datalist" class="bg-transparent border-b border-gray-800 text-xs w-32 outline-none text-left focus:border-neon-blue font-bold text-white placeholder-gray-600">
                    </div>
                    <div id="cust-status" class="text-[8px]"></div>
                </div>
            </div>
            <input id="checkout-phone" value="${defaultPhone}" type="hidden">
            <div class="flex justify-between items-center"><span class="text-xs text-gray-500 font-bold uppercase">المدفوع:</span>
                <input id="checkout-paid" type="number" placeholder="DA" value="${t}" class="bg-transparent border-b border-gray-800 text-xs w-24 outline-none text-left font-black text-neon-green">
            </div>
        </div>
        <div class="flex justify-between font-black text-2xl mb-6"><span>الإجمالي</span><span class="text-neon-blue">${t.toLocaleString()} DA</span></div>
        <button onclick="doCheckout()" class="h-16 bg-neon-blue text-white font-black rounded-[1.8rem] active:scale-95 transition-all shadow-lg shadow-neon-blue/20">تأكيد العملية والأرشفة 📦</button>
        <datalist id="cust-datalist">${State.customers.map(c=>`<option value="${c.name}">${c.phone}</option>`).join('')}</datalist>
    `;
}

function render() {
    const el = document.getElementById('pos');
    if (!el) return;
    
    let filtered = State.products;
    if(posQuery) {
        filtered = filtered.filter(p => p.name.toLowerCase().includes(posQuery) || (p.category && p.category.includes(posQuery)));
    }

    const grid = filtered.map(p=>`
        <div onclick="addC('${p.id}')" class="bg-gray-900 border ${p.stock <= 0 ? 'border-neon-red/50 opacity-50' : 'border-gray-800'} rounded-[2.5rem] overflow-hidden active:scale-95 transition-all relative cursor-pointer">
            ${p.stock <= 0 ? '<div class="absolute inset-0 bg-red-900/30 flex items-center justify-center z-10 font-bold text-[10px]">نفذ المخزون</div>' : ''}
            <img src="${p.img || 'icons/icon.png'}" class="w-full h-24 object-cover">
            <div class="p-2 text-center text-[10px] font-bold truncate">${p.name}</div>
            <div class="text-neon-blue text-center text-[11px] font-black pb-3">${p.price} DA</div>
        </div>
    `).join('') || '<div class="col-span-2 text-center text-[10px] py-10 opacity-30">لا توجد منتجات</div>';

    el.innerHTML = `
        <div class="space-y-4 pt-2 pb-24">
            <h2 class="text-2xl font-black mb-2">البيع</h2>
            
            <div class="relative mb-4">
                <i class="fa-solid fa-search absolute left-4 top-1/2 -translate-y-1/2 text-gray-600 text-xs"></i>
                <input onkeyup="setPosQuery(this.value)" placeholder="ابحث عن منتج بالاسم لكتابة الفاتورة..." class="w-full h-12 bg-gray-900 rounded-2xl px-10 text-xs outline-none border border-gray-800 focus:border-neon-blue">
            </div>
            <div class="grid grid-cols-2 gap-3">${grid}</div>
        </div>
    `;
}
