// ==========================================
// ملف ads.js المحدث والمتكامل (متوافق مع AppCreator24)
// ==========================================

async function initAdMob() {
    checkDailyRewardStatus();
}

async function showInterstitialAd() {
    // الإعلانات البينية تدار تلقائياً من AppCreator24 عند التنقل أو انتهاء الجولة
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
    // تنفيذ المكافأة فوراً ليتوافق مع نظام AppCreator24
    if (typeof onSuccess === 'function') {
        onSuccess();
    }
}
