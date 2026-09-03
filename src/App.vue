<template>
  <div 
    class="min-h-screen flex flex-col font-sans transition-colors duration-500 selection:bg-amber-500 selection:text-slate-950"
    :class="bgContainerClass"
  >
    
    <!-- 1. 全局 Header 導覽列 (清爽亮色風格，對齊 Image 1) -->
    <header class="w-full bg-white/90 backdrop-blur-md border-b border-orange-100/80 sticky top-0 z-40 px-4 py-3 shadow-sm">
      <div class="max-w-6xl mx-auto flex items-center justify-between">
        
        <!-- 左側：活動標題 -->
        <div class="flex items-center gap-3">
          <div class="w-10 h-10 rounded-2xl bg-gradient-to-tr from-pink-500 via-rose-500 to-orange-500 flex items-center justify-center text-white font-black text-xl shadow-md">
            {{ currentTheme === '3d_sphere' ? '🌐' : '🎰' }}
          </div>
          <div>
            <h1 class="text-lg sm:text-xl font-black text-slate-900 tracking-wide line-clamp-1">
              {{ eventName }}
            </h1>
            <span class="text-[11px] font-bold text-orange-600 flex items-center gap-1">
              <span class="w-2 h-2 rounded-full bg-emerald-500 animate-ping"></span>
              {{ isMockMode ? 'Mock 測試模式' : 'Google Apps Script 連線中' }}
            </span>
          </div>
        </div>

        <!-- 右側：功能操作按鈕群 -->
        <div class="flex items-center gap-2">
          <!-- 查看中獎名冊榜單 -->
          <button 
            @click="showWinnerBoard = true"
            class="px-3.5 py-2 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white font-extrabold text-xs sm:text-sm rounded-xl shadow-md transition-all flex items-center gap-1.5 cursor-pointer"
          >
            🏆 中獎榜單 ({{ winnerRecords.length }})
          </button>

          <!-- 管理員設定與連線按鈕 (亮色按鈕) -->
          <button 
            @click="showAdminModal = true"
            class="p-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl transition-all border border-slate-200/80 shadow-sm cursor-pointer"
            title="系統與 GAS 連線設定"
          >
            ⚙️
          </button>
        </div>

      </div>
    </header>

    <!-- 2. 主抽獎區域 -->
    <main class="flex-1 w-full max-w-5xl mx-auto px-4 py-4 flex flex-col items-center justify-start">
      
      <!-- 頂部 Notification Alert -->
      <div v-if="alertMessage" class="w-full mb-4 p-3.5 bg-rose-950/80 border border-rose-500/50 text-rose-200 text-sm font-bold rounded-2xl flex items-center justify-between shadow-sm animate-bounce-in">
        <span>⚠️ {{ alertMessage }}</span>
        <button @click="alertMessage = ''" class="text-rose-400 hover:text-rose-200 font-bold ml-2">✕</button>
      </div>

      <!-- 扭蛋機視覺主題元件 (當 Theme 為 gachapon 時) -->
      <GachaponTheme
        v-if="currentTheme === 'gachapon'"
        ref="gachaponRef"
        :currentPrize="currentPrize"
        @start-draw="handleStartDraw"
        @reveal-prize="handleRevealPrize"
      />

      <!-- 3D 旋轉球體視覺主題元件 (當 Theme 為 3d_sphere 時) -->
      <SphereTheme
        v-else-if="currentTheme === '3d_sphere'"
        ref="sphereRef"
        :participants="participants"
        :winners="winnerRecords"
        :currentPrize="currentPrize"
        @start-draw="handleStartDraw"
        @reveal-prize="handleRevealPrize"
      />

      <!-- 下方：所有獎項卡片選擇區 -->
      <PrizeList 
        :prizes="prizes"
        :selectedPrizeId="selectedPrizeId"
        @select-prize="selectPrize"
        @reveal-prize="handleRevealPrize"
      />

    </main>

    <!-- 3. 頁尾 Footer -->
    <footer class="w-full py-4 text-center text-xs opacity-60 border-t border-slate-200/60 text-slate-500 bg-white/40">
      線上抽獎系統 &copy; 2026 Powered by Vue 3 + Tailwind CSS + Google Apps Script
    </footer>

    <!-- 4. Modals -->
    <WinnerBoard 
      :show="showWinnerBoard" 
      :winners="winnerRecords"
      @close="showWinnerBoard = false"
    />

    <AdminModal 
      :show="showAdminModal"
      :theme="currentTheme"
      :bgPreset="currentBgPreset"
      @close="showAdminModal = false"
      @sync-data="loadInitialData"
      @reset-winners="handleResetWinners"
      @update-config="handleUpdateConfig"
    />

  </div>
</template>

<script setup lang="ts">
/**
 * ==============================================================================
 * 線上抽獎系統 - 主 App 入口邏輯
 * ==============================================================================
 */

import { ref, onMounted, computed } from 'vue';
import type { Prize, WinnerRecord, Participant } from '@/types';
import { GasApiService } from '@/services/gasApi';

import GachaponTheme from '@/components/GachaponTheme.vue';
import SphereTheme from '@/components/SphereTheme.vue';
import PrizeList from '@/components/PrizeList.vue';
import WinnerBoard from '@/components/WinnerBoard.vue';
import AdminModal from '@/components/AdminModal.vue';

// 狀態宣告 (預設主題改為 3D 球體 + 簡約明亮)
const eventName = ref<string>('線上抽獎大會');
const currentTheme = ref<string>('3d_sphere');
const currentBgPreset = ref<string>('classic_light');
const prizes = ref<Prize[]>([]);
const winnerRecords = ref<WinnerRecord[]>([]);
const participants = ref<Participant[]>([]);
const selectedPrizeId = ref<string | null>(null);

const showWinnerBoard = ref<boolean>(false);
const showAdminModal = ref<boolean>(false);
const alertMessage = ref<string>('');

const gachaponRef = ref<InstanceType<typeof GachaponTheme> | null>(null);
const sphereRef = ref<InstanceType<typeof SphereTheme> | null>(null);

const isMockMode = computed(() => GasApiService.isMockMode());

/** 動態全域背景配色 Class 計算 */
const bgContainerClass = computed(() => {
  switch (currentBgPreset.value) {
    case 'red_gold':
      return 'bg-gradient-to-br from-red-950 via-rose-950 to-amber-950 text-amber-50';
    case 'cyber_neon':
      return 'bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 text-slate-100';
    case 'warm_amber':
      return 'bg-gradient-to-br from-amber-950 via-orange-950 to-amber-900 text-amber-100';
    case 'classic_light':
      return 'bg-gradient-to-br from-amber-50 via-orange-50 to-pink-50 text-slate-900';
    default:
      return 'bg-gradient-to-br from-amber-50 via-orange-50 to-pink-50 text-slate-900';
  }
});

/** 當前選擇的獎項物件 */
const currentPrize = computed(() => {
  if (prizes.value.length === 0) return null;
  if (!selectedPrizeId.value) return prizes.value[0] || null;

  const match = prizes.value.find(p => String(p.prizeId).trim() === String(selectedPrizeId.value).trim());
  return match || prizes.value[0] || null;
});

/** 選擇欲抽取的獎項 (從下方卡片點擊) */
const selectPrize = (prize: Prize) => {
  selectedPrizeId.value = String(prize.prizeId).trim();
};

/** 處理齒輪 Modal 設定更新發送 */
const handleUpdateConfig = (cfg: { theme: string; bgPreset: string }) => {
  currentTheme.value = cfg.theme;
  currentBgPreset.value = cfg.bgPreset;
};

/** 載入初始 Sheet 資料 */
const loadInitialData = async () => {
  try {
    alertMessage.value = '';
    const res = await GasApiService.fetchInitialData();
    if (res.success) {
      eventName.value = res.config.EventName || '線上抽獎大會';
      currentTheme.value = res.config.Theme || '3d_sphere';
      currentBgPreset.value = res.config.BgPreset || 'classic_light';
      prizes.value = res.prizes || [];
      winnerRecords.value = res.winners || [];
      participants.value = res.participants || [];

      // 預設選擇第一個獎項
      if (prizes.value.length > 0 && prizes.value[0]) {
        selectedPrizeId.value = String(prizes.value[0].prizeId).trim();
      }
    } else {
      alertMessage.value = res.error || '載入資料失敗';
    }
  } catch (err: any) {
    alertMessage.value = `無法連線至 GAS: ${err.message || err}`;
  }
};

/** 處理觸發抽獎操作 */
const handleStartDraw = async (prizeId: string) => {
  alertMessage.value = '';

  try {
    const res = await GasApiService.drawPrize(prizeId, 1);

    if (res.success && res.winners && res.winners.length > 0) {
      const winner = res.winners[0];
      if (!winner) {
        alertMessage.value = '未取得中獎人員資料';
        if (gachaponRef.value) gachaponRef.value.resetSpinState();
        if (sphereRef.value) sphereRef.value.resetSpinState();
        return;
      }
      
      // 更新本地獎項已抽出數量與紀錄
      const prize = prizes.value.find(p => String(p.prizeId).trim() === String(prizeId).trim());
      if (prize) {
        prize.drawnCount += 1;
      }

      // 新增中獎紀錄
      winnerRecords.value.unshift({
        drawId: `DRAW_${Date.now()}`,
        drawTime: new Date().toLocaleTimeString(),
        prizeId,
        prizeName: res.prizeName || prize?.realName || '獎項',
        winnerName: winner.name,
        department: winner.department,
        avatarUrl: winner.avatarUrl
      });

      // 觸發對應主題的開蛋/定格特寫動畫
      if (gachaponRef.value) {
        gachaponRef.value.triggerWinAnimation(winner, res.prizeName || prize?.realName || '獎項');
      }
      if (sphereRef.value) {
        sphereRef.value.triggerWinAnimation(winner, res.prizeName || prize?.realName || '獎項');
      }
    } else {
      alertMessage.value = res.error || '抽獎未能成功，請重新再試！';
      if (gachaponRef.value) gachaponRef.value.resetSpinState();
      if (sphereRef.value) sphereRef.value.resetSpinState();
    }
  } catch (err: any) {
    alertMessage.value = `抽獎過程發生錯誤: ${err.message || err}`;
    if (gachaponRef.value) gachaponRef.value.resetSpinState();
    if (sphereRef.value) sphereRef.value.resetSpinState();
  }
};

/** 處理揭曉獎項名稱 */
const handleRevealPrize = async (prizeId: string) => {
  try {
    const res = await GasApiService.revealPrize(prizeId);
    if (res.success) {
      const prize = prizes.value.find(p => String(p.prizeId).trim() === String(prizeId).trim());
      if (prize) {
        prize.isRevealed = true;
        if (res.realName) {
          prize.realName = res.realName;
        }
      }
    }
  } catch (err: any) {
    alertMessage.value = `揭曉獎項失敗: ${err.message || err}`;
  }
};

/** 重置所有中獎紀錄 */
const handleResetWinners = async () => {
  try {
    const res = await GasApiService.resetWinners();
    if (res.success) {
      winnerRecords.value = [];
      prizes.value.forEach(p => {
        p.drawnCount = 0;
        p.isRevealed = false;
      });
      alert('所有中獎紀錄與已抽出數量已成功重置歸零！');
    } else {
      alertMessage.value = res.error || '重置失敗';
    }
  } catch (err: any) {
    alertMessage.value = `重置發生錯誤: ${err.message || err}`;
  }
};

onMounted(() => {
  loadInitialData();
});
</script>
