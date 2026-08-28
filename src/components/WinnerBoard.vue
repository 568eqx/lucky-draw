<template>
  <div v-if="show" class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
    <div class="bg-white rounded-3xl w-full max-w-2xl max-h-[85vh] flex flex-col shadow-2xl overflow-hidden border border-slate-100 animate-fade-in">
      
      <!-- 標題欄 -->
      <div class="px-6 py-4 bg-gradient-to-r from-orange-500 to-amber-500 text-white flex items-center justify-between">
        <h3 class="text-xl font-extrabold flex items-center gap-2">
          <span>🏆</span> 中獎名冊紀錄榜
        </h3>
        <button 
          @click="$emit('close')"
          class="w-8 h-8 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center text-white font-bold transition-all cursor-pointer"
        >
          ✕
        </button>
      </div>

      <!-- 內容區 -->
      <div class="p-6 overflow-y-auto flex-1">
        <div v-if="winners.length === 0" class="flex flex-col items-center justify-center py-12 text-slate-400">
          <span class="text-5xl mb-3">🎲</span>
          <p class="font-bold text-lg">尚無中獎紀錄</p>
          <p class="text-xs">快點擊扭蛋機抽獎吧！</p>
        </div>

        <div v-else class="space-y-4">
          <!-- 依獎項分組顯示中獎人 -->
          <div 
            v-for="(group, prizeName) in groupedWinners" 
            :key="prizeName"
            class="bg-slate-50 rounded-2xl p-4 border border-slate-200"
          >
            <div class="font-extrabold text-slate-800 text-lg mb-3 pb-2 border-b border-slate-200 flex items-center justify-between">
              <span class="flex items-center gap-2">
                <span class="text-orange-500">🎁</span> {{ prizeName }}
              </span>
              <span class="text-xs font-semibold px-2.5 py-0.5 bg-orange-100 text-orange-700 rounded-full">
                共 {{ group.length }} 人
              </span>
            </div>

            <div class="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              <div 
                v-for="record in group" 
                :key="record.drawId"
                class="bg-white p-3 rounded-xl border border-slate-200 shadow-sm flex flex-col"
              >
                <span class="text-base font-black text-slate-800">{{ record.winnerName }}</span>
                <span class="text-xs text-slate-500 mt-0.5">{{ record.department || '未設定部門' }}</span>
                <span class="text-[10px] text-slate-400 mt-2">{{ record.drawTime }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- 底部操作區 -->
      <div class="px-6 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
        <button 
          @click="exportCsv"
          :disabled="winners.length === 0"
          class="px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white font-bold text-sm rounded-xl transition-all disabled:opacity-50 cursor-pointer flex items-center gap-2"
        >
          📥 匯出 CSV 檔
        </button>

        <button 
          @click="$emit('close')"
          class="px-5 py-2 bg-orange-500 hover:bg-orange-600 text-white font-bold text-sm rounded-xl transition-all cursor-pointer"
        >
          關閉
        </button>
      </div>

    </div>
  </div>
</template>

<script setup lang="ts">
/**
 * ==============================================================================
 * 線上抽獎系統 - 中獎名冊榜單 Modal 元件
 * ==============================================================================
 */

import { computed } from 'vue';
import type { WinnerRecord } from '@/types';

const props = defineProps<{
  show: boolean;
  winners: WinnerRecord[];
}>();

defineEmits<{
  (e: 'close'): void;
}>();

/** 依據獎項名稱對中獎紀錄進行分組 */
const groupedWinners = computed(() => {
  const groups: Record<string, WinnerRecord[]> = {};
  props.winners.forEach(w => {
    const key = w.prizeName || '未定獎項';
    if (!groups[key]) {
      groups[key] = [];
    }
    groups[key].push(w);
  });
  return groups;
});

/** 匯出中獎名單為 CSV 檔案 */
const exportCsv = () => {
  if (props.winners.length === 0) return;

  let csvContent = '\uFEFF'; // BOM UTF-8
  csvContent += '抽獎流水號,抽獎時間,獎項名稱,中獎人姓名,部門\n';

  props.winners.forEach(w => {
    csvContent += `"${w.drawId}","${w.drawTime}","${w.prizeName}","${w.winnerName}","${w.department || ''}"\n`;
  });

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', `lucky_draw_winners_${Date.now()}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};
</script>
