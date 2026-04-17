import { State } from './state.js';
import { UI } from './ui.js';

State.onChange(() => {
    if(State.currentTab === 'dashboard') render();
});

function drawChart() {
    const ctx = document.getElementById('dash-chart')?.getContext('2d');
    if(!ctx) return;
    if (window.dashChart) window.dashChart.destroy(); 
    
    // Last 7 days transactions sums
    const last7Days = Array.from({length: 7}, (_, i) => {
        const d = new Date(); d.setDate(d.getDate() - (6 - i)); d.setHours(0,0,0,0); return d;
    });

    const data = last7Days.map(date => {
        return State.tx.filter(t => {
            if(!t.date) return false;
            const tDate = new Date(t.date.seconds * 1000);
            return tDate.getDate() === date.getDate() && tDate.getMonth() === date.getMonth();
        }).reduce((acc, curr) => acc + curr.total, 0);
    });

    window.dashChart = new Chart(ctx, { 
        type:'line', 
        data: { 
            labels: last7Days.map(d => d.toLocaleDateString('ar-DZ', {weekday: 'short'})), 
            datasets:[{ data: data, borderColor:'#00C8FF', backgroundColor:'rgba(0,200,255,0.05)', fill:true, tension:0.4 }] 
        }, 
        options: {
            responsive:true, maintainAspectRatio:false, plugins:{legend:{display:false}}, 
            scales:{y:{display:false},x:{display:false}}
        } 
    });
}

function render() {
    const el = document.getElementById('dashboard');
    if (!el) return;
    const sales = State.tx.reduce((a,c)=>a+c.total, 0);
    const profit = State.tx.reduce((a,c)=>a+(c.profit || 0), 0);
    const today = new Date().toLocaleDateString('ar-DZ', {weekday:'long', day:'numeric', month:'long'});
    
    const recentTx = State.tx.slice(0,5).map(t => `
        <div class="premium-card p-4 rounded-2xl flex justify-between items-center text-xs">
            <div>
                <div class="font-bold truncate w-40">${t.items.join(', ')}</div>
                <div class="text-[9px] text-gray-500 mt-1">${t.customer || 'غير محدد'} | ${t.paid < t.total ? '<span class="text-neon-orange font-bold">دين</span>' : 'مدفوع'}</div>
            </div>
            <div class="text-neon-blue font-black">${t.total} DA</div>
        </div>
    `).join('') || '<p class="text-center text-[10px] py-10 opacity-30">لا توجد عمليات بعد</p>';

    el.innerHTML = `
        <div class="space-y-6 pt-2">
            <div class="flex justify-between items-end">
                <div><h2 class="text-2xl font-black">الرئيسية</h2><p class="text-[10px] text-gray-500 font-bold uppercase">${today}</p></div>
            </div>
            <div class="grid grid-cols-2 gap-3 mb-4">
                <div class="premium-card p-4 rounded-3xl"><div class="text-[9px] text-gray-500 uppercase font-bold mb-1">المبيعات الإجمالية</div><div class="text-lg font-black break-words">${sales.toLocaleString()} DA</div></div>
                <div class="premium-card p-4 rounded-3xl"><div class="text-[9px] text-gray-500 uppercase font-bold mb-1">الأرباح التقديرية</div><div class="text-lg font-black text-neon-green break-words">${profit.toLocaleString()} DA</div></div>
            </div>
            <div class="premium-card rounded-3xl p-4 h-44 border border-white/5">
                <canvas id="dash-chart"></canvas>
            </div>
            <div class="flex justify-between items-center">
                <h3 class="font-bold text-sm">أحدث العمليات</h3>
                <button onclick="tab('archive')" class="text-[9px] text-neon-blue font-bold">كل الأرشيف 📂</button>
            </div>
            <div class="space-y-2.5">
                ${recentTx}
            </div>
        </div>
    `;

    setTimeout(drawChart, 0); // Allow DOM to render before drawing chart
}
