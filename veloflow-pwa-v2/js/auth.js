import { auth } from './config.js';
import { UI } from './ui.js';

export const AuthUI = {
    init(onLogin) {
        auth.onAuthStateChanged(user => {
            UI.hideLoading();
            if(user) {
                document.getElementById('auth-screen').classList.add('hidden');
                document.getElementById('app-container').classList.remove('hidden');
                if(onLogin) onLogin(user.uid);
            } else {
                document.getElementById('auth-screen').classList.remove('hidden');
                document.getElementById('app-container').classList.add('hidden');
            }
        });
    },

    async handleAuth(type) {
        const e = document.getElementById('email').value.trim();
        const p = document.getElementById('password').value;
        const errBox = document.getElementById('auth-error');

        if(!e || !p) {
            UI.showToast('يرجى ملء جميع الحقول', 'error');
            return;
        }
        
        UI.showLoading();
        try {
            if(type === 'login') {
                await auth.signInWithEmailAndPassword(e, p);
                UI.showToast('تم تسجيل الدخول بنجاح', 'success');
            } else {
                await auth.createUserWithEmailAndPassword(e, p);
                UI.showToast('تم إنشاء الحساب بنجاح', 'success');
            }
            errBox.textContent = '';
        } catch (error) {
            UI.hideLoading();
            errBox.textContent = error.message;
            UI.showToast('خطأ في المصادقة', 'error');
        }
    },

    toggleAuthMode(mode) {
        const btn = document.getElementById('auth-btn');
        const tabL = document.getElementById('tab-login');
        const tabS = document.getElementById('tab-signup');
        
        if (mode === 'login') {
            btn.textContent = 'دخول الإدارة';
            btn.onclick = () => AuthUI.handleAuth('login');
            tabL.className = "text-neon-blue font-bold text-sm px-2 pb-1 border-b-2 border-neon-blue transition-all";
            tabS.className = "text-gray-500 font-bold text-sm px-2 pb-1 border-b-2 border-transparent transition-all";
        } else {
            btn.textContent = 'إنشاء حساب جديد';
            btn.onclick = () => AuthUI.handleAuth('signup');
            tabS.className = "text-neon-blue font-bold text-sm px-2 pb-1 border-b-2 border-neon-blue transition-all";
            tabL.className = "text-gray-500 font-bold text-sm px-2 pb-1 border-b-2 border-transparent transition-all";
        }
    },

    async forgotPassword() {
        const e = document.getElementById('email').value.trim();
        if(!e) return UI.showToast('أدخل البريد الإلكتروني أعلى لتصله الرسالة', 'error');
        
        UI.showLoading();
        try {
            await auth.sendPasswordResetEmail(e);
            UI.hideLoading();
            UI.showToast('تم إرسال رابط التعيين للبريد', 'success');
        } catch (error) {
            UI.hideLoading();
            UI.showToast(error.message, 'error');
        }
    },

    async logout() {
        await auth.signOut();
        UI.showToast('تم تسجيل الخروج', 'info');
    }
};

window.authAction = AuthUI.handleAuth;
window.logout = AuthUI.logout;
window.toggleAuthMode = AuthUI.toggleAuthMode;
window.forgotPassword = AuthUI.forgotPassword;
