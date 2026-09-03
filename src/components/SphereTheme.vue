<template>
  <div class="flex flex-col items-center justify-center w-full max-w-xl mx-auto px-4 py-6 select-none">
    
    <!-- 1. 頂部當前獎項與揭曉卡片 (與扭蛋機主題保持一致的清爽白底風格) -->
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

    <!-- 2. 3D 旋轉球體舞台 (全透明浮空 3D 球體) -->
    <div class="relative w-full h-[380px] sm:h-[460px] flex items-center justify-center bg-transparent my-2">
      
      <!-- 球心柔和金光暈染 (Ambient Glow) -->
      <div class="absolute w-72 h-72 sm:w-96 sm:h-96 rounded-full bg-orange-400/20 blur-3xl pointer-events-none"></div>

      <!-- 無合規候選人提示 -->
      <div v-if="eligibleCandidates.length === 0" class="z-20 text-slate-400 flex flex-col items-center gap-2">
        <span class="text-5xl">🌌</span>
        <span class="font-bold text-lg">球體池目前無抽獎候選名單</span>
        <span class="text-xs text-slate-500">可能參與者全數中獎或已被黑名單排除</span>
      </div>

      <!-- 3D 浮空節點渲染容器 -->
      <div 
        v-else 
        class="relative w-full h-full flex items-center justify-center z-10"
      >
        <div 
          v-for="node in sphereNodes" 
          :key="node.name"
          class="absolute transition-transform duration-75 ease-linear pointer-events-none flex items-center gap-2 px-3.5 py-1.5 rounded-full border shadow-lg"
          :style="{
            transform: `translate3d(${node.x}px, ${node.y}px, 0px) scale(${node.scale})`,
            opacity: node.opacity,
            zIndex: node.zIndex,
            backgroundColor: node.isTarget ? 'rgba(245, 158, 11, 0.95)' : 'rgba(255, 255, 255, 0.92)',
            borderColor: node.isTarget ? '#fef08a' : 'rgba(251, 146, 60, 0.4)',
            boxShadow: node.isTarget ? '0 0 25px rgba(245, 158, 11, 0.9)' : '0 4px 14px rgba(251, 146, 60, 0.25)'
          }"
        >
          <!-- 頭像 (Avatar Image or Initial Letter Badge) -->
          <div class="w-6 h-6 sm:w-7 sm:h-7 rounded-full overflow-hidden shrink-0 border border-white/60 flex items-center justify-center bg-gradient-to-tr from-orange-500 to-amber-500 text-white font-extrabold text-xs shadow-inner">
            <img v-if="node.avatarUrl" :src="node.avatarUrl" :alt="node.name" class="w-full h-full object-cover" />
            <span v-else>{{ node.name.charAt(0) }}</span>
          </div>

          <!-- 姓名 -->
          <span 
            class="text-xs sm:text-sm font-black whitespace-nowrap tracking-wide"
            :class="node.isTarget ? 'text-slate-950' : 'text-slate-900'"
          >
            {{ node.name }}
          </span>
        </div>
      </div>

    </div>

    <!-- 3. 開始抽獎按鈕 -->
    <div class="w-full flex justify-center mt-6">
      <button
        @click="handleDrawClick"
        :disabled="isSpinning || !currentPrize || currentPrize.drawnCount >= currentPrize.quantity || eligibleCandidates.length === 0"
        class="w-full sm:w-96 py-4 px-8 rounded-full font-black text-xl text-white shadow-2xl transition-all duration-300 flex items-center justify-center gap-3 cursor-pointer"
        :class="[
          (!currentPrize || currentPrize.drawnCount >= currentPrize.quantity || eligibleCandidates.length === 0)
            ? 'bg-slate-400 cursor-not-allowed opacity-60 text-slate-100'
            : isSpinning
            ? 'bg-amber-600 cursor-wait animate-pulse'
            : 'bg-gradient-to-r from-amber-500 via-orange-500 to-red-500 hover:from-amber-600 hover:to-red-600 hover:scale-105 active:scale-95 shadow-orange-500/30'
        ]"
      >
        <span v-if="isSpinning" class="flex items-center gap-2">
          <svg class="animate-spin h-6 w-6 text-white" fill="none" viewBox="0 0 24 24">
            <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
            <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
          3D 球體高速旋轉抽獎中...
        </span>
        <span v-else-if="currentPrize && currentPrize.drawnCount >= currentPrize.quantity">
          名額已全數抽出
        </span>
        <span v-else-if="eligibleCandidates.length === 0">
          無合規候選人
        </span>
        <span v-else>
          🚀 開始 3D 大螢幕抽獎
        </span>
      </button>
    </div>

    <!-- 4. 中獎者定格飛出 Modal (Winner Reveal Modal) -->
    <Teleport to="body">
      <div 
        v-if="showWinnerModal" 
        class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-xl transition-opacity duration-300"
      >
        <!-- 背景金束迴旋特效 -->
        <div class="absolute inset-0 flex items-center justify-center overflow-hidden pointer-events-none opacity-50">
          <div class="w-[900px] h-[900px] bg-[conic-gradient(at_center,_var(--tw-gradient-stops))] from-amber-400 via-orange-500 to-yellow-300 rounded-full animate-beam-spin"></div>
        </div>

        <div class="relative w-full max-w-lg bg-slate-900 rounded-3xl p-8 shadow-2xl border-4 border-amber-400 flex flex-col items-center text-center z-10 animate-bounce-in">
          
          <!-- 大號頭像特寫 -->
          <div class="relative w-28 h-28 sm:w-36 sm:h-36 rounded-full border-4 border-yellow-300 shadow-2xl overflow-hidden my-4 bg-gradient-to-tr from-amber-500 to-orange-600 flex items-center justify-center text-white text-5xl font-black">
            <img v-if="lastWinnerAvatar" :src="lastWinnerAvatar" :alt="lastWinnerName" class="w-full h-full object-cover" />
            <span v-else>{{ lastWinnerName.charAt(0) }}</span>
          </div>

          <!-- 獲獎獎項名稱 -->
          <div class="text-sm font-bold text-amber-400 tracking-widest mb-1">
            恭喜獲得 【{{ lastWinnerPrizeName }}】
          </div>

          <!-- 中獎人姓名展示 -->
          <div class="text-4xl sm:text-6xl font-black tracking-wider my-3 text-transparent bg-clip-text bg-gradient-to-r from-amber-200 via-yellow-300 to-orange-400">
            {{ lastWinnerName }}
          </div>

          <!-- 部門資訊 (若有) -->
          <div v-if="lastWinnerDepartment" class="text-base font-semibold text-slate-400 mb-6">
            部門：{{ lastWinnerDepartment }}
          </div>

          <!-- 關閉 / 繼續抽獎按鈕 -->
          <button 
            @click="closeWinnerModal"
            class="w-full py-3.5 px-6 bg-gradient-to-r from-amber-400 via-orange-500 to-yellow-400 hover:from-amber-500 hover:to-yellow-500 text-slate-950 font-black text-lg rounded-full shadow-xl hover:scale-105 active:scale-95 transition-all cursor-pointer"
          >
            🎉 恭喜中獎 / 繼續抽獎
          </button>
        </div>
      </div>
    </Teleport>

  </div>
</template>

<script setup lang="ts">
/**
 * ==============================================================================
 * 線上抽獎系統 - 3D 旋轉球體主題 (3D Sphere Theme)
 * ==============================================================================
 * 採用 Fibonacci Sphere 演算法將參與者排列成 3D 球體，並支援自轉、高速抽獎旋轉、
 * 中獎特寫飛出與中獎人自動從球體名單扣除功能。
 * ==============================================================================
 */

import { ref, computed, onMounted, onUnmounted, watch } from 'vue';
import type { Prize, Participant, WinnerRecord } from '@/types';
import confetti from 'canvas-confetti';

interface SphereNode {
  name: string;
  department?: string;
  avatarUrl?: string;
  x: number;
  y: number;
  z: number;
  scale: number;
  opacity: number;
  zIndex: number;
  isTarget?: boolean;
}

const props = defineProps<{
  participants: Participant[];
  winners: WinnerRecord[];
  currentPrize: Prize | null;
}>();

const emit = defineEmits<{
  (e: 'start-draw', prizeId: string): void;
  (e: 'reveal-prize', prizeId: string): void;
}>();

// 狀態控制
const isSpinning = ref<boolean>(false);
const showWinnerModal = ref<boolean>(false);

const lastWinnerName = ref<string>('');
const lastWinnerDepartment = ref<string>('');
const lastWinnerAvatar = ref<string>('');
const lastWinnerPrizeName = ref<string>('');

// 3D 旋轉視角角度
let angleX = 0;
let angleY = 0;
let animationFrameId: number | null = null;

/** 
 * 計算合規的候選人員名單（自動移除已中獎人員）
 */
const eligibleCandidates = computed<Participant[]>(() => {
  if (!props.participants || props.participants.length === 0) return [];
  if (!props.currentPrize) return props.participants;

  const drawnNames = new Set(props.winners.map(w => w.winnerName));

  return props.participants.filter(p => {
    // 若不允許跨獎項重複中獎，且已在其他獎項中過 ➔ 排除
    if (!props.currentPrize!.allowRepeatAcrossPrizes && drawnNames.has(p.name)) {
      return false;
    }
    return true;
  });
});

// 3D 球體節點狀態
const sphereNodes = ref<SphereNode[]>([]);

/**
 * 依據 Fibonacci Sphere 數學幾何公式初始化與更新 3D 節點位置
 */
const update3DSphere = () => {
  const list = eligibleCandidates.value;
  const N = list.length;
  if (N === 0) {
    sphereNodes.value = [];
    return;
  }

  // 根據螢幕寬度調整球體半徑
  const isMobile = window.innerWidth < 640;
  const radius = isMobile ? 130 : 200;
  const focalLength = 300;

  // 旋轉角速度
  const speed = isSpinning.value ? 0.08 : 0.005;
  angleX += speed;
  angleY += speed * 0.7;

  const sinX = Math.sin(angleX);
  const cosX = Math.cos(angleX);
  const sinY = Math.sin(angleY);
  const cosY = Math.cos(angleY);

  const nodes: SphereNode[] = [];

  for (let i = 0; i < N; i++) {
    const candidate = list[i];
    if (!candidate) continue;

    // Fibonacci 球體表面分配公式
    const phi = Math.acos(1 - (2 * (i + 0.5)) / N);
    const theta = Math.PI * (1 + Math.sqrt(5)) * i;

    // 原始 3D 笛卡兒座標
    let x0 = radius * Math.sin(phi) * Math.cos(theta);
    let y0 = radius * Math.sin(phi) * Math.sin(theta);
    let z0 = radius * Math.cos(phi);

    // 執行 3D 旋轉矩陣變換 (Around X and Y axes)
    let y1 = y0 * cosX - z0 * sinX;
    let z1 = y0 * sinX + z0 * cosX;

    let x2 = x0 * cosY + z1 * sinY;
    let z2 = -x0 * sinY + z1 * cosY;

    // 3D 透視投影運算 (Perspective Projection)
    const scale = focalLength / (focalLength - z2 * 0.4);
    const opacity = Math.max(0.2, Math.min(1.0, (z2 + radius) / (2 * radius)));
    const zIndex = Math.floor(z2 + radius);

    nodes.push({
      name: candidate.name,
      department: candidate.department,
      avatarUrl: candidate.avatarUrl,
      x: x2,
      y: y1,
      z: z2,
      scale: Number(scale.toFixed(2)),
      opacity: Number(opacity.toFixed(2)),
      zIndex
    });
  }

  sphereNodes.value = nodes;
};

/** 動畫循環 (AnimationFrame Loop) */
const animateLoop = () => {
  update3DSphere();
  animationFrameId = requestAnimationFrame(animateLoop);
};

/** 點擊抽獎處理 */
const handleDrawClick = () => {
  if (isSpinning.value || !props.currentPrize || eligibleCandidates.value.length === 0) return;
  if (props.currentPrize.drawnCount >= props.currentPrize.quantity) return;

  isSpinning.value = true;
  emit('start-draw', props.currentPrize.prizeId);
};

/**
 * 供父元件呼叫：當 GAS API 返回中獎者時播放定格與飛出動畫
 */
const triggerWinAnimation = (winner: Participant, prizeName: string) => {
  lastWinnerName.value = winner.name;
  lastWinnerDepartment.value = winner.department || '';
  lastWinnerAvatar.value = winner.avatarUrl || '';
  lastWinnerPrizeName.value = prizeName;

  // 1 秒後停止旋轉並彈出中獎 Modal
  setTimeout(() => {
    isSpinning.value = false;
    showWinnerModal.value = true;
    fireConfetti();
  }, 1000);
};

/** 重置旋轉狀態 */
const resetSpinState = () => {
  isSpinning.value = false;
};

/** 關閉中獎 Modal */
const closeWinnerModal = () => {
  showWinnerModal.value = false;
};

/** 播放彩帶煙火 */
const fireConfetti = () => {
  try {
    confetti({
      particleCount: 120,
      spread: 80,
      origin: { y: 0.5 }
    });
  } catch (e) {
    console.log('Confetti failed:', e);
  }
};

watch(() => eligibleCandidates.value.length, () => {
  update3DSphere();
});

onMounted(() => {
  animateLoop();
});

onUnmounted(() => {
  if (animationFrameId !== null) {
    cancelAnimationFrame(animationFrameId);
  }
});

defineExpose({
  triggerWinAnimation,
  resetSpinState
});
</script>
