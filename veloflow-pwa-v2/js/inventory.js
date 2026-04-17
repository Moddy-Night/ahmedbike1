import { State } from './state.js';
import { DB } from './db.js';
import { UI } from './ui.js';

let invQuery = '';
let tempImg = '';
let selIds = new Set();
let isSelMode = false;

State.onChange(() => {
    if(State.currentTab === 'inventory') render();
});

window.setInvQuery = (q) => {
    invQuery = q.toLowerCase();
    render();
};

window.startP = (id) => {
    window.holdT = setTimeout(() => { isSelMode = true; toggleSel(id); }, 750);
};

window.endP = () => {
    if (window.holdT) clearTimeout(window.holdT);
};

window.clickP = (id, event) => {
    if(isSelMode) toggleSel(id);
};

function toggleSel(id) { 
    if(selIds.has(id)) selIds.delete(id); 
    else selIds.add(id); 
    if(selIds.size === 0) isSelMode = false; 
    render(); 
}

window.toggleAll = () => { 
    if(selIds.size === State.products.length && State.products.length > 0) {
        selIds.clear();
        isSelMode = false;
    } else {
        isSelMode = true; 
        State.products.forEach(p => selIds.add(p.id)); 
    }
    render(); 
};

let longPressTimer;
let isLongPress = false;

window.startP = (id) => {
    isLongPress = false;
    longPressTimer = setTimeout(() => {
        isLongPress = true;
        isSelMode = true;
        selIds.add(id);
        if(window.navigator.vibrate) window.navigator.vibrate(50);
        render();
    }, 500);
};

window.endP = () => {
    clearTimeout(longPressTimer);
};

window.clickP = (id, event) => {
    if(isLongPress) return;
    
    if (isSelMode) {
        if(selIds.has(id)) {
            selIds.delete(id);
            if(selIds.size === 0) isSelMode = false;
        } else {
            selIds.add(id);
        }
        render();
    } else {
        showProductModal(id);
    }
};

window.bulkDelete = async () => {
    if(selIds.size === 0 || !confirm(`هل متأكد من حذف ${selIds.size} منتج؟`)) return;
    UI.showLoading();
    for (let id of selIds) {
        await DB.softDelete('p', id);
    }
    selIds.clear();
    isSelMode = false;
    UI.hideLoading();
    UI.showToast('تم الحذف المجمع بنجاح', 'success');
};


window.handleFileP = (e) => { 
    const f = e.target.files[0], r = new FileReader(); 
    r.onload = (ev) => { 
        tempImg = ev.target.result; 
        document.getElementById('prev').src = tempImg; 
    }; 
    if(f) r.readAsDataURL(f); 
};

window.showProductModal = (id) => {
    const p = id ? State.products.find(x => x.id === id) : {name:"", price:"", cost:"", stock:"", img:"", category:"دراجات"};
    tempImg = p.img || ""; 

    const html = `
        <div class="flex justify-between items-center mb-6">
            <button onclick="closeModal()" class="text-gray-600 text-[10px] font-bold">رجوع</button>
            <h3 class="font-black text-xl text-center flex-1 pr-6">${id?'تعديل':'إضافة'} منتج</h3>
        </div>
        <img id="prev" src="${tempImg || 'icons/icon.png'}" onclick="document.getElementById('fi').click()" class="p-image-preview mb-4 cursor-pointer">
        <input type="file" id="fi" accept="image/*" class="hidden" onchange="handleFileP(event)">
        <div class="space-y-4">
            <input id="pn" placeholder="الاسم" value="${p.name}" class="w-full h-14 bg-black rounded-2xl px-5 border border-gray-800 focus:border-neon-blue outline-none text-sm font-bold">
            <select id="pcat" class="w-full h-14 bg-black rounded-2xl px-5 border border-gray-800 focus:border-neon-blue outline-none text-sm appearance-none text-gray-300">
                <option value="دراجات" ${p.category==='دراجات'?'selected':''}>دراجات</option>
                <option value="قطع غيار" ${p.category==='قطع غيار'?'selected':''}>قطع غيار</option>
                <option value="إكسسوارات" ${p.category==='إكسسوارات'?'selected':''}>إكسسوارات</option>
                <option value="خدمات" ${p.category==='خدمات'?'selected':''}>خدمات</option>
            </select>
            <div class="grid grid-cols-2 gap-4">
                <div>
                    <label class="text-[9px] text-gray-500 mb-1 block px-2">سعر البيع</label>
                    <input id="pp" type="number" placeholder="بيع" value="${p.price}" class="w-full h-14 bg-black rounded-2xl px-5 border border-gray-800 text-neon-blue font-bold">
                </div>
                <div>
                    <label class="text-[9px] text-gray-500 mb-1 block px-2">سعر الشراء</label>
                    <input id="pc" type="number" placeholder="شراء" value="${p.cost}" class="w-full h-14 bg-black rounded-2xl px-5 border border-gray-800 text-neon-green font-bold">
                </div>
            </div>
            <div>
                 <label class="text-[9px] text-gray-500 mb-1 block px-2">مخزون</label>
                <input id="ps" type="number" placeholder="الكمية" value="${p.stock}" class="w-full h-14 bg-black rounded-2xl px-5 border border-gray-800 font-bold">
            </div>
            <button onclick="saveP('${id||''}')" class="w-full h-16 bg-neon-blue rounded-[1.8rem] font-black mt-4 shadow-lg shadow-neon-blue/20">حفظ المنتج ✅</button>
        </div>
    `;
    UI.showModal(html);
};

window.saveP = async (id) => {
    const data = { 
        name: document.getElementById('pn').value, 
        category: document.getElementById('pcat').value,
        price: Number(document.getElementById('pp').value), 
        cost: Number(document.getElementById('pc').value), 
        stock: Number(document.getElementById('ps').value), 
        img: tempImg, 
        is_deleted:false 
    };
    
    if(!data.name || data.price <= 0) {
        UI.showToast("الاسم والسعر ضروريان", "error");
        return;
    }

    UI.showLoading();
    let success = false;
    if(id) success = await DB.update('p', id, data);
    else success = await DB.add('p', data);
    
    UI.hideLoading();
    if(success) {
        UI.closeModal();
        UI.showToast("تم حفظ المنتج", "success");
    }
};

function render() {
    const el = document.getElementById('inventory');
    if (!el) return;
    
    let filtered = State.products;
    if(invQuery) {
        filtered = filtered.filter(p => p.name.toLowerCase().includes(invQuery) || (p.category && p.category.includes(invQuery)));
    }

    const html = filtered.map(p => `
        <div style="touch-action: pan-y; -webkit-user-select: none; user-select: none; -webkit-touch-callout: none;" oncontextmenu="return false;" onpointerdown="startP('${p.id}')" onpointerup="endP()" onpointercancel="endP()" onpointerleave="endP()" onclick="clickP('${p.id}', event)" class="premium-card p-4 rounded-3xl flex justify-between items-center ${selIds.has(p.id)?'selection-active':''} relative overflow-hidden transition-all cursor-pointer">
            ${p.stock <= 2 ? `<div class="absolute top-0 left-0 bg-neon-red text-white text-[8px] font-black px-2 py-0.5 rounded-br-lg z-10">كمية قليلة</div>` : ''}
            <div class="flex items-center gap-4 relative z-0">
                <img src="${p.img || 'icons/icon.png'}" class="w-12 h-12 rounded-xl object-cover bg-black border border-white/5">
                <div>
                    <div class="font-bold text-sm mb-0.5">${p.name}</div>
                    <div class="flex gap-2 text-[9px] items-center">
                        <span class="text-neon-blue font-bold">${p.price} DA</span>
                        <span class="text-gray-500 px-2 border-r border-gray-700">مخزون: ${p.stock <= 0 ? '<span class="text-neon-red font-bold text-xs shadow-glow break-words inline-block">0</span>' : p.stock}</span>
                    </div>
                    <div class="text-[8px] text-gray-600 mt-1 uppercase">${p.category || 'عام'}</div>
                </div>
            </div>
            <button onclick="event.stopPropagation(); showProductModal('${p.id}')" class="text-gray-600 p-2 active:scale-95 z-20 bg-black/20 rounded-xl"><i class="fa-solid fa-pen text-xs"></i></button>
        </div>
    `).join('') || '<div class="text-center text-[10px] opacity-30 py-10 font-bold max-w-xs mx-auto">المخزن فارغ أو لا توجد نتائج للبحث</div>';

    el.innerHTML = `
        <div class="space-y-4 pt-2">
            <div class="flex justify-between items-center mb-2">
                <h2 class="text-2xl font-black">المخزن</h2>
                <div class="flex gap-2">
                     <button onclick="bulkDelete()" class="${isSelMode?'':'hidden'} w-10 h-10 rounded-xl bg-neon-red/10 text-neon-red border border-neon-red/20"><i class="fa-solid fa-trash-can"></i></button>
                     <button onclick="toggleAll()" class="text-[9px] bg-gray-800/50 px-3 py-1 rounded-xl text-gray-400 font-bold">${selIds.size === State.products.length && State.products.length > 0 ? 'إلغاء الكل' : 'الكل'}</button>
                     <button onclick="showProductModal()" class="w-10 h-10 rounded-xl bg-neon-blue/20 text-neon-blue flex items-center justify-center border border-neon-blue/10"><i class="fa-solid fa-plus font-black"></i></button>
                </div>
            </div>
            <div class="relative mb-4">
                <i class="fa-solid fa-search absolute left-4 top-1/2 -translate-y-1/2 text-gray-600 text-xs"></i>
                <input onkeyup="setInvQuery(this.value)" placeholder="ابحث باسم المنتج أو الفئة..." class="w-full h-12 bg-gray-900 rounded-2xl px-10 text-xs outline-none border border-gray-800 focus:border-neon-blue">
            </div>
            <div class="space-y-3">
                ${html}
            </div>
        </div>
    `;
}
