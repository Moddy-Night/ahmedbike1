import { State } from './state.js';
import { UI } from './ui.js';

State.onChange(() => {
    if(State.currentTab === 'reports') render();
});

function drawReportChart() {
    const ctx = document.getElementById('report-chart')?.getContext('2d');
    if(!ctx) return;
    if (window.reportChart) window.reportChart.destroy(); 
    
    // Grouping last 30 days
    const last30Days = Array.from({length: 30}, (_, i) => {
        const d = new Date(); d.setDate(d.getDate() - (29 - i)); d.setHours(0,0,0,0); return d;
    });

    const data = last30Days.map(date => {
        return State.tx.filter(t => {
            if(!t.date) return false;
            const tDate = new Date(t.date.seconds * 1000);
            return tDate.getDate() === date.getDate() && tDate.getMonth() === date.getMonth();
        }).reduce((a, c) => a + c.total, 0);
    });

    window.reportChart = new Chart(ctx, { 
        type:'bar', 
        data: { 
            labels: last30Days.map(d => d.getDate()), 
            datasets:[{ 
                label: 'مبيعات يومية',
                data: data, 
                backgroundColor: 'rgba(0, 230, 118, 0.5)',
                borderColor: '#00E676',
                borderWidth: 1,
                borderRadius: 4
            }] 
        }, 
        options: {
            responsive:true, maintainAspectRatio:false, 
            plugins:{legend:{display:false}}, 
            scales:{y:{display:false}, x:{display:true, grid:{display:false, color:'#102A43'}}}
        } 
    });
}

function render() {
    const el = document.getElementById('reports');
    if (!el) return;

    const totalSales = State.tx.reduce((a,c)=>a+c.total, 0);
    const totalProfit = State.tx.reduce((a,c)=>a+(c.profit || 0), 0);
    const profitMargin = totalSales ? Math.round((totalProfit / totalSales) * 100) : 0;

    // Calc Debts
    const totalDebt = State.tx.reduce((a, t) => a + (t.total - (t.paid || t.total)), 0);

    // Top Customers
    const custMap = {};
    State.tx.forEach(t => {
        if(t.customer && t.customer !== 'زبون عام') {
            custMap[t.customer] = (custMap[t.customer] || 0) + t.total;
        }
    });
    const topCust = Object.entries(custMap).sort((a,b)=>b[1]-a[1]).slice(0, 4);

    el.innerHTML = `
        <div class="space-y-4 pt-2">
            <h2 class="text-2xl font-black mb-4">التقارير والإحصائيات</h2>
            
            <div class="grid grid-cols-2 gap-3 mb-6">
                <div class="premium-card p-4 rounded-3xl shadow-lg border-t border-gray-800"><div class="text-[9px] text-gray-400 font-bold mb-1">صافي الأرباح العام</div><div class="text-xl font-black text-neon-green tracking-widest break-words">${totalProfit.toLocaleString()}<span class="text-[9px] mx-1">DA</span></div></div>
                <div class="premium-card p-4 rounded-3xl shadow-lg border-t border-gray-800"><div class="text-[9px] text-gray-400 font-bold mb-1">متوسط نسبة الربح</div><div class="text-xl font-black text-neon-blue">${profitMargin}%</div></div>
                <div class="premium-card p-4 rounded-3xl shadow-lg border-t border-gray-800"><div class="text-[9px] text-neon-red font-bold mb-1 shadow-glow inline-block">الديون في السوق</div><div class="text-lg font-black text-neon-red break-words">${totalDebt.toLocaleString()}<span class="text-[9px] mx-1">DA</span></div></div>
                <div class="premium-card p-4 rounded-3xl shadow-lg border-t border-gray-800"><div class="text-[9px] text-gray-400 font-bold mb-1">فواتير مبيعات</div><div class="text-lg font-black">${State.tx.length}</div></div>
            </div>

            <h3 class="font-bold text-[10px] mb-2 text-gray-500 uppercase px-2">حركة المبيعات (30 يوم أخيرة)</h3>
            <div class="premium-card rounded-3xl p-4 h-48 border border-white/5 mb-6 shadow-xl relative overflow-hidden">
                <div class="absolute inset-0 bg-gradient-to-b from-transparent to-black/40 pointer-events-none"></div>
                <canvas id="report-chart" class="relative z-10"></canvas>
            </div>

            <h3 class="font-bold text-[10px] mb-2 text-gray-500 uppercase px-2">أفضل الزبائن</h3>
            <div class="grid grid-cols-1 gap-2 mb-10">
                ${topCust.map((c, i) => `
                    <div class="bg-gray-900 border border-gray-800 p-3 rounded-2xl flex justify-between items-center text-xs">
                        <div class="flex items-center gap-3">
                            <span class="w-6 h-6 flex items-center justify-center bg-black border ${i===0?'border-neon-orange text-neon-orange shadow-glow':'border-gray-800 text-gray-500'} rounded-xl font-black text-[9px]">${i+1}</span>
                            <span class="font-bold text-sm bg-gradient-to-l from-white to-gray-400 bg-clip-text text-transparent">${c[0]}</span>
                        </div>
                        <span class="text-neon-blue font-black tracking-widest">${c[1].toLocaleString()} DA</span>
                    </div>
                `).join('') || '<div class="text-center text-[10px] text-gray-500 py-4 bg-gray-900 rounded-2xl border border-gray-800">لا يوجد بيانات كافية</div>'}
            </div>
        </div>
    `;

    setTimeout(drawReportChart, 0);
}
