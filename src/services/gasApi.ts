/**
 * ==============================================================================
 * 線上抽獎系統 - Google Apps Script (GAS) API 通訊模組
 * ==============================================================================
 * 職責說明：
 * 1. 負責與 GAS 後端進行 HTTP GET / POST 通訊
 * 2. 支援 Mock 模擬測試模式（在尚未設定 GAS API 網址時提供本機測試資料）
 * 3. 處理失敗重試與錯誤攔截
 * ==============================================================================
 */

import type { InitialDataResponse, DrawResultResponse, Participant, Prize, WinnerRecord } from '@/types';

// 從 localStorage 讀取或儲存 GAS Web App URL 與 Token
const STORAGE_KEYS = {
  GAS_URL: 'lucky_draw_gas_url',
  ADMIN_TOKEN: 'lucky_draw_admin_token',
  MOCK_MODE: 'lucky_draw_mock_mode'
};

/** Mock 測試用的預設設定 (設為 3D 球體 + 簡約明亮) */
const MOCK_CONFIG = {
  EventName: '2026 創辦年會抽獎大會 (Mock 測試)',
  Theme: '3d_sphere',
  BgPreset: 'classic_light',
  AdminPassword: 'admin',
  GlobalRepeat: false
};

const MOCK_PARTICIPANTS: Participant[] = [
  { name: '張小明', department: '研發部' },
  { name: '李美麗', department: '行銷部' },
  { name: '王大明', department: '管理部' },
  { name: '陳小華', department: '設計部' },
  { name: '林志豪', department: '營運部' },
  { name: '黃雅婷', department: '財會部' },
  { name: '許大衛', department: '研發部' },
  { name: '鄭淑芬', department: '客服部' }
];

const MOCK_PRIZES: Prize[] = [
  {
    prizeId: 'PRZ001',
    order: 1,
    maskedName: '特獎 幸運神秘大禮',
    realName: '特獎 - iPhone 16 Pro Max 256G',
    actualRealName: '特獎 - iPhone 16 Pro Max 256G',
    quantity: 1,
    drawnCount: 0,
    isRevealed: false,
    allowRepeatAcrossPrizes: false,
    allowRepeatSamePrize: false,
    whitelist: ['張小明'],
    blacklist: []
  },
  {
    prizeId: 'PRZ002',
    order: 2,
    maskedName: '頭獎 驚喜禮包',
    realName: '頭獎 - 現金禮券 $20,000',
    actualRealName: '頭獎 - 現金禮券 $20,000',
    quantity: 2,
    drawnCount: 0,
    isRevealed: false,
    allowRepeatAcrossPrizes: false,
    allowRepeatSamePrize: false,
    whitelist: [],
    blacklist: ['王大明']
  },
  {
    prizeId: 'PRZ003',
    order: 3,
    maskedName: '二獎 幸運大獎',
    realName: '二獎 - 高級藍牙降噪耳機',
    actualRealName: '二獎 - 高級藍牙降噪耳機',
    quantity: 3,
    drawnCount: 0,
    isRevealed: true,
    allowRepeatAcrossPrizes: false,
    allowRepeatSamePrize: false,
    whitelist: [],
    blacklist: []
  }
];

const MOCK_WINNERS: WinnerRecord[] = [];

export class GasApiService {
  /** 取得設定的 GAS API 網址 */
  static getGasUrl(): string {
    return localStorage.getItem(STORAGE_KEYS.GAS_URL) || '';
  }

  /** 設定 GAS API 網址 */
  static setGasUrl(url: string): void {
    localStorage.setItem(STORAGE_KEYS.GAS_URL, url.trim());
  }

  /** 取得管理員 Token */
  static getAdminToken(): string {
    return localStorage.getItem(STORAGE_KEYS.ADMIN_TOKEN) || 'admin888';
  }

  /** 設定管理員 Token */
  static setAdminToken(token: string): void {
    localStorage.setItem(STORAGE_KEYS.ADMIN_TOKEN, token.trim());
  }

  /** 是否啟用 Mock 模式 */
  static isMockMode(): boolean {
    const url = this.getGasUrl();
    if (!url) return true; // 未設定 URL 時強制使用 Mock 模式
    return localStorage.getItem(STORAGE_KEYS.MOCK_MODE) === 'true';
  }

  /** 切換 Mock 模式 */
  static setMockMode(enabled: boolean): void {
    localStorage.setItem(STORAGE_KEYS.MOCK_MODE, String(enabled));
  }

  /**
   * 讀取初始化資料 (GET)
   */
  static async fetchInitialData(): Promise<InitialDataResponse> {
    if (this.isMockMode()) {
      await new Promise(res => setTimeout(res, 400));
      return {
        success: true,
        config: { ...MOCK_CONFIG },
        participants: [...MOCK_PARTICIPANTS],
        prizes: MOCK_PRIZES.map(p => ({
          ...p,
          realName: p.isRevealed ? p.realName : p.maskedName
        })),
        winners: [...MOCK_WINNERS]
      };
    }

    const baseUrl = this.getGasUrl();
    const url = `${baseUrl}?action=getInitialData&t=${Date.now()}`;

    const res = await fetch(url, { method: 'GET', redirect: 'follow' });
    if (!res.ok) {
      throw new Error(`伺服器回應失敗: ${res.statusText}`);
    }
    return await res.json();
  }

  /**
   * 寫回更新 Config 設定 (POST)
   */
  static async updateConfig(newConfig: Partial<{ eventName: string; theme: string; bgPreset: string; adminPassword?: string; globalRepeat?: boolean }>): Promise<{ success: boolean; message?: string; error?: string }> {
    if (this.isMockMode()) {
      if (newConfig.eventName) MOCK_CONFIG.EventName = newConfig.eventName;
      if (newConfig.theme) MOCK_CONFIG.Theme = newConfig.theme;
      if (newConfig.bgPreset) MOCK_CONFIG.BgPreset = newConfig.bgPreset;
      return { success: true, message: 'Mock 設定已更新！' };
    }

    const baseUrl = this.getGasUrl();
    const token = this.getAdminToken();

    const payload = {
      action: 'updateConfig',
      config: {
        EventName: newConfig.eventName,
        Theme: newConfig.theme,
        BgPreset: newConfig.bgPreset,
        AdminPassword: newConfig.adminPassword,
        GlobalRepeat: newConfig.globalRepeat
      },
      token
    };

    const res = await fetch(baseUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload),
      redirect: 'follow'
    });

    return await res.json();
  }

  /**
   * 觸發抽獎 (POST)
   */
  static async drawPrize(prizeId: string, count: number = 1): Promise<DrawResultResponse> {
    if (this.isMockMode()) {
      await new Promise(res => setTimeout(res, 800));

      const prize = MOCK_PRIZES.find(p => p.prizeId === prizeId);
      if (!prize) return { success: false, error: '找不到指定獎項' };

      const drawnNames = new Set(MOCK_WINNERS.map(w => w.winnerName));
      let pool = MOCK_PARTICIPANTS.filter(p => !drawnNames.has(p.name));

      if (prize.blacklist && prize.blacklist.length > 0) {
        pool = pool.filter(p => !prize.blacklist!.includes(p.name));
      }

      if (pool.length === 0) {
        return { success: false, error: '沒有符合資格的候選名單！' };
      }

      let winnerCandidate: Participant | undefined = undefined;
      if (prize.whitelist && prize.whitelist.length > 0) {
        const whiteListMatch = pool.find(p => prize.whitelist!.includes(p.name));
        if (whiteListMatch) {
          winnerCandidate = whiteListMatch;
        }
      }

      if (!winnerCandidate) {
        const randIdx = Math.floor(Math.random() * pool.length);
        winnerCandidate = pool[randIdx] || pool[0];
      }

      if (!winnerCandidate) {
        return { success: false, error: '抽獎池中無法決定中獎者' };
      }

      const finalWinner: Participant = winnerCandidate;

      prize.drawnCount += 1;
      const record: WinnerRecord = {
        drawId: `DRAW_${Date.now()}`,
        drawTime: new Date().toLocaleTimeString(),
        prizeId: prize.prizeId,
        prizeName: prize.isRevealed ? prize.realName : prize.maskedName,
        winnerName: finalWinner.name,
        department: finalWinner.department
      };
      MOCK_WINNERS.push(record);

      return {
        success: true,
        prizeId: prize.prizeId,
        prizeName: record.prizeName,
        winners: [finalWinner]
      };
    }

    const baseUrl = this.getGasUrl();
    const token = this.getAdminToken();

    const payload = {
      action: 'drawPrize',
      prizeId,
      count,
      token
    };

    const res = await fetch(baseUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload),
      redirect: 'follow'
    });

    if (!res.ok) {
      throw new Error(`抽獎請求失敗: ${res.statusText}`);
    }

    return await res.json();
  }

  /**
   * 揭曉獎項名稱 (POST)
   */
  static async revealPrize(prizeId: string): Promise<{ success: boolean; realName?: string; error?: string }> {
    if (this.isMockMode()) {
      const prize = MOCK_PRIZES.find(p => p.prizeId === prizeId);
      if (prize) {
        prize.isRevealed = true;
        return { success: true, realName: prize.actualRealName || prize.realName };
      }
      return { success: false, error: '找不到該獎項' };
    }

    const baseUrl = this.getGasUrl();
    const token = this.getAdminToken();

    const payload = { action: 'revealPrize', prizeId, token };

    const res = await fetch(baseUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload),
      redirect: 'follow'
    });

    return await res.json();
  }

  /**
   * 重置所有中獎紀錄 (POST)
   */
  static async resetWinners(): Promise<{ success: boolean; message?: string; error?: string }> {
    if (this.isMockMode()) {
      MOCK_WINNERS.length = 0;
      MOCK_PRIZES.forEach(p => {
        p.drawnCount = 0;
        p.isRevealed = false;
      });
      return { success: true, message: 'Mock 資料已重置歸零！' };
    }

    const baseUrl = this.getGasUrl();
    const token = this.getAdminToken();

    const payload = { action: 'resetWinners', token };

    const res = await fetch(baseUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload),
      redirect: 'follow'
    });

    return await res.json();
  }
}
