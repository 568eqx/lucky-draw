<template>
  <div class="w-full bg-white/80 backdrop-blur-md rounded-2xl p-4 shadow-lg border border-slate-100 my-4">
    <div class="flex items-center justify-between mb-3 px-1">
      <h3 class="text-base font-extrabold text-slate-800 flex items-center gap-2">
        <span>🎁</span> 獎項清單列表
      </h3>
      <span class="text-xs text-slate-500 font-medium">點擊卡片切換欲抽取的獎項</span>
    </div>

    <!-- 獎項卡片網格 -->
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
      <div 
        v-for="prize in prizes" 
        :key="prize.prizeId"
        @click="$emit('select-prize', prize)"
        class="relative p-3.5 rounded-xl border-2 transition-all duration-200 cursor-pointer flex flex-col justify-between group"
        :class="[
          String(selectedPrizeId || '').trim() === String(prize.prizeId || '').trim()
            ? 'border-orange-500 bg-orange-50/90 shadow-md ring-2 ring-orange-400/30 scale-[1.01]'
            : 'border-slate-200 bg-white hover:border-orange-300 hover:bg-slate-50'
        ]"
      >
        <!-- 頂部與剩餘數量 Badge -->
        <div class="flex items-center justify-between mb-2">
          <span 
            class="text-xs font-bold px-2.5 py-0.5 rounded-full"
            :class="String(selectedPrizeId || '').trim() === String(prize.prizeId || '').trim() ? 'bg-orange-500 text-white' : 'bg-slate-100 text-slate-600'"
          >
            第 {{ prize.order }} 順位
          </span>

          <span 
            class="text-xs font-semibold px-2 py-0.5 rounded-full"
            :class="[
              prize.drawnCount >= prize.quantity
                ? 'bg-rose-100 text-rose-700'
                : 'bg-emerald-100 text-emerald-700'
            ]"
          >
            {{ prize.drawnCount >= prize.quantity ? '已抽完' : `剩餘 ${prize.quantity - prize.drawnCount}/${prize.quantity}` }}
          </span>
        </div>

        <!-- 獎項名稱展示 -->
        <div class="text-base font-bold text-slate-800 line-clamp-1 mb-1">
          <span v-if="prize.isRevealed">{{ prize.realName }}</span>
          <span v-else class="text-slate-600 flex items-center gap-1">
            🔒 {{ prize.maskedName }}
          </span>
        </div>

        <!-- 揭曉按鈕 (若未揭曉) -->
        <div class="flex items-center justify-between mt-2 pt-2 border-t border-slate-100 text-xs">
          <button 
            v-if="!prize.isRevealed"
            @click.stop="$emit('reveal-prize', prize.prizeId)"
            class="text-orange-600 hover:text-orange-800 font-bold underline cursor-pointer"
          >
            揭曉名稱
          </button>
          <span v-else class="text-emerald-600 font-semibold flex items-center gap-1">
            ✓ 已揭曉
          </span>

          <span class="text-[11px] text-slate-400">ID: {{ prize.prizeId }}</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
/**
 * ==============================================================================
 * 線上抽獎系統 - 獎項選擇清單元件
 * ==============================================================================
 */

import type { Prize } from '@/types';

defineProps<{
  prizes: Prize[];
  selectedPrizeId: string | null;
}>();

defineEmits<{
  (e: 'select-prize', prize: Prize): void;
  (e: 'reveal-prize', prizeId: string): void;
}>();
</script>
