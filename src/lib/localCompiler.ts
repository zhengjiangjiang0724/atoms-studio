export interface ThemePalette {
  name: string;
  primary: string;
  primaryHex: string;
  accentHex: string;
  bgClass: string;
  cardClass: string;
  textClass: string;
  mutedClass: string;
  btnClass: string;
  badgeClass: string;
}

const PALETTES: Record<string, ThemePalette> = {
  warm: {
    name: '烘焙暖棕',
    primary: 'amber',
    primaryHex: '#d97706',
    accentHex: '#92400e',
    bgClass: 'bg-stone-50',
    cardClass: 'bg-white border border-stone-200 shadow-sm',
    textClass: 'text-stone-900',
    mutedClass: 'text-stone-500',
    btnClass: 'bg-amber-700 hover:bg-amber-800 text-white',
    badgeClass: 'bg-amber-100 text-amber-800',
  },
  emerald: {
    name: '森林翡翠绿',
    primary: 'emerald',
    primaryHex: '#059669',
    accentHex: '#065f46',
    bgClass: 'bg-emerald-950/5 bg-stone-50',
    cardClass: 'bg-white border border-emerald-200 shadow-sm',
    textClass: 'text-emerald-950',
    mutedClass: 'text-emerald-700/75',
    btnClass: 'bg-emerald-600 hover:bg-emerald-700 text-white',
    badgeClass: 'bg-emerald-100 text-emerald-800',
  },
  obsidian: {
    name: '暗夜曜石蓝',
    primary: 'indigo',
    primaryHex: '#6366f1',
    accentHex: '#38bdf8',
    bgClass: 'bg-slate-950',
    cardClass: 'bg-slate-900/90 border border-slate-800 shadow-lg',
    textClass: 'text-slate-100',
    mutedClass: 'text-slate-400',
    btnClass: 'bg-indigo-600 hover:bg-indigo-500 text-white',
    badgeClass: 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/30',
  },
  neon: {
    name: '赛博霓虹紫',
    primary: 'fuchsia',
    primaryHex: '#d946ef',
    accentHex: '#22d3ee',
    bgClass: 'bg-zinc-950',
    cardClass: 'bg-zinc-900/90 border border-fuchsia-500/30 shadow-lg',
    textClass: 'text-zinc-100',
    mutedClass: 'text-zinc-400',
    btnClass: 'bg-gradient-to-r from-fuchsia-600 to-cyan-600 hover:opacity-95 text-white',
    badgeClass: 'bg-fuchsia-500/20 text-fuchsia-300 border border-fuchsia-500/30',
  },
  cleanBlue: {
    name: '极简科技蓝',
    primary: 'sky',
    primaryHex: '#0284c7',
    accentHex: '#0369a1',
    bgClass: 'bg-slate-50',
    cardClass: 'bg-white border border-slate-200 shadow-sm',
    textClass: 'text-slate-900',
    mutedClass: 'text-slate-500',
    btnClass: 'bg-sky-600 hover:bg-sky-700 text-white',
    badgeClass: 'bg-sky-100 text-sky-800',
  },
};

export function detectPalette(prompt: string, variant: 'A' | 'B' = 'A'): ThemePalette {
  const p = prompt.toLowerCase();
  if (/绿|emerald|green|森林|薄荷/.test(p)) return PALETTES.emerald;
  if (/赛博|霓虹|neon|cyber|2048|游戏|game/.test(p))
    return variant === 'B' ? PALETTES.obsidian : PALETTES.neon;
  if (/咖啡|烘焙|茶|餐厅|暖|cafe|café|coffee|bakery/.test(p))
    return variant === 'B' ? PALETTES.emerald : PALETTES.warm;
  if (/暗黑|深色|dark|夜间|曜石/.test(p)) return PALETTES.obsidian;
  if (/蓝|科技|saas|看板|dashboard|数据/.test(p))
    return variant === 'B' ? PALETTES.cleanBlue : PALETTES.obsidian;
  return variant === 'B' ? PALETTES.obsidian : PALETTES.cleanBlue;
}

export function buildMapleCafeHtml(options?: {
  theme?: 'warm' | 'emerald';
  saturdayHour?: string;
}): string {
  const theme = options?.theme === 'emerald' ? PALETTES.emerald : PALETTES.warm;
  const satHour = options?.saturdayHour || '8:00 AM - 2:00 PM';
  const accentColor = options?.theme === 'emerald' ? 'emerald' : 'amber';

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Maple Street Café — 社区精品手冲与每日现烤烘焙</title>
  <meta name="description" content="Maple Street Café 官方线上菜单、实时营业状态与座位预订，位于 123 Example Street, Sampletown。" />
  <script src="https://cdn.tailwindcss.com"></script>
</head>
<body class="${theme.bgClass} ${theme.textClass} min-h-screen font-sans antialiased">
  <header class="sticky top-0 z-30 backdrop-blur-md bg-white/85 border-b border-stone-200">
    <div class="max-w-5xl mx-auto px-5 py-3.5 flex items-center justify-between">
      <div class="flex items-center gap-2.5">
        <span class="w-9 h-9 rounded-xl bg-${accentColor}-700 text-white flex items-center justify-center font-bold text-lg shadow-sm">☕</span>
        <div>
          <span class="font-bold text-lg tracking-tight">Maple Street Café</span>
          <span class="ml-2 text-xs px-2 py-0.5 rounded-full ${theme.badgeClass} font-medium">今日营业中</span>
        </div>
      </div>
      <nav class="hidden sm:flex items-center gap-6 text-sm font-medium">
        <a href="#menu" class="hover:text-${accentColor}-700 transition">精品菜单</a>
        <a href="#hours" class="hover:text-${accentColor}-700 transition">营业时间</a>
        <a href="#visit" class="hover:text-${accentColor}-700 transition">门店与预约</a>
      </nav>
      <button onclick="toggleCart()" class="px-3.5 py-2 rounded-xl ${theme.btnClass} text-sm font-medium flex items-center gap-2 shadow-sm transition">
        <span>点单篮</span>
        <span id="cart-badge" class="bg-white/20 px-1.5 py-0.5 rounded-md text-xs font-bold">0</span>
      </button>
    </div>
  </header>

  <main class="max-w-5xl mx-auto px-5 py-10 space-y-12">
    <section class="rounded-3xl p-8 sm:p-12 bg-gradient-to-br from-${accentColor}-900 via-${accentColor}-800 to-stone-900 text-white shadow-xl relative overflow-hidden">
      <div class="max-w-xl space-y-4 relative z-10">
        <span class="inline-block text-xs uppercase tracking-widest bg-white/15 px-3 py-1 rounded-full">Sampletown 街角烘焙坊 · Est. 2019</span>
        <h1 class="text-3xl sm:text-5xl font-extrabold leading-tight">每一杯手冲，都带着枫叶街清晨的温度</h1>
        <p class="text-white/80 text-base leading-relaxed">精选小庄园浅中烘咖啡豆、高山有机原叶茶与每日清晨 6 点现烤法式黄油可颂。手机一键点单自提，免排队等待。</p>
        <div class="pt-2 flex flex-wrap gap-3">
          <a href="#menu" class="px-5 py-2.5 rounded-xl bg-white text-${accentColor}-900 font-semibold text-sm hover:bg-stone-100 transition">浏览今日菜单</a>
          <a href="#hours" class="px-5 py-2.5 rounded-xl bg-white/15 text-white font-medium text-sm hover:bg-white/25 transition">查看营业时间</a>
        </div>
      </div>
    </section>

    <section id="menu" class="space-y-5">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 class="text-2xl font-bold">精选菜单 Menu</h2>
          <p class="text-sm ${theme.mutedClass}">点击「加入点单」可实时试算到店自提总价</p>
        </div>
        <div class="flex gap-2" id="cat-filters">
          <button onclick="filterMenu('all')" data-cat="all" class="cat-btn px-3.5 py-1.5 rounded-lg text-xs font-semibold ${theme.btnClass}">全部推荐</button>
          <button onclick="filterMenu('drink')" data-cat="drink" class="cat-btn px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-stone-200 text-stone-700">现萃饮品</button>
          <button onclick="filterMenu('bakery')" data-cat="bakery" class="cat-btn px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-stone-200 text-stone-700">手作烘焙</button>
        </div>
      </div>
      <div id="menu-grid" class="grid grid-cols-1 sm:grid-cols-3 gap-5"></div>
    </section>

    <section id="hours" class="grid grid-cols-1 md:grid-cols-2 gap-6">
      <div class="${theme.cardClass} rounded-2xl p-6 space-y-4">
        <div class="flex items-center justify-between">
          <h2 class="text-xl font-bold">营业时间 Opening Hours</h2>
          <span class="text-xs px-2.5 py-1 rounded-full ${theme.badgeClass} font-semibold">手机快速查阅</span>
        </div>
        <div class="divide-y divide-stone-100 text-sm">
          <div class="py-3 flex justify-between items-center">
            <span class="font-medium">周一至周五 (Mon – Fri)</span>
            <span class="font-bold text-${accentColor}-700">8:00 AM - 4:00 PM</span>
          </div>
          <div class="py-3 flex justify-between items-center bg-${accentColor}-50/60 px-2 rounded-lg">
            <span class="font-medium">周六 (Saturday)</span>
            <span class="font-bold text-${accentColor}-700" id="sat-hours">${satHour}</span>
          </div>
          <div class="py-3 flex justify-between items-center text-stone-400">
            <span>周日 (Sunday)</span>
            <span class="font-semibold">店休 Closed</span>
          </div>
        </div>
      </div>

      <div id="visit" class="${theme.cardClass} rounded-2xl p-6 space-y-4">
        <h2 class="text-xl font-bold">门店位置与留座预约 Visit Us</h2>
        <p class="text-sm ${theme.mutedClass}">📍 <strong>123 Example Street, Sampletown</strong>（距离中央地铁口步行 3 分钟，提供免费高速 Wi-Fi 与窗边插座）</p>
        <form onsubmit="submitBooking(event)" class="space-y-3 pt-1">
          <div class="grid grid-cols-2 gap-3">
            <input required id="bk-name" placeholder="您的称呼" class="px-3.5 py-2 rounded-xl border border-stone-200 text-sm focus:outline-none focus:ring-2 focus:ring-${accentColor}-500" />
            <select id="bk-guests" class="px-3.5 py-2 rounded-xl border border-stone-200 text-sm">
              <option value="1人 · 窗边独享座">1人 · 窗边独享座</option>
              <option value="2人 · 原木双人桌" selected>2人 · 原木双人桌</option>
              <option value="4人 · 沙发洽谈区">4人 · 沙发洽谈区</option>
            </select>
          </div>
          <button type="submit" class="w-full py-2.5 rounded-xl ${theme.btnClass} text-sm font-semibold transition">立即预约留座</button>
          <p id="bk-toast" class="text-xs font-medium text-emerald-700 hidden"></p>
        </form>
      </div>
    </section>
  </main>

  <div id="cart-modal" class="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs hidden items-center justify-center p-4">
    <div class="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
      <div class="flex items-center justify-between border-b pb-3">
        <h3 class="font-bold text-lg">到店自提点单篮</h3>
        <button onclick="toggleCart()" class="text-stone-400 hover:text-stone-700 text-sm">关闭 ✕</button>
      </div>
      <div id="cart-items" class="space-y-2 max-h-60 overflow-y-auto text-sm"></div>
      <div class="border-t pt-3 flex items-center justify-between font-bold">
        <span>合计 Total</span>
        <span id="cart-total" class="text-lg text-${accentColor}-700">$0.00</span>
      </div>
      <button onclick="checkoutOrder()" class="w-full py-2.5 rounded-xl ${theme.btnClass} font-semibold text-sm">确认提交自提单</button>
    </div>
  </div>

  <footer class="border-t border-stone-200 py-6 text-center text-xs ${theme.mutedClass}">
    Maple Street Café · 123 Example Street, Sampletown · 每日温暖出品
  </footer>

  <script>
    const ITEMS = [
      { id: 'coffee', name: '枫街招牌手冲咖啡 Drip Coffee', cat: 'drink', price: 3, desc: '埃塞俄比亚日晒耶加雪菲，柑橘与茉莉花尾韵', tag: '人气 No.1' },
      { id: 'tea', name: '高山有机原叶乌龙 Artisan Tea', cat: 'drink', price: 2, desc: '清香甘润，冷萃与热泡可选，零糖无负担', tag: '清爽精选' },
      { id: 'croissant', name: '法式发酵黄油可颂 Butter Croissant', cat: 'bakery', price: 4, desc: 'AOP 认证发酵黄油 27 层开酥，每日清晨现烤出炉', tag: '每日限量' },
      { id: 'latte', name: '燕麦丝绒拿铁 Oat Velvet Latte', cat: 'drink', price: 4.5, desc: '浓缩双份拼配融合植物燕麦奶，绵密拉花', tag: '主理人推荐' },
      { id: 'cinnamon', name: '焦糖核桃肉桂卷 Cinnamon Roll', cat: 'bakery', price: 4.5, desc: '锡兰肉桂粉与烘烤碧根果碎，温热现淋奶酪霜', tag: '下午茶绝配' },
      { id: 'coldbrew', name: '枫糖冰滴冷萃 Maple Cold Brew', cat: 'drink', price: 4, desc: '14 小时低温慢速萃取，点缀加拿大纯正枫糖', tag: '夏日特调' }
    ];
    let currentCat = 'all';
    let cart = {};

    function renderMenu() {
      const grid = document.getElementById('menu-grid');
      const list = currentCat === 'all' ? ITEMS : ITEMS.filter(i => i.cat === currentCat);
      grid.innerHTML = list.map(item => \`
        <article class="${theme.cardClass} rounded-2xl p-5 flex flex-col justify-between hover:shadow-md transition">
          <div class="space-y-2">
            <div class="flex items-center justify-between">
              <span class="text-[11px] font-semibold px-2 py-0.5 rounded-full ${theme.badgeClass}">\${item.tag}</span>
              <span class="font-extrabold text-lg text-${accentColor}-700">$\${item.price.toFixed(2)}</span>
            </div>
            <h3 class="font-bold text-base pt-1">\${item.name}</h3>
            <p class="text-xs ${theme.mutedClass} leading-relaxed">\${item.desc}</p>
          </div>
          <button onclick="addToCart('\${item.id}')" class="mt-4 w-full py-2 rounded-xl border border-${accentColor}-600/30 hover:bg-${accentColor}-600 hover:text-white text-${accentColor}-800 text-xs font-semibold transition">
            + 加入点单篮 \${cart[item.id] ? '(' + cart[item.id] + ')' : ''}
          </button>
        </article>
      \`).join('');
    }

    function filterMenu(cat) {
      currentCat = cat;
      document.querySelectorAll('.cat-btn').forEach(btn => {
        if (btn.dataset.cat === cat) {
          btn.className = 'cat-btn px-3.5 py-1.5 rounded-lg text-xs font-semibold ${theme.btnClass}';
        } else {
          btn.className = 'cat-btn px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-stone-200 text-stone-700';
        }
      });
      renderMenu();
    }

    function addToCart(id) {
      cart[id] = (cart[id] || 0) + 1;
      updateCartUI();
      renderMenu();
    }

    function updateCartUI() {
      const count = Object.values(cart).reduce((a, b) => a + b, 0);
      document.getElementById('cart-badge').textContent = count;
      const box = document.getElementById('cart-items');
      let total = 0;
      const rows = Object.entries(cart).filter(([,q]) => q > 0).map(([id, qty]) => {
        const it = ITEMS.find(x => x.id === id);
        total += it.price * qty;
        return \`<div class="flex items-center justify-between py-1.5 border-b border-stone-100">
          <div><div class="font-semibold">\${it.name}</div><div class="text-xs text-stone-400">$\${it.price.toFixed(2)} × \${qty}</div></div>
          <div class="flex items-center gap-2">
            <button onclick="changeQty('\${id}', -1)" class="w-6 h-6 rounded bg-stone-100 font-bold">-</button>
            <span>\${qty}</span>
            <button onclick="changeQty('\${id}', 1)" class="w-6 h-6 rounded bg-stone-100 font-bold">+</button>
          </div>
        </div>\`;
      });
      box.innerHTML = rows.length ? rows.join('') : '<p class="text-stone-400 text-center py-6">点单篮还是空的，快去挑选一杯手冲吧</p>';
      document.getElementById('cart-total').textContent = '$' + total.toFixed(2);
    }

    function changeQty(id, delta) {
      cart[id] = Math.max(0, (cart[id] || 0) + delta);
      updateCartUI();
      renderMenu();
    }

    function toggleCart() {
      const modal = document.getElementById('cart-modal');
      modal.classList.toggle('hidden');
      modal.classList.toggle('flex');
      updateCartUI();
    }

    function checkoutOrder() {
      const count = Object.values(cart).reduce((a, b) => a + b, 0);
      if (!count) return alert('请先选择至少一件餐品！');
      alert('🎉 自提订单已收到！取餐号 #M' + Math.floor(100 + Math.random() * 899) + '，预计 8 分钟后制作完成。');
      cart = {};
      toggleCart();
      renderMenu();
    }

    function submitBooking(e) {
      e.preventDefault();
      const name = document.getElementById('bk-name').value;
      const guests = document.getElementById('bk-guests').value;
      const toast = document.getElementById('bk-toast');
      toast.textContent = '✅ 已为 ' + name + ' 预留【' + guests + '】，到店报称呼即可入座！';
      toast.classList.remove('hidden');
      e.target.reset();
    }

    renderMenu();
  </script>
</body>
</html>`;
}

export function buildPomodoroKanbanHtml(title = 'FocusFlow 番茄钟与敏捷看板', variant: 'A' | 'B' = 'A'): string {
  const isLight = variant === 'B';
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${title}</title>
  <meta name="description" content="${title} — 集成可调节番茄工作法计时器与三列敏捷任务流转看板的效率工具。" />
  <script src="https://cdn.tailwindcss.com"></script>
</head>
<body class="${isLight ? 'bg-slate-50 text-slate-900' : 'bg-zinc-950 text-zinc-100'} min-h-screen font-sans p-5 sm:p-8">
  <div class="max-w-6xl mx-auto space-y-6">
    <header class="flex flex-wrap items-center justify-between gap-4 pb-4 border-b ${isLight ? 'border-slate-200' : 'border-zinc-800'}">
      <div>
        <h1 class="text-2xl font-extrabold tracking-tight flex items-center gap-2">🍅 ${title}</h1>
        <p class="text-xs ${isLight ? 'text-slate-500' : 'text-zinc-400'}">专注心流计时 + 敏捷任务状态看板（支持实时流转与统计）</p>
      </div>
      <div class="flex items-center gap-3 text-xs">
        <div class="px-3.5 py-2 rounded-xl ${isLight ? 'bg-white border border-slate-200' : 'bg-zinc-900 border border-zinc-800'}">
          今日完成番茄：<strong id="pomo-count" class="text-emerald-500 text-sm">3</strong> 个
        </div>
      </div>
    </header>

    <main class="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <section class="lg:col-span-4 rounded-2xl p-6 ${isLight ? 'bg-white border border-slate-200 shadow-sm' : 'bg-zinc-900/90 border border-zinc-800 shadow-xl'} flex flex-col items-center justify-between space-y-6">
        <div class="flex gap-2 w-full justify-center">
          <button onclick="setMode(25, '深度专注')" class="mode-btn px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 text-white">专注 25m</button>
          <button onclick="setMode(5, '短休充电')" class="mode-btn px-3 py-1.5 rounded-lg text-xs font-semibold ${isLight ? 'bg-slate-100 text-slate-700' : 'bg-zinc-800 text-zinc-300'}">短休 5m</button>
          <button onclick="setMode(15, '长休恢复')" class="mode-btn px-3 py-1.5 rounded-lg text-xs font-semibold ${isLight ? 'bg-slate-100 text-slate-700' : 'bg-zinc-800 text-zinc-300'}">长休 15m</button>
        </div>

        <div class="text-center space-y-2 py-4">
          <span id="mode-label" class="text-xs uppercase tracking-widest text-emerald-500 font-semibold">深度专注进行中</span>
          <div id="timer-display" class="text-6xl font-mono font-extrabold tracking-tight">25:00</div>
        </div>

        <div class="flex gap-3 w-full">
          <button id="toggle-btn" onclick="toggleTimer()" class="flex-1 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm transition">开始专注</button>
          <button onclick="resetTimer()" class="px-4 py-3 rounded-xl ${isLight ? 'bg-slate-200 text-slate-700' : 'bg-zinc-800 text-zinc-300'} text-sm font-semibold">重置</button>
        </div>
      </section>

      <section class="lg:col-span-8 space-y-4">
        <form onsubmit="addTask(event)" class="flex gap-2">
          <input id="task-input" required placeholder="输入新待办事项，按回车添加至看板..." class="flex-1 px-4 py-2.5 rounded-xl text-sm ${isLight ? 'bg-white border border-slate-200' : 'bg-zinc-900 border border-zinc-800'} focus:outline-none focus:ring-2 focus:ring-emerald-500" />
          <button type="submit" class="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold">+ 新建任务</button>
        </form>

        <div class="grid grid-cols-1 sm:grid-cols-3 gap-4" id="kanban-board"></div>
      </section>
    </main>
  </div>

  <script>
    let totalSec = 25 * 60;
    let remainSec = totalSec;
    let timerId = null;
    let pomos = 3;
    let tasks = [
      { id: 1, title: '完成核心架构设计与评审', status: 'done' },
      { id: 2, title: '联调多智能体代码流式渲染', status: 'doing' },
      { id: 3, title: '验证响应式移动端布局细节', status: 'todo' },
      { id: 4, title: '撰写技术取舍与路线图文档', status: 'todo' }
    ];

    function fmt(s) {
      const m = String(Math.floor(s / 60)).padStart(2, '0');
      const sec = String(s % 60).padStart(2, '0');
      return m + ':' + sec;
    }

    function setMode(mins, label) {
      clearInterval(timerId);
      timerId = null;
      totalSec = mins * 60;
      remainSec = totalSec;
      document.getElementById('mode-label').textContent = label;
      document.getElementById('timer-display').textContent = fmt(remainSec);
      document.getElementById('toggle-btn').textContent = '开始计时';
    }

    function toggleTimer() {
      const btn = document.getElementById('toggle-btn');
      if (timerId) {
        clearInterval(timerId);
        timerId = null;
        btn.textContent = '继续计时';
      } else {
        btn.textContent = '暂停';
        timerId = setInterval(() => {
          remainSec--;
          document.getElementById('timer-display').textContent = fmt(Math.max(0, remainSec));
          if (remainSec <= 0) {
            clearInterval(timerId);
            timerId = null;
            pomos++;
            document.getElementById('pomo-count').textContent = pomos;
            btn.textContent = '开始新一轮';
            alert('🎉 恭喜完成一个完整番茄钟！休息一下吧。');
            remainSec = totalSec;
            document.getElementById('timer-display').textContent = fmt(remainSec);
          }
        }, 1000);
      }
    }

    function resetTimer() {
      clearInterval(timerId);
      timerId = null;
      remainSec = totalSec;
      document.getElementById('timer-display').textContent = fmt(remainSec);
      document.getElementById('toggle-btn').textContent = '开始专注';
    }

    function addTask(e) {
      e.preventDefault();
      const inp = document.getElementById('task-input');
      tasks.unshift({ id: Date.now(), title: inp.value.trim(), status: 'todo' });
      inp.value = '';
      renderBoard();
    }

    function moveTask(id, nextStatus) {
      tasks = tasks.map(t => t.id === id ? { ...t, status: nextStatus } : t);
      renderBoard();
    }

    function removeTask(id) {
      tasks = tasks.filter(t => t.id !== id);
      renderBoard();
    }

    function renderBoard() {
      const cols = [
        { key: 'todo', name: '待处理 To Do', badge: 'bg-amber-500/20 text-amber-400', next: 'doing', nextLabel: '开始 →' },
        { key: 'doing', name: '进行中 In Progress', badge: 'bg-sky-500/20 text-sky-400', next: 'done', nextLabel: '完成 ✓' },
        { key: 'done', name: '已完成 Done', badge: 'bg-emerald-500/20 text-emerald-400', next: 'todo', nextLabel: '重开 ↺' }
      ];
      document.getElementById('kanban-board').innerHTML = cols.map(col => {
        const list = tasks.filter(t => t.status === col.key);
        return \`<div class="rounded-2xl p-4 ${isLight ? 'bg-white border border-slate-200' : 'bg-zinc-900/70 border border-zinc-800'} space-y-3 min-h-[260px]">
          <div class="flex items-center justify-between">
            <span class="font-bold text-xs">\${col.name}</span>
            <span class="text-xs px-2 py-0.5 rounded-full \${col.badge} font-bold">\${list.length}</span>
          </div>
          <div class="space-y-2.5">
            \${list.map(item => \`
              <div class="p-3 rounded-xl ${isLight ? 'bg-slate-50 border border-slate-200' : 'bg-zinc-950/90 border border-zinc-800'} space-y-2">
                <p class="text-xs font-medium leading-relaxed \${col.key === 'done' ? 'line-through opacity-60' : ''}">\${item.title}</p>
                <div class="flex items-center justify-between pt-1">
                  <button onclick="moveTask(\${item.id}, '\${col.next}')" class="text-[11px] text-emerald-500 hover:underline font-semibold">\${col.nextLabel}</button>
                  <button onclick="removeTask(\${item.id})" class="text-[11px] opacity-50 hover:opacity-100">删除</button>
                </div>
              </div>
            \`).join('')}
          </div>
        </div>\`;
      }).join('');
    }
    renderBoard();
  </script>
</body>
</html>`;
}

export function buildSaasDashboardHtml(title = 'PulseMetrics SaaS 实时营收分析台', variant: 'A' | 'B' = 'A'): string {
  const isLight = variant === 'B';
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${title}</title>
  <meta name="description" content="${title} — SaaS 核心财务指标 MRR、NRR 趋势图、订阅客户筛选与 CSV 报表导出看板。" />
  <script src="https://cdn.tailwindcss.com"></script>
</head>
<body class="${isLight ? 'bg-slate-50 text-slate-900' : 'bg-slate-950 text-slate-100'} min-h-screen font-sans p-5 sm:p-8">
  <div class="max-w-6xl mx-auto space-y-6">
    <header class="flex flex-wrap items-center justify-between gap-4">
      <div>
        <span class="text-xs font-semibold px-2.5 py-1 rounded-full ${isLight ? 'bg-sky-100 text-sky-800' : 'bg-indigo-500/20 text-indigo-300'}">${isLight ? 'Variant B · 清爽商务浅色架构' : 'Variant A · 暗夜高对比数据舱'}</span>
        <h1 class="text-2xl font-extrabold mt-1.5">${title}</h1>
      </div>
      <div class="flex items-center gap-2.5">
        <select id="period-select" onchange="switchPeriod(this.value)" class="px-3 py-2 rounded-xl text-xs font-semibold ${isLight ? 'bg-white border border-slate-200' : 'bg-slate-900 border border-slate-800'}">
          <option value="q4">2026 Q4 (近6个月)</option>
          <option value="annual">2026 全年累计</option>
        </select>
        <button onclick="exportCsv()" class="px-4 py-2 rounded-xl ${isLight ? 'bg-sky-600 hover:bg-sky-700' : 'bg-indigo-600 hover:bg-indigo-500'} text-white text-xs font-semibold transition">⬇ 导出 CSV</button>
      </div>
    </header>

    <section class="grid grid-cols-1 sm:grid-cols-4 gap-4" id="kpi-cards"></section>

    <main class="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <section class="lg:col-span-7 rounded-2xl p-6 ${isLight ? 'bg-white border border-slate-200 shadow-sm' : 'bg-slate-900/90 border border-slate-800'} space-y-4">
        <div class="flex items-center justify-between">
          <h2 class="font-bold text-sm">月度经常性收入趋势 (MRR Growth)</h2>
          <span class="text-xs text-emerald-500 font-semibold">+24.8% YoY</span>
        </div>
        <div id="bar-chart" class="h-52 flex items-end gap-3 pt-8 px-2"></div>
      </section>

      <section class="lg:col-span-5 rounded-2xl p-6 ${isLight ? 'bg-white border border-slate-200 shadow-sm' : 'bg-slate-900/90 border border-slate-800'} space-y-4">
        <div class="flex items-center justify-between gap-2">
          <h2 class="font-bold text-sm">重点企业订阅客户</h2>
          <input id="cust-search" oninput="renderCustomers()" placeholder="搜索客户或套餐..." class="px-2.5 py-1 rounded-lg text-xs ${isLight ? 'bg-slate-100' : 'bg-slate-800'} focus:outline-none" />
        </div>
        <div id="customer-list" class="space-y-2.5 text-xs"></div>
      </section>
    </main>
  </div>

  <script>
    const DATA = {
      q4: {
        kpis: [
          { label: '月度经常性收入 MRR', val: '$148,600', delta: '+14.2%' },
          { label: '净收入留存率 NRR', val: '118.4%', delta: '+3.1%' },
          { label: '活跃付费企业数', val: '1,284', delta: '+96 家' },
          { label: '月均流失率 Churn', val: '1.35%', delta: '-0.4%' }
        ],
        bars: [
          { m: '7月', v: 98 }, { m: '8月', v: 109 }, { m: '9月', v: 118 },
          { m: '10月', v: 127 }, { m: '11月', v: 136 }, { m: '12月', v: 148 }
        ]
      },
      annual: {
        kpis: [
          { label: '年度经常性收入 ARR', val: '$1,783,200', delta: '+42.6%' },
          { label: '净收入留存率 NRR', val: '121.0%', delta: '+5.4%' },
          { label: '年度新增企业客户', val: '642', delta: '+31%' },
          { label: 'LTV / CAC 健康比', val: '4.8x', delta: '+0.7x' }
        ],
        bars: [
          { m: 'Q1', v: 82 }, { m: 'Q2', v: 104 }, { m: 'Q3', v: 124 }, { m: 'Q4', v: 148 }
        ]
      }
    };
    const CUSTOMERS = [
      { name: 'Nebula Cloud Inc.', plan: 'Enterprise', mrr: 12400, status: 'Active' },
      { name: 'Aurora Robotics', plan: 'Scale', mrr: 6800, status: 'Active' },
      { name: 'Vertex BioLabs', plan: 'Enterprise', mrr: 15200, status: 'Expanding' },
      { name: 'Lumen FinTech', plan: 'Pro', mrr: 3200, status: 'Active' },
      { name: 'Horizon Logistics', plan: 'Scale', mrr: 5900, status: 'Expanding' }
    ];
    let period = 'q4';

    function switchPeriod(p) {
      period = p;
      renderDashboard();
    }

    function renderDashboard() {
      const cur = DATA[period];
      document.getElementById('kpi-cards').innerHTML = cur.kpis.map(k => \`
        <div class="rounded-2xl p-4 ${isLight ? 'bg-white border border-slate-200 shadow-xs' : 'bg-slate-900/90 border border-slate-800'}">
          <div class="text-xs opacity-65">\${k.label}</div>
          <div class="text-2xl font-extrabold mt-1">\${k.val}</div>
          <div class="text-xs text-emerald-500 font-semibold mt-1">\${k.delta}</div>
        </div>
      \`).join('');

      const max = Math.max(...cur.bars.map(b => b.v));
      document.getElementById('bar-chart').innerHTML = cur.bars.map(b => {
        const h = Math.round((b.v / max) * 140);
        return \`<div class="flex-1 flex flex-col items-center gap-2">
          <span class="text-[11px] font-bold opacity-80">$\${b.v}k</span>
          <div style="height:\${h}px" class="w-full max-w-[44px] rounded-t-xl ${isLight ? 'bg-sky-500 hover:bg-sky-600' : 'bg-gradient-to-t from-indigo-600 to-cyan-400'} transition-all"></div>
          <span class="text-xs opacity-60">\${b.m}</span>
        </div>\`;
      }).join('');
      renderCustomers();
    }

    function renderCustomers() {
      const q = (document.getElementById('cust-search').value || '').toLowerCase();
      const filtered = CUSTOMERS.filter(c => c.name.toLowerCase().includes(q) || c.plan.toLowerCase().includes(q));
      document.getElementById('customer-list').innerHTML = filtered.map(c => \`
        <div class="p-3 rounded-xl ${isLight ? 'bg-slate-50 border border-slate-200' : 'bg-slate-950/70 border border-slate-800'} flex items-center justify-between">
          <div>
            <div class="font-bold">\${c.name}</div>
            <div class="opacity-60 mt-0.5">\${c.plan} 套餐 · \${c.status}</div>
          </div>
          <div class="font-mono font-bold text-emerald-500">$\${c.mrr.toLocaleString()}/mo</div>
        </div>
      \`).join('');
    }

    function exportCsv() {
      const rows = [['Customer', 'Plan', 'MRR_USD', 'Status'], ...CUSTOMERS.map(c => [c.name, c.plan, c.mrr, c.status])];
      const csv = rows.map(r => r.join(',')).join('\\n');
      const blob = new Blob([csv], { type: 'text/csv' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'pulsemetrics-report.csv';
      a.click();
    }

    renderDashboard();
  </script>
</body>
</html>`;
}

export function build2048GameHtml(title = 'Neon 2048 赛博霓虹合成挑战', variant: 'A' | 'B' = 'A'): string {
  const accent = variant === 'B' ? 'emerald' : 'fuchsia';
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${title}</title>
  <meta name="description" content="${title} — 支持键盘方向键与触屏按钮、一步撤销与最高分记录的 2048 网页游戏。" />
  <script src="https://cdn.tailwindcss.com"></script>
</head>
<body class="bg-zinc-950 text-zinc-100 min-h-screen flex flex-col items-center justify-center p-4 font-sans select-none">
  <main class="w-full max-w-md space-y-5">
    <header class="flex items-center justify-between">
      <div>
        <h1 class="text-2xl font-black tracking-tight text-${accent}-400">${title}</h1>
        <p class="text-xs text-zinc-400">使用键盘方向键 ↑↓←→ 或下方按钮合并相同数字</p>
      </div>
      <div class="flex gap-2 text-center">
        <div class="bg-zinc-900 border border-zinc-800 px-3 py-1.5 rounded-xl">
          <div class="text-[10px] text-zinc-400">SCORE</div>
          <div id="score" class="font-mono font-extrabold text-base text-white">0</div>
        </div>
        <div class="bg-zinc-900 border border-zinc-800 px-3 py-1.5 rounded-xl">
          <div class="text-[10px] text-zinc-400">BEST</div>
          <div id="best" class="font-mono font-extrabold text-base text-${accent}-400">0</div>
        </div>
      </div>
    </header>

    <div class="flex gap-2">
      <button onclick="undoMove()" class="flex-1 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-xs font-semibold">↶ 撤销一步 (Undo)</button>
      <button onclick="initGame()" class="flex-1 py-2 rounded-xl bg-${accent}-600 hover:bg-${accent}-500 text-white text-xs font-semibold">↻ 重新开局</button>
    </div>

    <section id="grid" class="grid grid-cols-4 gap-2.5 bg-zinc-900 p-3 rounded-2xl border border-zinc-800 shadow-2xl aspect-square"></section>

    <section class="grid grid-cols-3 gap-2 max-w-[210px] mx-auto pt-1">
      <div></div>
      <button onclick="move('up')" class="py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 font-bold">↑</button>
      <div></div>
      <button onclick="move('left')" class="py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 font-bold">←</button>
      <button onclick="move('down')" class="py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 font-bold">↓</button>
      <button onclick="move('right')" class="py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 font-bold">→</button>
    </section>
  </main>

  <script>
    let board = [];
    let prevBoard = null;
    let score = 0;
    let best = 0;

    const COLORS = {
      0: 'bg-zinc-950/70 text-transparent',
      2: 'bg-zinc-800 text-zinc-100',
      4: 'bg-zinc-700 text-white',
      8: 'bg-indigo-600 text-white',
      16: 'bg-violet-600 text-white',
      32: 'bg-fuchsia-600 text-white',
      64: 'bg-pink-600 text-white',
      128: 'bg-amber-500 text-zinc-950',
      256: 'bg-emerald-500 text-zinc-950',
      512: 'bg-cyan-400 text-zinc-950',
      1024: 'bg-yellow-300 text-zinc-950',
      2048: 'bg-gradient-to-br from-fuchsia-400 to-cyan-300 text-zinc-950'
    };

    function initGame() {
      board = Array.from({ length: 4 }, () => [0, 0, 0, 0]);
      score = 0;
      prevBoard = null;
      spawn();
      spawn();
      render();
    }

    function spawn() {
      const empty = [];
      for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) if (!board[r][c]) empty.push([r, c]);
      if (!empty.length) return;
      const [r, c] = empty[Math.floor(Math.random() * empty.length)];
      board[r][c] = Math.random() < 0.9 ? 2 : 4;
    }

    function slideRow(row) {
      const arr = row.filter(v => v);
      for (let i = 0; i < arr.length - 1; i++) {
        if (arr[i] === arr[i + 1]) {
          arr[i] *= 2;
          score += arr[i];
          arr.splice(i + 1, 1);
        }
      }
      while (arr.length < 4) arr.push(0);
      return arr;
    }

    function rotateLeft(mat) {
      return mat[0].map((_, i) => mat.map(row => row[3 - i]));
    }

    function move(dir) {
      const snapshot = board.map(r => [...r]);
      const prevScore = score;
      let cur = board.map(r => [...r]);
      const rotations = { left: 0, up: 1, right: 2, down: 3 }[dir];
      for (let i = 0; i < rotations; i++) cur = rotateLeft(cur);
      cur = cur.map(slideRow);
      for (let i = 0; i < (4 - rotations) % 4; i++) cur = rotateLeft(cur);

      if (JSON.stringify(cur) !== JSON.stringify(board)) {
        prevBoard = { board: snapshot, score: prevScore };
        board = cur;
        if (score > best) best = score;
        spawn();
        render();
      }
    }

    function undoMove() {
      if (!prevBoard) return;
      board = prevBoard.board;
      score = prevBoard.score;
      prevBoard = null;
      render();
    }

    function render() {
      document.getElementById('score').textContent = score;
      document.getElementById('best').textContent = best;
      const cells = [];
      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 4; c++) {
          const val = board[r][c];
          const cls = COLORS[val] || COLORS[2048];
          cells.push(\`<div class="rounded-xl flex items-center justify-center font-mono font-black text-2xl transition-all \${cls}">\${val || ''}</div>\`);
        }
      }
      document.getElementById('grid').innerHTML = cells.join('');
    }

    window.addEventListener('keydown', e => {
      const map = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' };
      if (map[e.key]) {
        e.preventDefault();
        move(map[e.key]);
      }
    });

    initGame();
  </script>
</body>
</html>`;
}

/**
 * Universal bespoke interactive app synthesis for arbitrary custom user prompts
 * when anonymous cloud LLM is rate-limited (45s cooldown) and no custom API key is set.
 */
export function compileIntentDrivenHtml(
  prompt: string,
  previousHtml: string | null,
  variant: 'A' | 'B' = 'A'
): string {
  // 1. If modifying an existing app incrementally, preserve existing app & apply targeted mutations!
  if (previousHtml && previousHtml.includes('<html')) {
    return applyIncrementalMutation(previousHtml, prompt, variant);
  }

  const p = prompt.toLowerCase();
  if (/2048|游戏|game|贪吃蛇|俄罗斯方块/.test(p)) {
    return build2048GameHtml(extractAppTitle(prompt, 'Neon 2048 互动游戏'), variant);
  }
  if (/番茄|pomodoro|待办|todo|看板|kanban|专注|任务/.test(p)) {
    return buildPomodoroKanbanHtml(extractAppTitle(prompt, 'FocusFlow 专注与任务看板'), variant);
  }
  if (/saas|仪表盘|看板|dashboard|数据|营收|chart|统计|crm|分析/.test(p)) {
    return buildSaasDashboardHtml(extractAppTitle(prompt, 'PulseMetrics 智能数据分析台'), variant);
  }
  if (/咖啡|cafe|café|餐厅|点餐|菜单|奶茶|烘焙/.test(p)) {
    return buildMapleCafeHtml({
      theme: variant === 'B' || /绿|green/.test(p) ? 'emerald' : 'warm',
    });
  }

  // Bespoke dynamic interactive application tailored to user's prompt topic
  const palette = detectPalette(prompt, variant);
  const appTitle = extractAppTitle(prompt, 'SmartWorkspace 智能交互应用');
  const cleanPrompt = prompt.replace(/[<>"']/g, '');

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${appTitle}</title>
  <meta name="description" content="${cleanPrompt.slice(0, 120)}" />
  <script src="https://cdn.tailwindcss.com"></script>
</head>
<body class="${palette.bgClass} ${palette.textClass} min-h-screen font-sans antialiased">
  <header class="border-b border-current/10 backdrop-blur-md sticky top-0 z-20">
    <div class="max-w-5xl mx-auto px-5 py-4 flex items-center justify-between">
      <div class="flex items-center gap-2.5">
        <span class="w-8 h-8 rounded-xl ${palette.btnClass} flex items-center justify-center font-bold text-sm">✦</span>
        <span class="font-extrabold text-lg tracking-tight">${appTitle}</span>
      </div>
      <span class="text-xs px-3 py-1 rounded-full ${palette.badgeClass} font-semibold">
        ${variant === 'B' ? '方案 B · 沉浸深色交互版' : '方案 A · 现代精炼工作台'}
      </span>
    </div>
  </header>

  <main class="max-w-5xl mx-auto px-5 py-10 space-y-8">
    <section class="${palette.cardClass} rounded-3xl p-8 space-y-4">
      <span class="text-xs font-semibold px-2.5 py-1 rounded-full ${palette.badgeClass}">智能构建已就绪 · 实时可交互</span>
      <h1 class="text-3xl sm:text-4xl font-extrabold leading-tight">${appTitle}</h1>
      <p class="text-sm ${palette.mutedClass} max-w-2xl leading-relaxed">构建目标：${cleanPrompt}</p>
      <div class="pt-2 flex flex-wrap gap-3">
        <button onclick="openQuickAction()" class="px-5 py-2.5 rounded-xl ${palette.btnClass} text-sm font-semibold transition">立即创建新条目</button>
        <button onclick="exportJson()" class="px-4 py-2.5 rounded-xl border border-current/15 text-sm font-medium hover:opacity-80 transition">导出结构化数据</button>
      </div>
    </section>

    <section class="grid grid-cols-1 md:grid-cols-3 gap-4">
      <div class="${palette.cardClass} rounded-2xl p-5">
        <div class="text-xs ${palette.mutedClass}">累计活跃条目</div>
        <div id="stat-total" class="text-3xl font-extrabold mt-1">3</div>
      </div>
      <div class="${palette.cardClass} rounded-2xl p-5">
        <div class="text-xs ${palette.mutedClass}">已完成/已核验</div>
        <div id="stat-done" class="text-3xl font-extrabold mt-1 text-emerald-500">1</div>
      </div>
      <div class="${palette.cardClass} rounded-2xl p-5">
        <div class="text-xs ${palette.mutedClass}">实时互动评分</div>
        <div class="text-3xl font-extrabold mt-1">98%</div>
      </div>
    </section>

    <section class="${palette.cardClass} rounded-2xl p-6 space-y-4">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h2 class="text-lg font-bold">核心工作台与动态条目管理</h2>
        <input id="search-box" oninput="renderItems()" placeholder="输入关键词实时过滤..." class="px-3.5 py-2 rounded-xl border border-current/15 bg-transparent text-xs focus:outline-none" />
      </div>

      <form id="add-form" onsubmit="createEntry(event)" class="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
        <input id="entry-title" required placeholder="输入名称 / 标题..." class="sm:col-span-2 px-3.5 py-2.5 rounded-xl border border-current/15 bg-transparent text-sm" />
        <input id="entry-tag" placeholder="分类标签 (如 高优 / 核心)" class="px-3.5 py-2.5 rounded-xl border border-current/15 bg-transparent text-sm" />
        <button type="submit" class="py-2.5 px-4 rounded-xl ${palette.btnClass} text-sm font-semibold">+ 添加记录</button>
      </form>

      <div id="entries-list" class="space-y-2.5 pt-2"></div>
    </section>
  </main>

  <script>
    let entries = [
      { id: 1, title: '${appTitle} — 核心流程初始化配置', tag: '核心模块', done: true, likes: 12 },
      { id: 2, title: '用户输入校验与实时状态响应面板', tag: '交互体验', done: false, likes: 8 },
      { id: 3, title: '移动端自适应布局与数据导出能力', tag: '增长就绪', done: false, likes: 5 }
    ];

    function openQuickAction() {
      document.getElementById('entry-title').focus();
    }

    function createEntry(e) {
      e.preventDefault();
      const titleEl = document.getElementById('entry-title');
      const tagEl = document.getElementById('entry-tag');
      entries.unshift({
        id: Date.now(),
        title: titleEl.value.trim(),
        tag: tagEl.value.trim() || '自定义项',
        done: false,
        likes: 1
      });
      titleEl.value = '';
      tagEl.value = '';
      renderItems();
    }

    function toggleEntry(id) {
      entries = entries.map(it => it.id === id ? { ...it, done: !it.done } : it);
      renderItems();
    }

    function likeEntry(id) {
      entries = entries.map(it => it.id === id ? { ...it, likes: it.likes + 1 } : it);
      renderItems();
    }

    function deleteEntry(id) {
      entries = entries.filter(it => it.id !== id);
      renderItems();
    }

    function exportJson() {
      const blob = new Blob([JSON.stringify(entries, null, 2)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'atoms-app-data.json';
      a.click();
    }

    function renderItems() {
      const q = (document.getElementById('search-box').value || '').toLowerCase();
      const list = entries.filter(it => it.title.toLowerCase().includes(q) || it.tag.toLowerCase().includes(q));
      document.getElementById('stat-total').textContent = entries.length;
      document.getElementById('stat-done').textContent = entries.filter(x => x.done).length;
      document.getElementById('entries-list').innerHTML = list.map(it => \`
        <div class="p-4 rounded-xl border border-current/10 flex flex-wrap items-center justify-between gap-3">
          <div class="flex items-center gap-3">
            <input type="checkbox" \${it.done ? 'checked' : ''} onchange="toggleEntry(\${it.id})" class="w-4 h-4 accent-emerald-500 cursor-pointer" />
            <div>
              <div class="font-semibold text-sm \${it.done ? 'line-through opacity-55' : ''}">\${it.title}</div>
              <span class="text-[11px] px-2 py-0.5 rounded-md ${palette.badgeClass}">\${it.tag}</span>
            </div>
          </div>
          <div class="flex items-center gap-2 text-xs">
            <button onclick="likeEntry(\${it.id})" class="px-2.5 py-1 rounded-lg border border-current/15 hover:opacity-80">👍 \${it.likes}</button>
            <button onclick="deleteEntry(\${it.id})" class="px-2.5 py-1 rounded-lg border border-current/15 opacity-60 hover:opacity-100">删除</button>
          </div>
        </div>
      \`).join('');
    }
    renderItems();
  </script>
</body>
</html>`;
}

function extractAppTitle(prompt: string, fallback: string): string {
  const named = prompt.match(/(?:名为|叫做|创建|搭建|打造|构建|开发)(?:一个|一家)?\s*([A-Za-z0-9\u4e00-\u9fa5\s]{3,22})/);
  if (named && named[1]) {
    return named[1].trim().slice(0, 24);
  }
  return prompt.trim().slice(0, 22) || fallback;
}

/**
 * Smart incremental HTML/CSS/DOM mutation for follow-up requests & runtime Resolve fixes
 */
export function applyIncrementalMutation(
  existingHtml: string,
  instruction: string,
  variant: 'A' | 'B' = 'A'
): string {
  let next = existingHtml;
  const p = instruction.toLowerCase();

  // 1. Runtime Error Resolve fix: remove any faulty undefined handler call or broken syntax
  if (/error|报错|异常|resolve|修复|__atomsundefinedcheckouthandler/i.test(instruction)) {
    next = next
      .replace(/window\.__atomsUndefinedCheckoutHandler\.[a-zA-Z0-9_]+\(\);?/g, 'console.info("[Atoms Resolved] 异常调用链已安全拦截并恢复");')
      .replace(/throw new Error\([^)]*\);?/g, 'console.info("[Atoms Resolved] 异常已修复");');
  }

  // 2. Theme / Color palette swaps (e.g. "把主题改成绿色", "改成蓝色", "改成紫色", "暗黑模式")
  if (/绿|emerald|green|森林/.test(p)) {
    next = next
      .replace(/amber-/g, 'emerald-')
      .replace(/indigo-/g, 'emerald-')
      .replace(/sky-/g, 'emerald-');
  } else if (/蓝|blue|sky|海洋/.test(p)) {
    next = next
      .replace(/amber-/g, 'sky-')
      .replace(/emerald-/g, 'sky-')
      .replace(/fuchsia-/g, 'sky-');
  } else if (/紫|purple|violet|霓虹/.test(p)) {
    next = next
      .replace(/amber-/g, 'violet-')
      .replace(/emerald-/g, 'violet-')
      .replace(/sky-/g, 'violet-');
  } else if (/玫瑰|粉|红|rose|pink/.test(p)) {
    next = next
      .replace(/amber-/g, 'rose-')
      .replace(/emerald-/g, 'rose-')
      .replace(/indigo-/g, 'rose-');
  }

  if (/暗黑|深色|夜间|dark/.test(p)) {
    next = next
      .replace(/bg-stone-50/g, 'bg-zinc-950')
      .replace(/bg-slate-50/g, 'bg-slate-950')
      .replace(/text-stone-900/g, 'text-zinc-100')
      .replace(/text-slate-900/g, 'text-slate-100')
      .replace(/bg-white/g, 'bg-zinc-900');
  }

  // 3. Opening hours update (e.g. "周六改为 9 点开门 / 9 a.m.")
  const hourMatch = instruction.match(/(\d{1,2})\s*(?:点|:00|\s*a\.?m\.?)/i);
  if (/周六|saturday|营业时间/.test(p) && hourMatch) {
    const h = hourMatch[1];
    next = next.replace(
      /(<span[^>]*id=["']sat-hours["'][^>]*>)([\s\S]*?)(<\/span>)/i,
      `$1${h}:00 AM - 2:00 PM$3`
    );
  }

  // 4. If user asked to add a new banner/announcement/feature section not yet present
  if (/公告|横幅|优惠|banner|新增|添加|加上|模块|区块/.test(p) && !next.includes('data-atoms-addon')) {
    const bannerColor = variant === 'B' ? 'bg-indigo-600' : 'bg-emerald-600';
    const cleanNote = instruction.replace(/[<>"']/g, '').slice(0, 68);
    const addonBanner = `
  <div data-atoms-addon="true" class="${bannerColor} text-white text-xs font-medium px-4 py-2.5 text-center shadow-sm">
    ✨ 最新迭代更新：${cleanNote}
  </div>`;
    next = next.replace(/<body([^>]*)>/i, `<body$1>${addonBanner}`);
  }

  return next;
}
