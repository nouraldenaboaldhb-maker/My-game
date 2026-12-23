// ==========================================
// ملف ads.js المحدث والمتكامل (متوافق مع AppCreator24 + نوافذ احترافية)
// ==========================================

// 0. استبدال نافذة المتصفح الافتراضية (alert) بنافذة أنيقة داخل اللعبة لإخفاء الرابط
window.alert = function(message) {
    let oldModal = document.getElementById('custom-game-alert');
    if (oldModal) oldModal.remove();

    const overlay = document.createElement('div');
    overlay.id = 'custom-game-alert';
    overlay.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;background:rgba(0,0,0,0.75);display:flex;align-items:center;justify-content:center;z-index:99999;font-family:inherit;direction:rtl;padding:20px;box-sizing:border-box;';

    const box = document.createElement('div');
    box.style.cssText = 'background:#1e2433;color:#ffffff;border:2px solid #f5b041;border-radius:16px;padding:24px 20px;max-width:340px;width:100%;text-align:center;box-shadow:0 10px 25px rgba(0,0,0,0.6);animation:popIn 0.2s ease-out;';

    const text = document.createElement('p');
    text.innerText = message;
    text.style.cssText = 'font-size:18px;line-height:1.6;margin:0 0 20px 0;font-weight:bold;';

    const btn = document.createElement('button');
    btn.innerText = 'حسناً';
    btn.style.cssText = 'background:linear-gradient(180deg,#2ecc71,#27ae60);color:#fff;border:none;border-radius:10px;padding:12px 35px;font-size:16px;font-weight:bold;cursor:pointer;box-shadow:0 4px 0 #1e8449;width:80%;';
    btn.onclick = () => overlay.remove();

    box.appendChild(text);
    box.appendChild(btn);
    overlay.appendChild(box);
    document.body.appendChild(overlay);
};

async function initAdMob() {
    checkDailyRewardStatus();
}

async function showInterstitialAd() {
    // الإعلانات البينية تدار تلقائياً من AppCreator24
}

// 1. التحقق من حالة المكافأة اليومية عند الخسارة
function checkDailyRewardStatus() {
    const today = new Date().toDateString();
    const lastClaim = localStorage.getItem('lastDailyRewardDate');
    const rewardBtn = document.getElementById('double-coins-btn');
    
    if (rewardBtn) {
        if (lastClaim === today || (typeof sessionCoins !== 'undefined' && sessionCoins <= 0)) {
            rewardBtn.style.display = 'none';
        } else {
            rewardBtn.style.display = 'inline-block';
            rewardBtn.innerText = '🎁 مضاعفة العملات (مكافأة اليوم)';
        }
    }
}

// 2. دالة المكافأة اليومية (تعمل مرة واحدة في اليوم عند الخسارة)
async function showRewardedAd() {
    const today = new Date().toDateString();
    const lastClaim = localStorage.getItem('lastDailyRewardDate');

    if (lastClaim === today) {
        alert('لقد حصلت على مكافأتك اليومية بالفعل! عد غداً لمضاعفة عملاتك.');
        return;
    }

    if (typeof sessionCoins !== 'undefined' && sessionCoins > 0) {
        saveData.coins += sessionCoins;
        if (typeof saveGame === 'function') saveGame();
        if (typeof updateUI === 'function') updateUI();
        
        localStorage.setItem('lastDailyRewardDate', today);
        
        const rewardBtn = document.getElementById('double-coins-btn');
        if (rewardBtn) rewardBtn.style.display = 'none';
        
        alert('🎉 تمت مضاعفة عملاتك بنجاح كمكافأة يومية!');
    }
}

// 3. دالة إعلانات المتجر والإنعاش ومضاعفة الفوز (FREE AD)
function showCustomRewardAd(onSuccess) {
    // محاولة استدعاء إعلان الفيديو الخاص بـ AppCreator24 إن وُجد
    if (typeof Android !== 'undefined' && typeof Android.showRewardedVideo === 'function') {
        window.onRewardedVideoCompleted = function() {
            if (typeof onSuccess === 'function') onSuccess();
        };
        Android.showRewardedVideo();
    } else {
        // تنفيذ المكافأة مباشرة في حال عدم توفر الإعلان (أثناء الاختبار)
        if (typeof onSuccess === 'function') {
            onSuccess();
        }
    }
}
