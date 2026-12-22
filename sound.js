const AudioCtx = window.AudioContext || window.webkitAudioContext;
let audioCtx = null;
let musicMuted = false;
let bgmTimer = null;
let bgmStep = 0;
let nextNoteTime = 0;
let lastShootTime = 0;

function initAudio() {
    if (!audioCtx) {
        audioCtx = new AudioCtx();
    }
    if (audioCtx.state === 'suspended') {
        audioCtx.resume();
    }
}

function updateMusicBtnUI() {
    const btn = document.getElementById('toggle-music-btn');
    if (btn) {
        btn.innerText = musicMuted ? '🔇 الموسيقى: مكتومة' : '🎵 الموسيقى: مفعّلة';
        btn.style.background = musicMuted ? '#475569' : '#2563eb';
    }
}

function openSettings() {
    updateMusicBtnUI();
    document.getElementById('settings-modal').classList.remove('hidden');
}

function closeSettings() {
    document.getElementById('settings-modal').classList.add('hidden');
}

function toggleMusic() {
    musicMuted = !musicMuted;
    updateMusicBtnUI();
    if (musicMuted) {
        stopMusic();
    } else if (typeof gameState !== 'undefined' && gameState === 'PLAYING') {
        startMusic();
    }
}

function scheduleNote(step, time) {
    const melody = new Array(220, 261, 329, 261, 293, 349, 440, 349, 246, 293, 392, 293, 220, 329, 440, 329);
    const bass   = new Array(110, 110, 146, 146, 123, 123, 110, 110);

    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(melody[step % melody.length], time);
    gain.gain.setValueAtTime(0.035, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.14);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(time);
    osc.stop(time + 0.14);

    if (step % 2 === 0) {
        const bOsc = audioCtx.createOscillator();
        const bGain = audioCtx.createGain();
        bOsc.type = 'triangle';
        bOsc.frequency.setValueAtTime(bass[(step / 2) % bass.length], time);
        bGain.gain.setValueAtTime(0.07, time);
        bGain.gain.exponentialRampToValueAtTime(0.001, time + 0.25);
        bOsc.connect(bGain);
        bGain.connect(audioCtx.destination);
        bOsc.start(time);
        bOsc.stop(time + 0.25);
    }
}

function startMusic() {
    if (musicMuted) return;
    stopMusic();
    initAudio();

    setTimeout(() => {
        if (musicMuted || typeof gameState === 'undefined' || gameState !== 'PLAYING') return;
        initAudio();
        nextNoteTime = audioCtx.currentTime + 0.05;

        bgmTimer = setInterval(() => {
            if (musicMuted || typeof gameState === 'undefined' || gameState !== 'PLAYING') return;
            try {
                if (audioCtx.state === 'suspended') audioCtx.resume();
                if (nextNoteTime < audioCtx.currentTime) {
                    nextNoteTime = audioCtx.currentTime + 0.05;
                }
                while (nextNoteTime < audioCtx.currentTime + 0.25) {
                    scheduleNote(bgmStep, nextNoteTime);
                    nextNoteTime += 0.17;
                    bgmStep++;
                }
            } catch (e) {}
        }, 50);
    }, 100);
}

function stopMusic() {
    clearInterval(bgmTimer);
    bgmTimer = null;
}

function playSound(type) {
    try {
        initAudio();
        const now = audioCtx.currentTime;

        if (type === 'shoot') {
            if (now - lastShootTime < 0.07) return;
            lastShootTime = now;
        }

        if (type === 'victory') {
            const notes = new Array(523, 659, 784, 1046);
            notes.forEach((freq, i) => {
                const osc = audioCtx.createOscillator();
                const gain = audioCtx.createGain();
                osc.type = 'triangle';
                osc.frequency.setValueAtTime(freq, now + i * 0.16);
                gain.gain.setValueAtTime(0.15, now + i * 0.16);
                gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.16 + 0.35);
                osc.connect(gain);
                gain.connect(audioCtx.destination);
                osc.start(now + i * 0.16);
                osc.stop(now + i * 0.16 + 0.35);
            });
            return;
        }

        if (type === 'gameover') {
            const notes = new Array(392, 349, 329, 261);
            notes.forEach((freq, i) => {
                const osc = audioCtx.createOscillator();
                const gain = audioCtx.createGain();
                osc.type = 'sawtooth';
                osc.frequency.setValueAtTime(freq, now + i * 0.22);
                gain.gain.setValueAtTime(0.15, now + i * 0.22);
                gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.22 + 0.45);
                osc.connect(gain);
                gain.connect(audioCtx.destination);
                osc.start(now + i * 0.22);
                osc.stop(now + i * 0.22 + 0.45);
            });
            return;
        }

        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.connect(gain);
        gain.connect(audioCtx.destination);

        if (type === 'shoot') {
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(550, now);
            osc.frequency.exponentialRampToValueAtTime(140, now + 0.06);
            gain.gain.setValueAtTime(0.05, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
            osc.start(now);
            osc.stop(now + 0.06);
        } else if (type === 'bounce') {
            osc.type = 'sine';
            osc.frequency.setValueAtTime(150, now);
            osc.frequency.exponentialRampToValueAtTime(65, now + 0.12);
            gain.gain.setValueAtTime(0.14, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
            osc.start(now);
            osc.stop(now + 0.12);
        } else if (type === 'pop') {
            osc.type = 'square';
            osc.frequency.setValueAtTime(280, now);
            osc.frequency.exponentialRampToValueAtTime(50, now + 0.15);
            gain.gain.setValueAtTime(0.12, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
            osc.start(now);
            osc.stop(now + 0.15);
        } else if (type === 'powerup') {
            osc.type = 'sine';
            osc.frequency.setValueAtTime(400, now);
            osc.frequency.exponentialRampToValueAtTime(900, now + 0.25);
            gain.gain.setValueAtTime(0.15, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
            osc.start(now);
            osc.stop(now + 0.25);
        }
    } catch (e) {}
}
