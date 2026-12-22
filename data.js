const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
function resize() { canvas.width = window.innerWidth; canvas.height = window.innerHeight; }
window.addEventListener('resize', resize); resize();

let saveData = JSON.parse(localStorage.getItem('ballBlastSave_v3')) || {
    level: 1, coins: 300, gems: 30, skips: 3, highScore: 0,
    fireRateLvl: 1, powerLvl: 1, equippedWeapon: 'cannon', equippedDrone: 'none',
    inv: { cannon: 1, boomerang: 0, saw: 0, missile: 0, shield: 0, shockwave: 0, helper: 0, laser: 0, meteor: 0, drone_jet: 0, drone_cat: 0, drone_magic: 0 }
};

function saveGame() { localStorage.setItem('ballBlastSave_v3', JSON.stringify(saveData)); updateUI(); }

const WEAPONS = {
    cannon:    { body: '#f97316', barrel: '#5c6268', bullet: '#ff9800' },
    boomerang: { body: '#38bdf8', barrel: '#0284c7', bullet: '#7dd3fc' },
    saw:       { body: '#f43f5e', barrel: '#881337', bullet: '#fda4af' },
    missile:   { body: '#a855f7', barrel: '#581c87', bullet: '#e879f9' }
};

const INV_CATALOG = [
    { section: 'Abilities', items: [
        { id: 'shield', name: 'درع الحماية', icon: '🛡️', max: 10, cost: 100 },
        { id: 'shockwave', name: 'موجة صدمة', icon: '🌙', max: 10, cost: 150 },
        { id: 'helper', name: 'مدة التعزيز', icon: '⏱️', max: 10, cost: 200 }
    ]},
    { section: 'Weapons', items: [
        { id: 'cannon', name: 'المدفع', icon: '💣', max: 25, cost: 80 },
        { id: 'boomerang', name: 'بوميرانغ', icon: '🪃', max: 10, cost: 200 },
        { id: 'saw', name: 'منشار', icon: '⚙️', max: 10, cost: 300 },
        { id: 'missile', name: 'صواريخ', icon: '🚀', max: 10, cost: 400 }
    ]},
    { section: 'Ultimates', items: [
        { id: 'laser', name: 'ليزر', icon: '🔦', max: 10, cost: 350 },
        { id: 'meteor', name: 'قذائف', icon: '☄️', max: 10, cost: 450 }
    ]},
    { section: 'Drones', items: [
        { id: 'drone_jet', name: 'مقاتل', icon: '🛸', max: 10, cost: 250 },
        { id: 'drone_cat', name: 'قط', icon: '🐱', max: 10, cost: 350 },
        { id: 'drone_magic', name: 'ساحر', icon: '🎩', max: 10, cost: 500 }
    ]}
];

function switchTab(tab) {
    ['main-menu', 'shop-screen', 'inventory-screen'].forEach(id => document.getElementById(id).classList.add('hidden'));
    document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
    if (tab === 'shop') { document.getElementById('shop-screen').classList.remove('hidden'); document.getElementById('nav-shop').classList.add('active'); }
    else if (tab === 'inventory') { document.getElementById('inventory-screen').classList.remove('hidden'); document.getElementById('nav-inventory').classList.add('active'); renderInventory(); }
    else { document.getElementById('main-menu').classList.remove('hidden'); document.getElementById('nav-battle').classList.add('active'); }
}

function upgrade(type) {
    let cost = type === 'fireRate' ? saveData.fireRateLvl * 50 : saveData.powerLvl * 50;
    if (saveData.coins >= cost) { saveData.coins -= cost; if (type === 'fireRate') saveData.fireRateLvl++; else saveData.powerLvl++; saveGame(); }
}

function buyPack(type, amount, gemCost) {
    if (saveData.gems >= gemCost) { saveData.gems -= gemCost; saveData[type] += amount; saveGame(); alert(`تمت إضافة ${amount} بنجاح!`); }
    else alert('الألماس غير كافٍ!');
}

function openChest(mode) {
    if (mode === 'free') watchAdForReward('chest', 1);
    else if (saveData.gems >= 100) { saveData.gems -= 100; giveChestReward(); }
    else alert('تحتاج إلى 100 ألماسة!');
}

function giveChestReward() {
    let c = Math.floor(Math.random() * 200) + 100, g = Math.floor(Math.random() * 30) + 10;
    saveData.coins += c; saveData.gems += g; saveGame();
    alert(`🎉 فتح الصندوق! ربحت ${c} عملة و ${g} ألماسة!`);
}

function watchAdForReward(type, amount) {
    if (saveData.skips > 0 && type !== 'skips') { saveData.skips--; applyReward(type, amount); alert('🎟️ تم استخدام بطاقة Skip\'it!'); return; }
    showCustomRewardAd(() => applyReward(type, amount));
}

function applyReward(type, amount) { if (type === 'chest') giveChestReward(); else { saveData[type] += amount; saveGame(); } }

function interactInvItem(id, cost, max) {
    let lvl = saveData.inv[id] || 0;
    if (lvl > 0) { if (WEAPONS[id]) saveData.equippedWeapon = id; if (id.startsWith('drone_')) saveData.equippedDrone = id; }
    if (lvl < max && saveData.coins >= cost) {
        saveData.coins -= cost; saveData.inv[id] = lvl + 1;
        if (WEAPONS[id]) saveData.equippedWeapon = id; if (id.startsWith('drone_')) saveData.equippedDrone = id;
    }
    saveGame(); renderInventory();
}

function renderInventory() {
    const container = document.getElementById('inventory-list'); container.innerHTML = '';
    INV_CATALOG.forEach(sec => {
        let html = `<div class="inv-section">${sec.section}</div><div class="${sec.items.length === 4 ? 'grid-4' : 'grid-3'}">`;
        sec.items.forEach(item => {
            let lvl = saveData.inv[item.id] || 0, isEq = (saveData.equippedWeapon === item.id) || (saveData.equippedDrone === item.id);
            html += `<div class="inv-card ${isEq ? 'equipped' : ''} ${lvl === 0 ? 'locked' : ''}" onclick="interactInvItem('${item.id}', ${item.cost}, ${item.max})">
                ${isEq ? '<div class="check-badge">✔️</div>' : ''}<div class="inv-icon">${item.icon}</div>
                <div class="inv-lvl">${lvl}/${item.max}</div><div class="inv-cost">${lvl < item.max ? '🪙' + item.cost : 'MAX'}</div></div>`;
        });
        container.innerHTML += html + `</div>`;
    });
}

function handleMenuTouch(e) { if (typeof gameState !== 'undefined' && gameState === 'MENU') { startGame(); handleMove(e.clientX); } }

function updateUI() {
    document.getElementById('coins-display').innerText = saveData.coins;
    document.getElementById('gems-display').innerText = saveData.gems;
    document.getElementById('skips-display').innerText = saveData.skips;
    document.getElementById('highscore-display').innerText = `HIGHSCORE: ${saveData.highScore || 0}`;
    document.getElementById('level-title').innerText = `LEVEL ${saveData.level || 1}`;
    document.getElementById('lvl-fireRate').innerText = `LVL ${saveData.fireRateLvl}`;
    document.getElementById('cost-fireRate').innerText = `⬆️ 🪙 ${saveData.fireRateLvl * 50}`;
    document.getElementById('lvl-power').innerText = `LVL ${saveData.powerLvl}`;
    document.getElementById('cost-power').innerText = `⬆️ 🪙 ${saveData.powerLvl * 50}`;
}
