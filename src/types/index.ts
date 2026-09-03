/**
 * ==============================================================================
 * 線上抽獎系統 - TypeScript 型別定義檔
 * ==============================================================================
 * 包含活動設定、參與者、獎項規則、中獎紀錄與 API 響應結構
 */

/** 系統設定型別 */
export interface SystemConfig {
  /** 活動名稱 (如: 2026 尾牙大抽獎) */
  eventName: string;
  /** 主題風格 (gachapon: 扭蛋機, 3d_sphere: 3D球體) */
  theme: string;
  /** 背景配色 (red_gold: 喜慶紅金, cyber_neon: 科技霓虹, warm_amber: 溫暖金黃, classic_light: 簡約明亮) */
  bgPreset: string;
  /** 全局是否允許跨獎項重複中獎 */
  globalRepeat: boolean;
  /** 後台管理員密碼 */
  adminPassword?: string;
}

/** 參與抽獎人員型別 */
export interface Participant {
  /** 姓名 */
  name: string;
  /** 部門 */
  department?: string;
  /** 頭像網址 (選填) */
  avatarUrl?: string;
}

/** 獎項與規則設定型別 */
export interface Prize {
  /** 獎項唯一編號 (如 PRZ001) */
  prizeId: string;
  /** 抽獎順序 (1, 2, 3...) */
  order: number;
  /** 遮蔽名稱 (如: 第6獎 OOOOO) */
  maskedName: string;
  /** 當前顯示名稱 (若已揭曉則為真實名稱，未揭曉則為遮蔽名稱) */
  realName: string;
  /** 實際真實名稱 (揭曉後取得) */
  actualRealName?: string;
  /** 總抽獎名額 */
  quantity: number;
  /** 已抽出數量 */
  drawnCount: number;
  /** 是否已揭曉真實名稱 */
  isRevealed: boolean;
  /** 是否允許跨獎項重複中獎 */
  allowRepeatAcrossPrizes: boolean;
  /** 是否允許同獎項重複中獎 */
  allowRepeatSamePrize: boolean;
  /** 白名單 (姓名列表) */
  whitelist?: string[];
  /** 黑名單 (姓名列表) */
  blacklist?: string[];
}

/** 中獎紀錄型別 */
export interface WinnerRecord {
  /** 抽獎流水號 */
  drawId: string;
  /** 中獎時間 */
  drawTime: string;
  /** 獎項編號 */
  prizeId: string;
  /** 獎項名稱 */
  prizeName: string;
  /** 中獎人姓名 */
  winnerName: string;
  /** 中獎人部門 */
  department?: string;
  /** 中獎人頭像 */
  avatarUrl?: string;
}

/** GAS 初始化 API 回傳結果 */
export interface InitialDataResponse {
  success: boolean;
  config: {
    EventName: string;
    Theme: string;
    BgPreset?: string;
    AdminPassword?: string;
    GlobalRepeat: boolean;
  };
  participants: Participant[];
  prizes: Array<{
    prizeId: string;
    order: number;
    maskedName: string;
    realName: string;
    actualRealName?: string;
    quantity: number;
    drawnCount: number;
    isRevealed: boolean;
    allowRepeatAcrossPrizes: boolean;
    allowRepeatSamePrize: boolean;
  }>;
  winners: Array<{
    drawId: string;
    drawTime: string;
    prizeId: string;
    prizeName: string;
    winnerName: string;
    department?: string;
    avatarUrl?: string;
  }>;
  error?: string;
}

/** 抽獎 API 回傳結果 */
export interface DrawResultResponse {
  success: boolean;
  prizeId?: string;
  prizeName?: string;
  winners?: Participant[];
  error?: string;
}
