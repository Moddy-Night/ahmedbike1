export const UI = {
    showToast(message, type = 'info') {
        let container = document.getElementById('toast-container');
        if (!container) {
            container = document.createElement('div');
            container.id = 'toast-container';
            document.body.appendChild(container);
        }

        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        
        let icon = '';
        if(type === 'success') icon = '<i class="fa-solid fa-check-circle text-neon-green mr-2"></i>';
        if(type === 'error') icon = '<i class="fa-solid fa-triangle-exclamation text-neon-red mr-2"></i>';
        if(type === 'info') icon = '<i class="fa-solid fa-info-circle text-neon-blue mr-2"></i>';

        toast.innerHTML = `<div class="flex items-center justify-center gap-2">${icon} <span>${message}</span></div>`;
        container.appendChild(toast);

        setTimeout(() => {
            if (toast.parentNode) {
                toast.parentNode.removeChild(toast);
            }
        }, 3000);
    },

    showModal(contentHtml) {
        let bg = document.getElementById('modal-bg');
        let box = document.getElementById('modal-box');
        
        box.innerHTML = contentHtml;
        bg.classList.remove('hidden');
        history.pushState({ modal: true }, '', '');
    },

    closeModal(skipBack = false) {
        let bg = document.getElementById('modal-bg');
        if(bg) bg.classList.add('hidden');
        if (!skipBack) history.back();
    },
    
    showLoading() {
        document.getElementById('loading').classList.remove('hidden');
    },
    
    hideLoading() {
        document.getElementById('loading').classList.add('hidden');
    }
};

window.closeModal = UI.closeModal; // attach to window for quick template binding
