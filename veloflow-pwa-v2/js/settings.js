import { State } from './state.js';
import { UI } from './ui.js';

State.onChange(() => {
    if(State.currentTab === 'settings') render();
});

window.exportBackup = () => {
    const backup = {
        products: State.products,
        tx: State.tx,
        repairs: State.repairs,
        customers: State.customers,
        date: new Date().toISOString()
    };
    
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(backup));
    const a = document.createElement('a');
    a.href = dataStr;
    a.download = `VeloFlow_Backup_${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    UI.showToast("تم تنزيل النسخة الاحتياطية", 'success');
};

window.showChangePasswordModal = () => {
    const html = `
        <div class="flex justify-between items-center mb-6">
            <button onclick="closeModal()" class="text-gray-600 text-[10px] font-bold">إلغاء</button>
            <h3 class="font-black text-xl text-center flex-1 pr-6">تغيير كلمة المرور</h3>
        </div>
        <div class="space-y-4">
            <input type="password" id="cp-old" placeholder="كلمة المرور الحالية" class="w-full h-14 bg-black rounded-2xl px-5 border border-gray-800 outline-none focus:border-neon-blue text-sm">
            <input type="password" id="cp-new" placeholder="كلمة المرور الجديدة" class="w-full h-14 bg-black rounded-2xl px-5 border border-gray-800 outline-none focus:border-neon-blue text-sm">
            <input type="password" id="cp-confirm" placeholder="تأكيد كلمة المرور الجديدة" class="w-full h-14 bg-black rounded-2xl px-5 border border-gray-800 outline-none focus:border-neon-blue text-sm">
            <button onclick="forgotPassword()" class="block text-[10px] text-gray-500 hover:text-neon-blue text-right w-full pt-1">نسيت كلمة المرور؟ (تأكد من كتابة ايميلك في صفحة الدخول اولاً)</button>
            <button onclick="updatePasswordBtn()" class="w-full h-16 bg-neon-blue rounded-[1.8rem] font-black shadow-lg shadow-neon-blue/20 mt-4">تحديث كلمة السر ✅</button>
        </div>
    `;
    UI.showModal(html);
};

window.updatePasswordBtn = async () => {
    const pOld = document.getElementById('cp-old').value;
    const pNew = document.getElementById('cp-new').value;
    const pConfirm = document.getElementById('cp-confirm').value;

    if(!pOld || !pNew || !pConfirm) return UI.showToast("يرجى ملء كافة الحقول", "error");
    if(pNew !== pConfirm) return UI.showToast("كلمتي المرور غير متطابقتين", "error");

    UI.showLoading();
    try {
        const user = firebase.auth().currentUser;
        const cred = firebase.auth.EmailAuthProvider.credential(user.email, pOld);
        await user.reauthenticateWithCredential(cred);
        await user.updatePassword(pNew);
        UI.hideLoading();
        UI.showToast("تم تغيير كلمة المرور بنجاح", "success");
        UI.closeModal();
    } catch(err) {
        UI.hideLoading();
        err = err.message || "";
        UI.showToast("خطأ: تأكد من صحة كلمة المرور القديمة", "error");
    }
};

function render() {
    const el = document.getElementById('settings');
    if (!el) return;

    el.innerHTML = `
        <div class="space-y-6 pt-2">
            <div class="flex justify-between items-center mb-4 border-b border-gray-800 pb-4">
                <h2 class="text-2xl font-black">الإعدادات</h2>
                <button onclick="tab('dashboard')" class="bg-white text-black font-black text-[10px] px-4 py-2 rounded-xl active:scale-95 transition-transform shadow-lg"><i class="fa-solid fa-arrow-right mr-1"></i> رجوع</button>
            </div>
            
            <div class="bg-gray-900 border border-gray-800 rounded-3xl overflow-hidden">
                <div class="p-4 border-b border-gray-800 bg-black/40">
                    <h3 class="font-bold text-xs text-neon-blue uppercase tracking-tighter">النظام والأمان</h3>
                </div>
                <!-- Change Password -->
                <div class="p-4 border-b border-gray-800 flex justify-between items-center active:bg-white/5 cursor-pointer transition-colors" onclick="showChangePasswordModal()">
                    <div>
                        <div class="font-bold text-sm mb-1 text-white">تغيير كلمة المرور</div>
                        <div class="text-[9px] text-gray-500 font-bold">تحديث كلمة سر الإدارة الخاصة بك</div>
                    </div>
                    <div class="w-10 h-10 bg-gray-800 text-gray-400 rounded-xl flex items-center justify-center"><i class="fa-solid fa-lock"></i></div>
                </div>
                <div class="p-4 flex justify-between items-center active:bg-white/5 cursor-pointer transition-colors" onclick="logout()">
                    <div>
                        <div class="font-bold text-sm mb-1 text-neon-red">تسجيل الخروج</div>
                        <div class="text-[9px] text-gray-500 font-bold">الخروج من حساب الإدارة</div>
                    </div>
                    <div class="w-10 h-10 bg-neon-red/10 text-neon-red rounded-xl flex items-center justify-center"><i class="fa-solid fa-right-from-bracket"></i></div>
                </div>
            </div>


            
            <div class="text-center pt-10 opacity-30 pointer-events-none">
                <i class="fa-solid fa-bicycle text-5xl mb-3 text-neon-blue drop-shadow-[0_0_15px_rgba(0,200,255,0.8)]"></i>
                <div class="text-sm font-black uppercase tracking-widest text-white">AHMED BIKE V9.0</div>
                <div class="text-[8px] font-bold mt-1 text-neon-blue tracking-widest">Built with VeloFlow Framework PWA</div>
            </div>
        </div>
    `;
}
