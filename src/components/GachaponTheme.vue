<template>
  <div class="flex flex-col items-center justify-center w-full max-w-xl mx-auto px-4 py-6">
    
    <!-- 1. 頂部當前獎項與揭曉卡片 (保持簡潔無選單) -->
    <div class="w-full bg-white/90 backdrop-blur-md rounded-2xl p-5 mb-6 shadow-xl border border-orange-100 flex flex-col items-center text-center transition-all duration-300">
      
      <!-- 頂部狀態標籤與揭曉按鈕 -->
      <div class="flex items-center justify-between w-full mb-2">
        <span class="px-3 py-1 bg-orange-100 text-orange-700 text-xs font-bold rounded-full">
          當前抽取獎項
        </span>
        <button 
          v-if="currentPrize && !currentPrize.isRevealed"
          @click="$emit('reveal-prize', currentPrize.prizeId)"
          class="text-xs text-orange-600 hover:text-orange-800 font-bold underline flex items-center gap-1 cursor-pointer shrink-0"
        >
          👁️ 點擊揭曉真實名稱
        </button>
      </div>

      <!-- 當前獎項標題大字體展示 -->
      <div class="text-2xl sm:text-3xl font-black text-slate-800 tracking-wide my-1">
        <span v-if="currentPrize">
          {{ currentPrize.isRevealed ? currentPrize.realName : currentPrize.maskedName }}
        </span>
        <span v-else class="text-slate-400">請從下方選擇欲抽取的獎項</span>
      </div>

      <div v-if="currentPrize" class="text-xs sm:text-sm text-slate-500 font-medium mt-1">
        剩餘名額：<span class="text-orange-600 font-extrabold text-base">{{ currentPrize.quantity - currentPrize.drawnCount }}</span> / {{ currentPrize.quantity }} 人
      </div>
    </div>

    <!-- 2. 扭蛋機本體區域 -->
    <div class="relative flex flex-col items-center select-none my-2">
      
      <!-- A. 玻璃罩 (Glass Sphere) -->
      <div class="relative w-64 h-64 sm:w-80 sm:h-80 rounded-full border-8 border-orange-500 bg-gradient-to-b from-sky-100/90 via-purple-100/60 to-pink-100/80 shadow-2xl overflow-hidden flex items-center justify-center">
        
        <!-- 玻璃頂部光澤高光效果 -->
        <div class="absolute -top-6 left-1/4 w-1/2 h-16 bg-white/40 rounded-full blur-sm transform -rotate-12 pointer-events-none z-20"></div>

        <!-- 玻璃罩內的背景裝飾文字/小圖案 -->
        <div class="absolute inset-0 flex flex-col items-center justify-center opacity-25 pointer-events-none z-0">
          <div class="text-3xl sm:text-4xl font-extrabold text-purple-700 tracking-wider">LUCKY</div>
          <div class="text-xs sm:text-sm font-semibold text-purple-900">GACHAPON</div>
        </div>

        <!-- 彩色扭蛋球群 (Capsule Balls) -->
        <div 
          class="absolute inset-0 p-6 flex flex-wrap items-center justify-center gap-2 transition-all duration-300 z-10"
          :class="isSpinning ? 'animate-ball-shake' : ''"
        >
          <div 
            v-for="(ball, idx) in capsuleBalls" 
            :key="idx"
            class="w-10 h-10 sm:w-12 sm:h-12 rounded-full shadow-md border-2 border-white/60 flex flex-col overflow-hidden transform transition-transform"
            :class="[
              ball.bgClass,
              isSpinning ? '' : 'animate-ball-float'
            ]"
            :style="{ animationDelay: `${(idx % 5) * 0.4}s` }"
          >
            <!-- 扭蛋上半部色塊 -->
            <div class="h-1/2 w-full opacity-90 border-b border-black/20"></div>
            <!-- 扭蛋下半部白色底 -->
            <div class="h-1/2 w-full bg-white/90"></div>
          </div>
        </div>
      </div>

      <!-- B. 扭蛋機紅/橘色底座 (Machine Base) -->
      <div class="relative w-72 sm:w-88 h-48 bg-gradient-to-b from-orange-500 to-red-600 rounded-b-3xl shadow-2xl border-t-8 border-orange-600 flex flex-col items-center justify-between p-4 -mt-2 z-20">
        
        <!-- 扭轉手把面板 (Twist Handle Panel) -->
        <div class="relative w-28 h-20 bg-yellow-300 rounded-2xl border-4 border-yellow-500 shadow-inner flex items-center justify-center cursor-pointer group"
             @click="handleDrawClick">
          
          <!-- 手把本體 (Twist Bar) -->
          <div 
            class="w-20 h-6 bg-gradient-to-r from-yellow-500 via-orange-400 to-yellow-500 rounded-full border-2 border-orange-600 shadow-md flex items-center justify-center transition-transform"
            :class="isSpinning ? 'animate-handle-turn' : 'group-hover:scale-105'"
          >
            <div class="w-4 h-4 rounded-full bg-white/80 shadow-inner"></div>
          </div>

          <span class="absolute -bottom-5 text-[10px] font-bold text-white tracking-widest uppercase">PULL / TWIST</span>
        </div>

        <!-- 扭蛋出口門 (Exit Door) -->
        <div class="w-20 h-16 bg-slate-900 rounded-t-full border-4 border-orange-700 shadow-inner relative flex items-end justify-center overflow-hidden mb-1">
          <!-- 從出口掉落的扭蛋球 -->
          <div 
            v-if="droppedBall"
            class="w-12 h-12 rounded-full border-2 border-white/80 shadow-lg animate-ball-drop overflow-hidden mb-1"
            :class="droppedBall.bgClass"
          >
            <div class="h-1/2 w-full opacity-90 border-b border-black/20"></div>
            <div class="h-1/2 w-full bg-white/90"></div>
          </div>
        </div>
      </div>

    </div>

    <!-- 3. 開始抽獎控制按鈕 -->
    <div class="w-full flex justify-center mt-6">
      <button
        @click="handleDrawClick"
        :disabled="isSpinning || !currentPrize || currentPrize.drawnCount >= currentPrize.quantity"
        class="w-full sm:w-80 py-4 px-8 rounded-full font-black text-xl text-white shadow-xl transition-all duration-300 flex items-center justify-center gap-3 cursor-pointer"
        :class="[
          (!currentPrize || currentPrize.drawnCount >= currentPrize.quantity)
            ? 'bg-slate-400 cursor-not-allowed opacity-70'
            : isSpinning
            ? 'bg-orange-400 cursor-wait animate-pulse'
            : 'bg-gradient-to-r from-orange-500 via-red-500 to-pink-500 hover:from-orange-600 hover:to-pink-600 hover:scale-105 active:scale-95 shadow-orange-500/40'
        ]"
      >
        <span v-if="isSpinning" class="flex items-center gap-2">
          <svg class="animate-spin h-6 w-6 text-white" fill="none" viewBox="0 0 24 24">
            <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
            <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
          扭蛋熱烈旋轉中...
        </span>
        <span v-else-if="currentPrize && currentPrize.drawnCount >= currentPrize.quantity">
          名額已全數抽出
        </span>
        <span v-else>
          🔮 點擊扭轉抽獎
        </span>
      </button>
    </div>

    <!-- 4. 扭蛋裂開對半 modal (Capsule Open Winner Modal) -->
    <Teleport to="body">
      <div 
        v-if="showWinnerModal" 
        class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-md transition-opacity duration-300"
      >
        <!-- 背景金色旋轉光芒 (Beams) -->
        <div class="absolute inset-0 flex items-center justify-center overflow-hidden pointer-events-none opacity-40">
          <div class="w-[800px] h-[800px] bg-[conic-gradient(at_center,_var(--tw-gradient-stops))] from-amber-300 via-yellow-500 to-amber-300 rounded-full animate-beam-spin"></div>
        </div>

        <!-- 揭曉彈窗卡片本體 -->
        <div class="relative w-full max-w-md bg-white rounded-3xl p-8 shadow-2xl border-4 border-yellow-400 flex flex-col items-center text-center z-10 animate-bounce-in">
          
          <!-- 對半裂開的扭蛋殼視覺 -->
          <div class="relative w-32 h-32 my-4 flex items-center justify-center">
            
            <!-- 上半部蛋殼 (Split Top) -->
            <div class="absolute top-0 w-28 h-14 bg-gradient-to-r from-pink-500 to-purple-500 rounded-t-full border-2 border-white shadow-lg animate-split-top flex items-end justify-center">
              <div class="w-full h-2 bg-white/40"></div>
            </div>

            <!-- 下半部蛋殼 (Split Bottom) -->
            <div class="absolute bottom-0 w-28 h-14 bg-white rounded-b-full border-2 border-slate-200 shadow-lg animate-split-bottom flex items-start justify-center">
              <div class="w-full h-2 bg-slate-100"></div>
            </div>

            <!-- 中央出線的中獎圓球/星光 -->
            <div class="w-16 h-16 rounded-full bg-yellow-400 border-4 border-white shadow-xl flex items-center justify-center animate-pulse text-2xl">
              🎉
            </div>
          </div>

          <!-- 獎項標題 -->
          <div class="text-sm font-bold text-orange-600 tracking-wider mb-1">
            恭喜獲得 【{{ lastWinnerPrizeName }}】
          </div>

          <!-- 中獎人姓名展示 -->
          <div class="text-4xl sm:text-5xl font-black text-slate-800 tracking-wider my-3 text-transparent bg-clip-text bg-gradient-to-r from-orange-600 via-red-600 to-purple-600">
            {{ lastWinnerName }}
          </div>

          <!-- 部門資訊 (若有) -->
          <div v-if="lastWinnerDepartment" class="text-base font-semibold text-slate-500 mb-6">
            部門：{{ lastWinnerDepartment }}
          </div>

          <!-- 關閉 / 繼續抽獎按鈕 -->
          <button 
            @click="closeWinnerModal"
            class="w-full py-3 px-6 bg-gradient-to-r from-yellow-400 to-orange-500 hover:from-yellow-500 hover:to-orange-600 text-white font-extrabold text-lg rounded-full shadow-lg hover:scale-105 active:scale-95 transition-all cursor-pointer"
          >
            收下大獎 / 繼續抽獎
          </button>
        </div>
      </div>
    </Teleport>

  </div>
</template>

<script setup lang="ts">
/**
 * ==============================================================================
 * 線上抽獎系統 - 扭蛋機視覺元件 (Gachapon Theme)
 * ==============================================================================
 */

import { ref } from 'vue';
import type { Prize, Participant } from '@/types';
import confetti from 'canvas-confetti';

interface BallItem {
  bgClass: string;
}

// 接收來自父元件的 Props
const props = defineProps<{
  currentPrize: Prize | null;
}>();

// 定義事件向父元件發送
const emit = defineEmits<{
  (e: 'start-draw', prizeId: string): void;
  (e: 'reveal-prize', prizeId: string): void;
}>();

// 狀態控制
const isSpinning = ref<boolean>(false);
const showWinnerModal = ref<boolean>(false);
const droppedBall = ref<BallItem | null>(null);

// 中獎人快照 (Modal 顯示用)
const lastWinnerName = ref<string>('');
const lastWinnerDepartment = ref<string>('');
const lastWinnerPrizeName = ref<string>('');

// 多種顏色的扭蛋球陣列 (渲染於玻璃罩內)
const capsuleBalls = ref<BallItem[]>([
  { bgClass: 'bg-gradient-to-b from-purple-500 to-pink-500' },
  { bgClass: 'bg-gradient-to-b from-orange-400 to-red-500' },
  { bgClass: 'bg-gradient-to-b from-sky-400 to-blue-500' },
  { bgClass: 'bg-gradient-to-b from-emerald-400 to-green-500' },
  { bgClass: 'bg-gradient-to-b from-yellow-400 to-amber-500' },
  { bgClass: 'bg-gradient-to-b from-fuchsia-500 to-rose-500' },
  { bgClass: 'bg-gradient-to-b from-indigo-500 to-purple-600' },
  { bgClass: 'bg-gradient-to-b from-pink-400 to-red-400' },
  { bgClass: 'bg-gradient-to-b from-cyan-400 to-teal-500' },
  { bgClass: 'bg-gradient-to-b from-amber-400 to-orange-500' }
]);

/** 點擊扭轉抽獎按鈕處理 */
const handleDrawClick = () => {
  if (isSpinning.value || !props.currentPrize) return;
  if (props.currentPrize.drawnCount >= props.currentPrize.quantity) return;

  isSpinning.value = true;
  droppedBall.value = null;

  // 向父元件觸發實際 API 抽獎
  emit('start-draw', props.currentPrize.prizeId);
};

/**
 * 供父元件呼叫：當 GAS API 成功返回中獎結果時觸發開蛋動畫
 * @param winner 中獎者
 * @param prizeName 獎項名稱
 */
const triggerWinAnimation = (winner: Participant, prizeName: string) => {
  // 1. 隨機選取一顆掉落球顏色
  const randomIndex = Math.floor(Math.random() * capsuleBalls.value.length);
  const pickedBall = capsuleBalls.value[randomIndex] || capsuleBalls.value[0] || { bgClass: 'bg-gradient-to-b from-purple-500 to-pink-500' };
  droppedBall.value = pickedBall;

  // 2. 設定中獎人 Snapshot
  lastWinnerName.value = winner.name;
  lastWinnerDepartment.value = winner.department || '';
  lastWinnerPrizeName.value = prizeName;

  // 3. 延遲 900ms 等待掉球動畫結束後彈出開蛋 Modal
  setTimeout(() => {
    isSpinning.value = false;
    showWinnerModal.value = true;
    fireConfetti();
  }, 900);
};

/** 供父元件呼叫：抽獎失敗重置狀態 */
const resetSpinState = () => {
  isSpinning.value = false;
  droppedBall.value = null;
};

/** 關閉中獎 Modal */
const closeWinnerModal = () => {
  showWinnerModal.value = false;
  droppedBall.value = null;
};

/** 播放五彩繽紛彩帶煙火特效 (Canvas Confetti) */
const fireConfetti = () => {
  try {
    confetti({
      particleCount: 100,
      spread: 70,
      origin: { y: 0.6 }
    });
  } catch (e) {
    console.log('Confetti failed to fire:', e);
  }
};

// 對外暴露方法給父元件
defineExpose({
  triggerWinAnimation,
  resetSpinState
});
</script>
