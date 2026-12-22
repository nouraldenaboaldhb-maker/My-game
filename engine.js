let gameState = 'MENU', score = 0, sessionCoins = 0, frameCount = 0, shakeTime = 0, rocksToSpawn = 0;
let victoryTimer = null, gameOverTimer = null, shieldTimer = 0, laserTimer = 0;
let skillCD = { shield: 0, shockwave: 0, laser: 0, meteor: 0 };
let hasRevived = false, reviveInterval = null;

const uiElements = {
    get scoreDisplay() { return document.getElementById('score-display'); },
    get coinsDisplay() { return document.getElementById('coins-display'); },
    get skillsBar() { return document.getElementById('skills-bar'); },
    btns: {},
    cds: {}
};

function cacheSkillButtons() {
    ['shield', 'shockwave', 'laser', 'meteor'].forEach(sk => {
        if (!uiElements.btns[sk]) uiElements.btns[sk] = document.getElementById('btn-' + sk);
        if (!uiElements.cds[sk]) uiElements.cds[sk] = document.getElementById('cd-' + sk);
    });
}

let lastScoreText = '', lastSkillSec = { shield: -1, shockwave: -1, laser: -1, meteor: -1 };
let lastShootSoundTime = 0;

const FLOOR_OFFSET = 75;
const player = { x: canvas.width / 2, y: canvas.height - FLOOR_OFFSET - 18, wheelAngle: 0, targetX: canvas.width / 2 };
let bullets = [], rocks = [], particles = [], coinsDrops = [], powerups = [];
let activeBuffs = { mini: 0, freeze: 0, spread: 0 };

function resizePlayer() {
    player.y = canvas.height - FLOOR_OFFSET - 18;
}
window.addEventListener('resize', resizePlayer);

let isTouching = false;
function handleMove(clientX) {
    if (gameState === 'PLAYING') {
        player.targetX = Math.max(35, Math.min(canvas.width - 35, clientX));
    }
}

window.addEventListener('touchstart', (e) => {
    if (typeof initAudio === 'function') initAudio();
    isTouching = true;
    handleMove(e.touches[0].clientX);
}, { passive: true });

window.addEventListener('touchmove', (e) => {
    if (gameState === 'PLAYING') {
        e.preventDefault();
        handleMove(e.touches[0].clientX);
    }
}, { passive: false });

window.addEventListener('touchend', () => { isTouching = false; });
window.addEventListener('mousemove', (e) => { if (isTouching) handleMove(e.clientX); });
window.addEventListener('mousedown', (e) => {
    if (typeof initAudio === 'function') initAudio();
    isTouching = true;
    handleMove(e.clientX);
});
window.addEventListener('mouseup', () => { isTouching = false; });

function startGame() {
    clearTimeout(victoryTimer);
    clearTimeout(gameOverTimer);
    clearInterval(reviveInterval);
    if (typeof initAudio === 'function') initAudio();
    ['main-menu', 'shop-screen', 'inventory-screen', 'bottom-nav', 'game-over', 'victory-screen', 'revive-screen'].forEach(id => {
        let el = document.getElementById(id);
        if (el) el.classList.add('hidden');
    });
    gameState = 'PLAYING';
    if (typeof startMusic === 'function') startMusic();
    score = 0; sessionCoins = 0; frameCount = 0; shieldTimer = 0; laserTimer = 0; hasRevived = false;
    lastScoreText = '';
    skillCD = { shield: 0, shockwave: 0, laser: 0, meteor: 0 };
    lastSkillSec = { shield: -1, shockwave: -1, laser: -1, meteor: -1 };
    rocksToSpawn = 25 + ((saveData.level || 1) * 4);
    bullets = []; rocks = []; particles = []; coinsDrops = []; powerups = [];
    activeBuffs = { mini: 0, freeze: 0, spread: 0 };
    player.x = canvas.width / 2; player.targetX = player.x;
    resizePlayer();
    initSkillsBarVisibility();
    spawnRock();
    rocksToSpawn--;
}

function generatePolygon(sides) {
    return Array.from({ length: sides }, (_, i) => {
        let a = (i / sides) * Math.PI * 2;
        let d = 0.85 + Math.random() * 0.25;
        return { x: Math.cos(a) * d, y: Math.sin(a) * d };
    });
}

function spawnRock(x, y, radius, hp, customVx) {
    let lvl = saveData.level || 1, wId = saveData.equippedWeapon || 'cannon';
    let pPow = (saveData.powerLvl || 1) + ((saveData.inv[wId] || 1) - 1);
    let lf = Math.min(1, (lvl - 1) / 20);
    let r = radius || (Math.random() * (10 + lf * 10) + 18 + lf * 20);
    let isGiant = (radius === undefined && lvl >= 2 && Math.random() < 0.25);
    if (isGiant) r = Math.min(62, r * 1.35);
    let baseHp = Math.floor((Math.random() * 6 + 6) * (1 + (lvl - 1) * 0.4 + score / 1500) * (1 + pPow * 0.22));
    if (isGiant) baseHp = Math.floor(baseHp * 2.2);
    let maxHp = hp !== undefined ? hp : baseHp;
    let side = Math.random() < 0.5 ? -r : canvas.width + r;
    let spd = 0.65 + lf, hue = Math.floor(Math.random() * 360);

    rocks.push({
        x: x ?? side,
        y: y ?? canvas.height * 0.25,
        vx: customVx ?? (x !== undefined ? (Math.random() - 0.5) * spd * 2.2 : (side < 0 ? spd : -spd)),
        vy: x !== undefined ? -2.5 : -1,
        radius: r, hp: maxHp, maxHp: maxHp,
        color: `hsl(${hue}, 70%, 48%)`,
        shadowColor: `hsl(${hue}, 75%, 30%)`,
        poly: generatePolygon(8), angle: 0,
        vAngle: (Math.random() - 0.5) * 0.04, hitScale: 0
    });
}

function spawnPowerup() {
    const types = [
        { type: 'mini', label: '', color: '#0ea5e9' },
        { type: 'freeze', label: '❄️', color: '#38bdf8' },
        { type: 'spread', label: '', color: '#f59e0b' }
    ];
    let p = types[Math.floor(Math.random() * types.length)];
    powerups.push({ x: Math.random() * (canvas.width - 80) + 40, y: 60, vy: 2, ...p });
}

function createExplosion(x, y, color) {
    shakeTime = 8;
    let count = particles.length > 40 ? 6 : 12;
    for (let i = 0; i < count; i++) {
        particles.push({ x, y, vx: (Math.random() - 0.5) * 10, vy: (Math.random() - 0.5) * 10, size: Math.random() * 6 + 3, color, alpha: 1 });
    }
}

function triggerVictory() {
    gameState = 'VICTORY';
    if (typeof stopMusic === 'function') stopMusic();
    updateSkillsBar(); playSound('victory');
    let lvl = saveData.level || 1;
    sessionCoins += lvl * 50; saveData.coins += sessionCoins; saveData.level = lvl + 1;
    if (score > (saveData.highScore || 0)) saveData.highScore = score;
    saveGame();
    document.getElementById('victory-level-text').innerText = `أكملت المرحلة ${lvl}! جاري الانتقال للمرحلة ${saveData.level}...`;
    document.getElementById('victory-coins').innerText = `إجمالي الربح: ${sessionCoins} 🪙`;
    document.getElementById('victory-double-btn').style.display = 'inline-block';
    document.getElementById('victory-screen').classList.remove('hidden');
    victoryTimer = setTimeout(() => { if (gameState === 'VICTORY') resetToMenu(); }, 2500);
}

function doubleVictoryCoins() {
    clearTimeout(victoryTimer);
    showCustomRewardAd(() => {
        saveData.coins += sessionCoins; saveGame();
        document.getElementById('victory-double-btn').style.display = 'none';
        resetToMenu();
    });
}

function triggerGameOver() {
    if (typeof stopMusic === 'function') stopMusic();
    updateSkillsBar();

    if (!hasRevived) {
        gameState = 'REVIVE';
        let timeLeft = 5;
        document.getElementById('revive-timer-text').innerText = timeLeft;
        document.getElementById('revive-screen').classList.remove('hidden');

        clearInterval(reviveInterval);
        reviveInterval = setInterval(() => {
            timeLeft--;
            document.getElementById('revive-timer-text').innerText = timeLeft;
            if (timeLeft <= 0) {
                declineRevive();
            }
        }, 1000);
        return;
    }

    finalizeGameOver();
}

function acceptRevive() {
    clearInterval(reviveInterval);
    hasRevived = true;
    document.getElementById('revive-screen').classList.add('hidden');

    const resumeGame = () => {
        if (gameState !== 'REVIVE') return;
        gameState = 'PLAYING';
        initSkillsBarVisibility();
        shieldTimer = 300;
        rocks.forEach(r => { if (r.y > canvas.height * 0.45) r.vy = -12; });
        if (typeof startMusic === 'function') startMusic();
    };

    try {
        if (typeof showCustomRewardAd === 'function') {
            showCustomRewardAd(resumeGame);
            setTimeout(resumeGame, 1500);
        } else {
            resumeGame();
        }
    } catch (e) {
        resumeGame();
    }
}

function declineRevive() {
    clearInterval(reviveInterval);
    document.getElementById('revive-screen').classList.add('hidden');
    finalizeGameOver();
}
function finalizeGameOver() {
    gameState = 'GAMEOVER';
    playSound('gameover');
    saveData.coins += sessionCoins;
    if (score > (saveData.highScore || 0)) saveData.highScore = score;
    saveGame();
    gameOverTimer = setTimeout(() => {
        if (gameState === 'GAMEOVER') {
            document.getElementById('final-score').innerText = `النقاط: ${score}`;
            document.getElementById('earned-coins').innerText = `ربحت: ${sessionCoins} عملة`;
            if (typeof checkDailyRewardStatus === 'function') {
                checkDailyRewardStatus();
            } else {
                document.getElementById('double-coins-btn').style.display = sessionCoins > 0 ? 'inline-block' : 'none';
            }
            document.getElementById('game-over').classList.remove('hidden');
            showInterstitialAd();
        }
    }, 1000);
}


function resetToMenu() {
    clearTimeout(victoryTimer); clearTimeout(gameOverTimer); clearInterval(reviveInterval);
    if (typeof stopMusic === 'function') stopMusic();
    document.getElementById('game-over').classList.add('hidden');
    document.getElementById('victory-screen').classList.add('hidden');
    document.getElementById('revive-screen').classList.add('hidden');
    document.getElementById('bottom-nav').classList.remove('hidden');
    updateSkillsBar(); switchTab('battle'); gameState = 'MENU';
}

function initSkillsBarVisibility() {
    cacheSkillButtons();
    if (uiElements.skillsBar) uiElements.skillsBar.classList.remove('hidden');
    ['shield', 'shockwave', 'laser', 'meteor'].forEach(sk => {
        if (uiElements.btns[sk]) {
            uiElements.btns[sk].style.display = (saveData.inv[sk] || 0) > 0 ? 'block' : 'none';
        }
    });
}

function updateSkillsBar() {
    if (!uiElements.skillsBar) return;
    if (gameState !== 'PLAYING') {
        uiElements.skillsBar.classList.add('hidden');
        return;
    }
    cacheSkillButtons();
    ['shield', 'shockwave', 'laser', 'meteor'].forEach(sk => {
        if (!uiElements.btns[sk] || !uiElements.cds[sk]) return;
        if (skillCD[sk] > 0) {
            skillCD[sk]--;
            let sec = Math.ceil(skillCD[sk] / 60);
            if (lastSkillSec[sk] !== sec) {
                lastSkillSec[sk] = sec;
                uiElements.btns[sk].disabled = true;
                uiElements.cds[sk].innerText = sec + 's';
            }
        } else if (lastSkillSec[sk] !== 0) {
            lastSkillSec[sk] = 0;
            uiElements.btns[sk].disabled = false;
            uiElements.cds[sk].innerText = '';
        }
    });
}

function useSkill(type) {
    if (gameState !== 'PLAYING' || skillCD[type] > 0) return;
    let lvl = saveData.inv[type] || 1; playSound('powerup');
    if (type === 'shield') { shieldTimer = 300 + lvl * 30; skillCD.shield = 900; }
    else if (type === 'shockwave') { rocks.forEach(r => { r.vy = -12; r.hp -= lvl * 15; }); shakeTime = 15; skillCD.shockwave = 720; }
    else if (type === 'laser') { laserTimer = 180 + lvl * 20; skillCD.laser = 1000; }
    else if (type === 'meteor') {
        for (let i = 0; i < 8 + lvl; i++) {
            bullets.push({ x: Math.random() * canvas.width, y: 10, vx: 0, vy: 12, power: lvl * 25, wType: 'missile', rot: 0 });
        }
        skillCD.meteor = 900;
    }
}

function isColliding(x1, y1, x2, y2, dist) {
    let dx = x1 - x2;
    let dy = y1 - y2;
    return (dx * dx + dy * dy) < (dist * dist);
}

function update() {
    if (gameState !== 'PLAYING') return;
    frameCount++; updateSkillsBar();
    if (shieldTimer > 0) shieldTimer--;
    if (laserTimer > 0) laserTimer--;
    if (activeBuffs.mini > 0) activeBuffs.mini--;
    if (activeBuffs.freeze > 0) activeBuffs.freeze--;
    if (activeBuffs.spread > 0) activeBuffs.spread--;
    if (frameCount % 1500 === 0) spawnPowerup();

    let dx = (player.targetX - player.x) * 0.25;
    player.x += dx; player.wheelAngle += dx * 0.08;
    let fireDelay = Math.max(3, 12 - saveData.fireRateLvl);
    let wId = saveData.equippedWeapon || 'cannon';
    let totalPower = saveData.powerLvl + ((saveData.inv[wId] || 1) - 1);

    if (frameCount % fireDelay === 0) {
        let now = performance.now();
        if (now - lastShootSoundTime > 90) {
            playSound('shoot');
            lastShootSoundTime = now;
        }

        if (activeBuffs.spread > 0) {
            [-3, -1.5, 0, 1.5, 3].forEach(vx => bullets.push({ x: player.x, y: player.y - 32, vx, vy: -14, power: totalPower, wType: wId, rot: 0 }));
        } else if (wId === 'missile') {
            bullets.push({ x: player.x - 10, y: player.y - 32, vx: 0, vy: -15, power: totalPower, wType: 'missile', rot: 0 });
            bullets.push({ x: player.x + 10, y: player.y - 32, vx: 0, vy: -15, power: totalPower, wType: 'missile', rot: 0 });
        } else {
            bullets.push({ x: player.x, y: player.y - 32, vx: 0, vy: -14, power: totalPower, wType: wId, rot: 0 });
        }

        if (activeBuffs.mini > 0) {
            bullets.push({ x: player.x + 42, y: player.y - 18, vx: 0, vy: -14, power: Math.max(1, Math.floor(totalPower * 0.7)), wType: 'cannon', rot: 0 });
        }
        if (saveData.equippedDrone && saveData.equippedDrone !== 'none') {
            bullets.push({ x: player.x - 42, y: player.y - 55, vx: 0, vy: -15, power: Math.max(1, (saveData.inv[saveData.equippedDrone] || 1) * 2), wType: 'cannon', rot: 0 });
        }
    }

    if (rocksToSpawn > 0 && frameCount % 210 === 0 && rocks.length < 5) { spawnRock(); rocksToSpawn--; }
    let lvl = saveData.level || 1;

    let currentScoreText = `LVL ${lvl} | النقاط: ${score} | 🪨 ${rocksToSpawn + rocks.length}`;
    if (lastScoreText !== currentScoreText && uiElements.scoreDisplay) {
        lastScoreText = currentScoreText;
        uiElements.scoreDisplay.innerText = currentScoreText;
    }

    if (rocksToSpawn === 0 && rocks.length === 0) { triggerVictory(); return; }

    for (let i = bullets.length - 1; i >= 0; i--) {
        bullets[i].x += bullets[i].vx; bullets[i].y += bullets[i].vy; bullets[i].rot += 0.25;
        if (bullets[i].y < 0 || bullets[i].y > canvas.height) bullets.splice(i, 1);
    }

    const floorY = canvas.height - FLOOR_OFFSET;
    const gravity = 0.08 + Math.min(1, (lvl - 1) / 25) * 0.08;

    for (let i = rocks.length - 1; i >= 0; i--) {
        let r = rocks[i];
        if (activeBuffs.freeze <= 0) { r.vy += gravity; r.x += r.vx; r.y += r.vy; r.angle += r.vAngle; }
        if (r.hitScale > 0) r.hitScale -= 0.5;
        if (r.x - r.radius < 0) { r.x = r.radius; r.vx = Math.abs(r.vx); }
        if (r.x + r.radius > canvas.width) { r.x = canvas.width - r.radius; r.vx = -Math.abs(r.vx); }
        if (r.y + r.radius > floorY) { r.y = floorY - r.radius; r.vy = -Math.sqrt(2 * gravity * canvas.height * 0.5); playSound('bounce'); }

        if (shieldTimer <= 0 && isColliding(r.x, r.y, player.x, player.y - 5, r.radius + 18)) {
            createExplosion(player.x, player.y, '#ff2a85'); triggerGameOver(); return;
        }

        for (let j = bullets.length - 1; j >= 0; j--) {
            if (isColliding(r.x, r.y, bullets[j].x, bullets[j].y, r.radius + 8)) {
                r.hp -= bullets[j].power; r.hitScale = 4; score += bullets[j].power; bullets.splice(j, 1); break;
            }
        }
        if (r.hp <= 0) {
            playSound('pop'); createExplosion(r.x, r.y, r.color); coinsDrops.push({ x: r.x, y: r.y, vy: -3 });
            if (r.radius > 42 && r.maxHp >= 24 && Math.random() < 0.5) {
                let qHp = Math.max(2, Math.floor(r.maxHp / 4)), sR = r.radius * 0.55;
                [-2.2, -0.8, 0.8, 2.2].forEach((vx, k) => spawnRock(r.x + (k - 1.5) * 12, r.y, sR, qHp, vx));
            } else if (r.radius > 23 && r.maxHp >= 4) {
                let hHp = Math.max(2, Math.floor(r.maxHp / 2)), sR = r.radius * 0.72;
                spawnRock(r.x - 12, r.y, sR, hHp, -1.6); spawnRock(r.x + 12, r.y, sR, hHp, 1.6);
            }
            rocks.splice(i, 1);
        }
    }

    for (let i = powerups.length - 1; i >= 0; i--) {
        powerups[i].y += powerups[i].vy;
        if (isColliding(powerups[i].x, powerups[i].y, player.x, player.y, 42)) {
            playSound('powerup'); activeBuffs[powerups[i].type] = 600 + ((saveData.inv.helper || 0) * 60);
            createExplosion(powerups[i].x, powerups[i].y, powerups[i].color); powerups.splice(i, 1);
        } else if (powerups[i].y > floorY) powerups.splice(i, 1);
    }

    for (let i = coinsDrops.length - 1; i >= 0; i--) {
        coinsDrops[i].vy += 0.2; coinsDrops[i].y += coinsDrops[i].vy;
        if (coinsDrops[i].y > floorY - 10) { coinsDrops[i].y = floorY - 10; coinsDrops[i].vy = 0; }
        if (isColliding(coinsDrops[i].x, coinsDrops[i].y, player.x, player.y, 42)) {
            sessionCoins += 5;
            if (uiElements.coinsDisplay) uiElements.coinsDisplay.innerText = saveData.coins + sessionCoins;
            coinsDrops.splice(i, 1);
        }
    }

    for (let i = particles.length - 1; i >= 0; i--) {
        particles[i].x += particles[i].vx; particles[i].y += particles[i].vy; particles[i].alpha -= 0.03;
        if (particles[i].alpha <= 0) particles.splice(i, 1);
    }
}

function draw() {
    ctx.save();
    if (shakeTime > 0 && gameState === 'PLAYING') {
        ctx.translate((Math.random() - 0.5) * 10, (Math.random() - 0.5) * 10);
        shakeTime--;
    }
    const floorY = canvas.height - FLOOR_OFFSET, skin = WEAPONS[saveData.equippedWeapon] || WEAPONS.cannon;
    drawScenery(floorY);

    if (gameState === 'PLAYING' || gameState === 'REVIVE' || gameState === 'GAMEOVER') {
        bullets.forEach(b => drawBullet(b, skin));
        rocks.forEach(r => drawPolygonRock(r));

        powerups.forEach(p => {
            ctx.beginPath(); ctx.arc(p.x, p.y, 20, 0, Math.PI * 2); ctx.fillStyle = p.color; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = '#fff'; ctx.stroke();
            if (p.type === 'mini') drawCannon(p.x, p.y + 7, 0.42, skin);
            else if (p.type === 'spread') {
                ctx.fillStyle = '#fff';
                [{ dx: 0, dy: -9 }, { dx: -6, dy: -4 }, { dx: 6, dy: -4 }, { dx: -10, dy: 4 }, { dx: 10, dy: 4 }].forEach(d => {
                    ctx.beginPath(); ctx.arc(p.x + d.dx, p.y + d.dy, 2.8, 0, Math.PI * 2); ctx.fill();
                });
            } else {
                ctx.font = '18px Arial'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(p.label, p.x, p.y);
            }
        });

        coinsDrops.forEach(c => {
            ctx.beginPath(); ctx.arc(c.x, c.y, 10, 0, Math.PI * 2); ctx.fillStyle = '#fbbf24'; ctx.fill();
            ctx.strokeStyle = '#b45309'; ctx.lineWidth = 2; ctx.stroke();
        });

        if (gameState !== 'GAMEOVER') {
            if (laserTimer > 0) {
                ctx.fillStyle = 'rgba(239, 68, 68, 0.75)'; ctx.fillRect(player.x - 18, 0, 36, player.y);
                rocks.forEach(r => { if (Math.abs(r.x - player.x) < r.radius + 18) r.hp -= 1.8; });
            }
            drawCannon(player.x, player.y, 1, skin);
            if (shieldTimer > 0) {
                ctx.beginPath(); ctx.arc(player.x, player.y - 8, 42, 0, Math.PI * 2); ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 4; ctx.stroke();
            }
            if (activeBuffs.mini > 0) drawCannon(player.x + 42, player.y + 6, 0.65, skin);
            if (saveData.equippedDrone && saveData.equippedDrone !== 'none') {
                let dIcon = saveData.equippedDrone === 'drone_cat' ? '🐱' : (saveData.equippedDrone === 'drone_magic' ? '🎩' : '🛸');
                ctx.font = '26px Arial'; ctx.textAlign = 'center'; ctx.fillText(dIcon, player.x - 42, player.y - 55 + Math.sin(frameCount * 0.1) * 6);
            }
        }

        particles.forEach(p => {
            ctx.globalAlpha = p.alpha; ctx.fillStyle = p.color; ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
        });
        ctx.globalAlpha = 1;

        if (gameState === 'GAMEOVER') {
            ctx.font = '900 52px "Arial Black", sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 8; ctx.strokeStyle = '#0f172a';
            ctx.strokeText('GAME OVER', canvas.width / 2, canvas.height * 0.42); ctx.fillStyle = '#ef4444'; ctx.fillText('GAME OVER', canvas.width / 2, canvas.height * 0.42);
        }
    } else {
        drawCannon(canvas.width / 2, player.y, 1, skin);
    }

    ctx.restore();
    requestAnimationFrame(() => { update(); draw(); });
}

if (typeof updateUI === 'function') updateUI();
if (typeof initAdMob === 'function') initAdMob();
draw();
