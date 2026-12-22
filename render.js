function drawScenery(floorY) {
    let skyGrad = ctx.createLinearGradient(0, 0, 0, floorY);
    skyGrad.addColorStop(0, '#6dbbf7'); skyGrad.addColorStop(0.65, '#bfe3ff'); skyGrad.addColorStop(1, '#e8f5ff');
    ctx.fillStyle = skyGrad; ctx.fillRect(0, 0, canvas.width, floorY);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
    let cx = canvas.width * 0.5, cy = canvas.height * 0.35;
    ctx.beginPath(); ctx.arc(cx, cy, 22, 0, Math.PI * 2); ctx.arc(cx - 20, cy + 5, 16, 0, Math.PI * 2); ctx.arc(cx + 22, cy + 5, 18, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = '#538aa8';
    ctx.beginPath(); ctx.moveTo(0, floorY); ctx.lineTo(canvas.width * 0.22, floorY - 170); ctx.lineTo(canvas.width * 0.45, floorY - 70);
    ctx.lineTo(canvas.width * 0.72, floorY - 210); ctx.lineTo(canvas.width, floorY - 90); ctx.lineTo(canvas.width, floorY); ctx.fill();

    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath(); ctx.moveTo(canvas.width * 0.72, floorY - 210); ctx.lineTo(canvas.width * 0.65, floorY - 155);
    ctx.lineTo(canvas.width * 0.72, floorY - 165); ctx.lineTo(canvas.width * 0.79, floorY - 150); ctx.fill();

    ctx.fillStyle = '#8ad879';
    ctx.beginPath(); ctx.moveTo(0, floorY); ctx.quadraticCurveTo(canvas.width * 0.3, floorY - 60, canvas.width * 0.6, floorY - 20);
    ctx.quadraticCurveTo(canvas.width * 0.85, floorY - 55, canvas.width, floorY - 25); ctx.lineTo(canvas.width, floorY); ctx.fill();

    ctx.fillStyle = '#00b300'; ctx.fillRect(0, floorY, canvas.width, FLOOR_OFFSET);
    ctx.fillStyle = '#2ee62e'; ctx.fillRect(0, floorY, canvas.width, 8);
}

function drawPolygonRock(r) {
    let rad = r.radius + r.hitScale;
    ctx.save(); ctx.translate(r.x, r.y);
    [3, 0].forEach((offset, layer) => {
        ctx.save(); ctx.translate(offset, offset * 2); ctx.rotate(r.angle); ctx.beginPath();
        r.poly.forEach((pt, i) => i === 0 ? ctx.moveTo(pt.x * rad, pt.y * rad) : ctx.lineTo(pt.x * rad, pt.y * rad));
        ctx.closePath();
        ctx.fillStyle = layer === 0 ? (activeBuffs.freeze > 0 ? '#0284c7' : r.shadowColor) : (activeBuffs.freeze > 0 ? '#38bdf8' : r.color);
        ctx.fill(); ctx.restore();
    });
    ctx.fillStyle = 'white'; ctx.font = `900 ${Math.max(13, Math.floor(rad * 0.68))}px Arial`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(Math.ceil(r.hp), 0, 0); ctx.restore();
}

function drawCannon(x, y, scale, skin) {
    ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale);
    ctx.fillStyle = skin.barrel; ctx.strokeStyle = '#222'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-10, -34); ctx.lineTo(10, -34); ctx.lineTo(14, 4); ctx.lineTo(-14, 4); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#3a3f44'; ctx.fillRect(-18, -2, 36, 10);

    [-18, 18].forEach(offset => {
        ctx.save(); ctx.translate(offset, 6);
        ctx.save(); ctx.rotate(player.wheelAngle); ctx.beginPath(); ctx.arc(0, 0, 12, 0, Math.PI * 2);
        ctx.fillStyle = '#d97706'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#1e293b'; ctx.stroke();
        ctx.lineWidth = 1.5; ctx.strokeStyle = '#fef3c7';
        for (let a = 0; a < 4; a++) { ctx.rotate(Math.PI / 4); ctx.beginPath(); ctx.moveTo(-10, 0); ctx.lineTo(10, 0); ctx.stroke(); }
        ctx.restore();
        ctx.beginPath(); ctx.arc(0, 0, 14, Math.PI * 1.1, Math.PI * 1.9);
        ctx.lineWidth = 3.5; ctx.strokeStyle = skin.body; ctx.stroke();
        ctx.restore();
    });
    ctx.restore();
}

function drawBullet(b, skin) {
    ctx.save(); ctx.translate(b.x, b.y);
    if (b.wType === 'boomerang') { ctx.rotate(b.rot); ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, 0, 9, 0.2, Math.PI * 1.3); ctx.stroke(); }
    else if (b.wType === 'saw') { ctx.rotate(b.rot); ctx.fillStyle = '#f43f5e'; ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI * 2); ctx.fill(); }
    else if (b.wType === 'missile') { ctx.fillStyle = '#e879f9'; ctx.fillRect(-3, -10, 6, 16); }
    else { ctx.fillStyle = skin.bullet; ctx.beginPath(); ctx.arc(0, 0, 5, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
}
