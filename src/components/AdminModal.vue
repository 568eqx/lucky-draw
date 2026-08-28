<template>
  <div v-if="show" class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
    <div class="bg-white rounded-3xl w-full max-w-xl flex flex-col shadow-2xl overflow-hidden border border-slate-100 animate-fade-in">
      
      <!-- 標題 -->
      <div class="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
        <h3 class="text-lg font-extrabold flex items-center gap-2">
          <span>⚙️</span> 系統設定與 Google Apps Script 配置
        </h3>
        <button 
          @click="$emit('close')"
          class="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white font-bold transition-all cursor-pointer"
        >
          ✕
        </button>
      </div>

      <!-- 設定選單內容 -->
      <div class="p-6 overflow-y-auto space-y-6">
        
        <!-- 1. Google Apps Script Web App URL -->
        <div>
          <label class="block text-sm font-extrabold text-slate-800 mb-1">
            Google Apps Script (GAS) Web App 網址
          </label>
          <p class="text-xs text-slate-500 mb-2">
            貼上您部署的 GAS Web App URL（格式類似：https://script.google.com/macros/s/xxx/exec）
          </p>
          <input 
            v-model="gasUrl"
            type="text" 
            placeholder="https://script.google.com/macros/s/..."
            class="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-orange-500 focus:border-orange-500 text-sm font-mono"
          />
        </div>

        <!-- 2. 管理員密碼 Token -->
        <div>
          <label class="block text-sm font-extrabold text-slate-800 mb-1">
            管理員驗證密碼 Token
          </label>
          <input 
            v-model="adminToken"
            type="password" 
            placeholder="預設: admin888"
            class="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-orange-500 focus:border-orange-500 text-sm font-mono"
          />
        </div>

        <!-- 3. Mock 模式與切換 -->
        <div class="p-4 bg-orange-50 rounded-2xl border border-orange-200 flex items-center justify-between">
          <div>
            <div class="text-sm font-bold text-orange-900">使用本機測試 (Mock Mode)</div>
            <div class="text-xs text-orange-700 mt-0.5">尚未部署 GAS 時，可開啟此開關測試扭蛋機動畫與介面</div>
          </div>
          <input 
            type="checkbox" 
            v-model="isMockMode"
            class="w-6 h-6 text-orange-600 rounded focus:ring-orange-500 cursor-pointer"
          />
        </div>

        <!-- 4. 主題視覺設定 (Google Sheets 可配置) -->
        <div>
          <label class="block text-sm font-extrabold text-slate-800 mb-1">
            抽獎主題風格 (Theme)
          </label>
          <select 
            v-model="currentTheme"
            class="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-orange-500 text-sm font-semibold"
          >
            <option value="gachapon">🔮 扭蛋機視覺主題 (Gachapon Theme)</option>
            <option value="marquee" disabled>🎰 經典跑馬燈主題 (擴充中)</option>
          </select>
        </div>

        <!-- 5. 數據重置與同步危險區域 -->
        <div class="pt-4 border-t border-slate-200">
          <label class="block text-sm font-extrabold text-rose-700 mb-2">
            ⚠️ 後台重置操作
          </label>
          <div class="flex gap-3">
            <button 
              @click="handleResetWinners"
              class="px-4 py-2.5 bg-rose-100 hover:bg-rose-200 text-rose-800 font-bold text-xs rounded-xl border border-rose-300 transition-all cursor-pointer"
            >
              🗑️ 重置歸零所有中獎紀錄
            </button>
            <button 
              @click="$emit('sync-data')"
              class="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs rounded-xl border border-slate-300 transition-all cursor-pointer"
            >
              🔄 重新同步 Sheet 資料
            </button>
          </div>
        </div>

      </div>

      <!-- 底部動作按鈕 -->
      <div class="px-6 py-4 bg-slate-50 border-t border-slate-100 flex justify-end gap-3">
        <button 
          @click="saveSettings"
          class="px-6 py-2.5 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white font-extrabold text-sm rounded-xl shadow-md transition-all cursor-pointer"
        >
          儲存並重新載入
        </button>
      </div>

    </div>
  </div>
</template>

<script setup lang="ts">
/**
 * ==============================================================================
 * 線上抽獎系統 - 管理後台與設定 Modal 元件
 * ==============================================================================
 */

import { ref, watch } from 'vue';
import { GasApiService } from '@/services/gasApi';

const props = defineProps<{
  show: boolean;
  theme: string;
}>();

const emit = defineEmits<{
  (e: 'close'): void;
  (e: 'sync-data'): void;
  (e: 'reset-winners'): void;
  (e: 'update-theme', newTheme: string): void;
}>();

const gasUrl = ref<string>('');
const adminToken = ref<string>('');
const isMockMode = ref<boolean>(false);
const currentTheme = ref<string>('gachapon');

// 當 Modal 開啟時同步表單狀態
watch(() => props.show, (newVal) => {
  if (newVal) {
    gasUrl.value = GasApiService.getGasUrl();
    adminToken.value = GasApiService.getAdminToken();
    isMockMode.value = GasApiService.isMockMode();
    currentTheme.value = props.theme || 'gachapon';
  }
});

/** 儲存設定 */
const saveSettings = () => {
  GasApiService.setGasUrl(gasUrl.value);
  GasApiService.setAdminToken(adminToken.value);
  GasApiService.setMockMode(isMockMode.value);
  emit('update-theme', currentTheme.value);
  emit('sync-data');
  emit('close');
};

/** 重置中獎紀錄發送 */
const handleResetWinners = () => {
  if (confirm('確定要重置歸零所有中獎紀錄嗎？此操作不可逆！')) {
    emit('reset-winners');
  }
};
</script>
