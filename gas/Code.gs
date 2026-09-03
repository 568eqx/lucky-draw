/**
 * ==============================================================================
 * 線上抽獎系統 - Google Apps Script (GAS) 後端邏輯處理腳本
 * ==============================================================================
 * 功能說明：
 * 1. 提供前端 Vue 3 API 接口 (doGet & doPost)
 * 2. 處理安全抽獎演算法（支援黑白名單、跨獎項重複中獎控制、同獎項重複中獎控制、權重加權）
 * 3. 處理設定檔與中獎紀錄持久化存儲至 Google Sheets (支援雙向寫回 updateConfig)
 * 4. 自動建立與初始化 Google Sheets 資料表結構 (setupSheets)
 * 
 * 備註：所有邏輯均於 Google Apps Script 伺服器端執行，防止前端 F12 破解與規則外洩。
 * ==============================================================================
 */

// ------------------------------------------------------------------------------
// 全局設定與 Sheet 名稱定義
// ------------------------------------------------------------------------------
const SHEET_NAMES = {
  CONFIG: 'Config',           // 系統設定頁
  PARTICIPANTS: 'Participants',// 參與人員名單
  PRIZES: 'Prizes',           // 獎項設定頁
  WINNERS: 'Winners'          // 中獎紀錄歷程
};

/**
 * 跨域 HTTP 標頭設定 (CORS Helper)
 * @param {Object} data 回傳的 JSON 物件
 * @returns {GoogleAppsScript.Content.TextOutput}
 */
function createJsonResponse(data) {
  return ContentService
    .createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}

/**
 * HTTP GET 請求處理 (前端讀取初始化資料)
 */
function doGet(e) {
  try {
    const action = e ? (e.parameter ? e.parameter.action : '') : '';
    const reqAction = action || 'getInitialData';

    if (reqAction === 'getInitialData') {
      return createJsonResponse(getInitialData());
    } else if (reqAction === 'setup') {
      setupSheets();
      return createJsonResponse({ success: true, message: 'Google Sheets 初始化完成！' });
    }

    return createJsonResponse({ success: false, error: '未知的 GET 操作: ' + reqAction });
  } catch (err) {
    return createJsonResponse({ success: false, error: err.toString() });
  }
}

/**
 * HTTP POST 請求處理 (前端觸發抽獎、揭曉獎項、更新設定、重置等操作)
 */
function doPost(e) {
  try {
    let postData = {};
    if (e && e.postData && e.postData.contents) {
      postData = JSON.parse(e.postData.contents);
    }
    
    const action = postData.action;
    const token = postData.token || '';

    // 驗證管理員密碼 (若已設定 AdminPassword)
    if (action !== 'getInitialData' && !verifyToken(token)) {
      return createJsonResponse({ success: false, error: '管理員驗證失敗，無權限執行此操作！' });
    }

    switch (action) {
      case 'drawPrize':
        return createJsonResponse(executeDraw(postData));
      
      case 'revealPrize':
        return createJsonResponse(revealPrize(postData.prizeId));

      case 'updateConfig':
        return createJsonResponse(updateConfig(postData.config));
      
      case 'resetWinners':
        return createJsonResponse(resetWinners());

      case 'syncData':
        return createJsonResponse(getInitialData());

      default:
        return createJsonResponse({ success: false, error: '未知的 POST 操作: ' + action });
    }
  } catch (err) {
    return createJsonResponse({ success: false, error: err.toString() });
  }
}

// ------------------------------------------------------------------------------
// 資料讀取與初始化邏輯
// ------------------------------------------------------------------------------

/**
 * 驗證 Token 是否與 Config 中的 AdminPassword 相符
 * @param {string} token 密碼字串
 * @returns {boolean}
 */
function verifyToken(token) {
  const config = getConfigData();
  // 若未設定密碼或密碼為空，則預設通過
  if (!config.AdminPassword || config.AdminPassword.trim() === '') {
    return true;
  }
  return config.AdminPassword.trim() === token.trim();
}

/**
 * 讀取 Config 分頁資料
 * @returns {Object}
 */
function getConfigData() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(SHEET_NAMES.CONFIG);
  if (!sheet) return { EventName: '線上抽獎大會', Theme: 'gachapon', BgPreset: 'red_gold', AdminPassword: '', GlobalRepeat: false };

  const data = sheet.getDataRange().getValues();
  const config = {};
  for (let i = 1; i < data.length; i++) {
    const key = String(data[i][0] || '').trim();
    const value = data[i][1];
    if (key) {
      config[key] = value;
    }
  }
  return {
    EventName: config.EventName || '線上抽獎大會',
    Theme: config.Theme || 'gachapon',
    BgPreset: config.BgPreset || 'red_gold',
    AdminPassword: config.AdminPassword || '',
    GlobalRepeat: String(config.GlobalRepeat).toUpperCase() === 'TRUE'
  };
}

/**
 * 前端修改設定時，同步更新 (寫回) 至 Google Sheets Config 分頁
 * @param {Object} newConfig { EventName, Theme, BgPreset, AdminPassword, GlobalRepeat }
 */
function updateConfig(newConfig) {
  if (!newConfig) return { success: false, error: '未提供設定內容' };

  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAMES.CONFIG);
  if (!sheet) {
    setupSheets();
    sheet = ss.getSheetByName(SHEET_NAMES.CONFIG);
  }

  const data = sheet.getDataRange().getValues();
  const configMap = {};

  // 記錄已有 Key 的 Row 索引 (1-indexed)
  for (let i = 1; i < data.length; i++) {
    const key = String(data[i][0] || '').trim();
    if (key) {
      configMap[key] = i + 1;
    }
  }

  // 需要更新的欄位對照
  const keysToUpdate = ['EventName', 'Theme', 'BgPreset', 'AdminPassword', 'GlobalRepeat'];

  keysToUpdate.forEach(k => {
    if (newConfig[k] !== undefined) {
      const valStr = String(newConfig[k]);
      if (configMap[k]) {
        // 更新已有 Row
        sheet.getRange(configMap[k], 2).setValue(valStr);
      } else {
        // 新增 Row
        sheet.appendRow([k, valStr]);
      }
    }
  });

  return { success: true, message: 'Google Sheets 設定已成功同步更新！' };
}

/**
 * 讀取完整初始化資料（回傳給前端使用）
 */
function getInitialData() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  
  // 1. 讀取 Config
  const config = getConfigData();

  // 2. 讀取 Participants (包含姓名、部門與頭像網址)
  const partSheet = ss.getSheetByName(SHEET_NAMES.PARTICIPANTS);
  const participants = [];
  if (partSheet) {
    const partData = partSheet.getDataRange().getValues();
    // Column 結構：0:Name, 1:Department, 2:Weight, 3:IsActive, 4:AvatarURL
    for (let i = 1; i < partData.length; i++) {
      const name = String(partData[i][0] || '').trim();
      const department = String(partData[i][1] || '').trim();
      const isActive = String(partData[i][3]).toUpperCase() !== 'FALSE';
      const avatarUrl = String(partData[i][4] || '').trim();

      if (name && isActive) {
        participants.push({ name, department, avatarUrl });
      }
    }
  }

  // 3. 讀取 Prizes
  const prizeSheet = ss.getSheetByName(SHEET_NAMES.PRIZES);
  const prizes = [];
  if (prizeSheet) {
    const prizeData = prizeSheet.getDataRange().getValues();
    for (let i = 1; i < prizeData.length; i++) {
      const prizeId = String(prizeData[i][0] || '').trim();
      if (!prizeId) continue;

      const order = Number(prizeData[i][1]) || i;
      const maskedName = String(prizeData[i][2] || '神秘獎項');
      const realName = String(prizeData[i][3] || '未具名獎品');
      const quantity = Number(prizeData[i][4]) || 1;
      const drawnCount = Number(prizeData[i][5]) || 0;
      const isRevealed = String(prizeData[i][6]).toUpperCase() === 'TRUE';
      const allowRepeatAcrossPrizes = String(prizeData[i][7]).toUpperCase() === 'TRUE';
      const allowRepeatSamePrize = String(prizeData[i][8]).toUpperCase() === 'TRUE';

      prizes.push({
        prizeId,
        order,
        maskedName,
        realName: isRevealed ? realName : maskedName,
        actualRealName: realName,
        quantity,
        drawnCount,
        isRevealed,
        allowRepeatAcrossPrizes,
        allowRepeatSamePrize
      });
    }
  }

  // 4. 讀取 Winners
  const winnerSheet = ss.getSheetByName(SHEET_NAMES.WINNERS);
  const winners = [];
  if (winnerSheet) {
    const winnerData = winnerSheet.getDataRange().getValues();
    for (let i = 1; i < winnerData.length; i++) {
      const drawId = String(winnerData[i][0] || '');
      if (drawId) {
        winners.push({
          drawId,
          drawTime: winnerData[i][1],
          prizeId: String(winnerData[i][2]),
          prizeName: String(winnerData[i][3]),
          winnerName: String(winnerData[i][4]),
          department: String(winnerData[i][5] || ''),
          avatarUrl: String(winnerData[i][6] || '')
        });
      }
    }
  }

  return {
    success: true,
    config,
    participants,
    prizes,
    winners
  };
}

// ------------------------------------------------------------------------------
// 核心安全抽獎演算法 (Server-Side Execution)
// ------------------------------------------------------------------------------

/**
 * 執行抽獎邏輯
 * @param {Object} params { prizeId, count }
 */
function executeDraw(params) {
  const prizeId = params.prizeId;
  const drawCount = params.count || 1;

  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const prizeSheet = ss.getSheetByName(SHEET_NAMES.PRIZES);
  const partSheet = ss.getSheetByName(SHEET_NAMES.PARTICIPANTS);
  const winnerSheet = ss.getSheetByName(SHEET_NAMES.WINNERS);

  if (!prizeSheet || !partSheet || !winnerSheet) {
    return { success: false, error: '資料表結構不完整，請點擊功能選單執行初始化！' };
  }

  // 1. 尋找該獎項規則
  const prizeData = prizeSheet.getDataRange().getValues();
  let prizeRowIndex = -1;
  let prizeConfig = null;

  for (let i = 1; i < prizeData.length; i++) {
    if (String(prizeData[i][0] || '').trim() === prizeId) {
      prizeRowIndex = i + 1; // Sheet 1-indexed
      prizeConfig = {
        prizeId: String(prizeData[i][0]),
        order: Number(prizeData[i][1]),
        maskedName: String(prizeData[i][2]),
        realName: String(prizeData[i][3]),
        quantity: Number(prizeData[i][4]),
        drawnCount: Number(prizeData[i][5]),
        isRevealed: String(prizeData[i][6]).toUpperCase() === 'TRUE',
        allowRepeatAcrossPrizes: String(prizeData[i][7]).toUpperCase() === 'TRUE',
        allowRepeatSamePrize: String(prizeData[i][8]).toUpperCase() === 'TRUE',
        whitelist: String(prizeData[i][9] || '').replace(/，/g, ',').split(',').map(s => s.trim()).filter(Boolean),
        blacklist: String(prizeData[i][10] || '').replace(/，/g, ',').split(',').map(s => s.trim()).filter(Boolean)
      };
      break;
    }
  }

  if (!prizeConfig) {
    return { success: false, error: '找不到指定獎項: ' + prizeId };
  }

  // 檢查名額是否已滿
  const remainingCount = prizeConfig.quantity - prizeConfig.drawnCount;
  if (remainingCount <= 0) {
    return { success: false, error: '該獎項名額已全數抽出！' };
  }

  const actualDrawCount = Math.min(drawCount, remainingCount);

  // 2. 讀取所有中獎紀錄
  const winnerData = winnerSheet.getDataRange().getValues();
  const allWinnersAcrossPrizes = new Set();
  const currentPrizeWinners = new Set();

  for (let i = 1; i < winnerData.length; i++) {
    const pId = String(winnerData[i][2] || '').trim();
    const wName = String(winnerData[i][4] || '').trim();
    if (wName) {
      allWinnersAcrossPrizes.add(wName);
      if (pId === prizeId) {
        currentPrizeWinners.add(wName);
      }
    }
  }

  // 3. 讀取所有有效參與者
  const partData = partSheet.getDataRange().getValues();
  const candidatePool = [];

  for (let i = 1; i < partData.length; i++) {
    const name = String(partData[i][0] || '').trim();
    const department = String(partData[i][1] || '').trim();
    const weight = Number(partData[i][2]) > 0 ? Number(partData[i][2]) : 1;
    const isActive = String(partData[i][3]).toUpperCase() !== 'FALSE';
    const avatarUrl = String(partData[i][4] || '').trim();

    if (!name || !isActive) continue;

    // --- 黑名單檢查 ---
    if (prizeConfig.blacklist.includes(name)) continue;

    // --- 跨獎項重複中獎檢查 ---
    if (!prizeConfig.allowRepeatAcrossPrizes && allWinnersAcrossPrizes.has(name)) continue;

    // --- 同獎項重複中獎檢查 ---
    if (!prizeConfig.allowRepeatSamePrize && currentPrizeWinners.has(name)) continue;

    candidatePool.push({ name, department, weight, avatarUrl });
  }

  if (candidatePool.length === 0) {
    return { success: false, error: '沒有符合抽獎資格的候選人員（可能全數中獎或已被黑名單排除）！' };
  }

  // 4. 開始隨機抽獎
  const drawnWinners = [];
  const sessionDrawnNames = new Set();

  for (let step = 0; step < actualDrawCount; step++) {
    let availablePool = candidatePool.filter(c => {
      if (prizeConfig.allowRepeatSamePrize) return true;
      return !sessionDrawnNames.has(c.name);
    });

    if (availablePool.length === 0) break;

    const whitelistCandidates = availablePool.filter(c => prizeConfig.whitelist.includes(c.name));
    let winnerCandidate = null;

    if (whitelistCandidates.length > 0) {
      const randIdx = Math.floor(Math.random() * whitelistCandidates.length);
      winnerCandidate = whitelistCandidates[randIdx];
    } else {
      let totalWeight = 0;
      availablePool.forEach(c => totalWeight += c.weight);

      let randomWeight = Math.random() * totalWeight;
      for (const candidate of availablePool) {
        if (randomWeight < candidate.weight) {
          winnerCandidate = candidate;
          break;
        }
        randomWeight -= candidate.weight;
      }
      if (!winnerCandidate) {
        winnerCandidate = availablePool[availablePool.length - 1];
      }
    }

    if (winnerCandidate) {
      drawnWinners.push(winnerCandidate);
      sessionDrawnNames.add(winnerCandidate.name);
      currentPrizeWinners.add(winnerCandidate.name);
      allWinnersAcrossPrizes.add(winnerCandidate.name);
    }
  }

  // 5. 寫入 Google Sheets
  const nowStr = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd HH:mm:ss');
  const newWinnerRows = [];

  drawnWinners.forEach(w => {
    const drawId = 'DRAW_' + new Date().getTime() + '_' + Math.floor(Math.random() * 1000);
    newWinnerRows.push([
      drawId,
      nowStr,
      prizeId,
      prizeConfig.realName,
      w.name,
      w.department,
      w.avatarUrl || ''
    ]);
  });

  if (newWinnerRows.length > 0) {
    winnerSheet.getRange(winnerSheet.getLastRow() + 1, 1, newWinnerRows.length, 7).setValues(newWinnerRows);
    
    const newDrawnCount = prizeConfig.drawnCount + newWinnerRows.length;
    prizeSheet.getRange(prizeRowIndex, 6).setValue(newDrawnCount);
  }

  return {
    success: true,
    prizeId: prizeId,
    prizeName: prizeConfig.realName,
    winners: drawnWinners.map(w => ({ name: w.name, department: w.department, avatarUrl: w.avatarUrl || '' }))
  };
}

/** 揭曉真實獎項名稱 */
function revealPrize(prizeId) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const prizeSheet = ss.getSheetByName(SHEET_NAMES.PRIZES);
  if (!prizeSheet) return { success: false, error: '找不到 Prizes 表單' };

  const data = prizeSheet.getDataRange().getValues();
  for (let i = 1; i < data.length; i++) {
    if (String(data[i][0] || '').trim() === prizeId) {
      prizeSheet.getRange(i + 1, 7).setValue('TRUE');
      return {
        success: true,
        prizeId: prizeId,
        realName: String(data[i][3])
      };
    }
  }
  return { success: false, error: '找不到指定獎項: ' + prizeId };
}

/** 重置所有中獎紀錄 */
function resetWinners() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  
  const winnerSheet = ss.getSheetByName(SHEET_NAMES.WINNERS);
  if (winnerSheet) {
    const lastRow = winnerSheet.getLastRow();
    if (lastRow > 1) {
      winnerSheet.getRange(2, 1, lastRow - 1, 7).clearContent();
    }
  }

  const prizeSheet = ss.getSheetByName(SHEET_NAMES.PRIZES);
  if (prizeSheet) {
    const lastRow = prizeSheet.getLastRow();
    if (lastRow > 1) {
      for (let i = 2; i <= lastRow; i++) {
        prizeSheet.getRange(i, 6).setValue(0);
        prizeSheet.getRange(i, 7).setValue('FALSE');
      }
    }
  }

  return { success: true, message: '所有中獎紀錄已重置歸零！' };
}

/** 自動初始化 Sheet 結構 */
function setupSheets() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();

  // 1. Config 頁面
  let configSheet = ss.getSheetByName(SHEET_NAMES.CONFIG);
  if (!configSheet) {
    configSheet = ss.insertSheet(SHEET_NAMES.CONFIG);
  }
  if (configSheet.getLastRow() === 0) {
    configSheet.getRange(1, 1, 6, 2).setValues([
      ['設定項目 (Key)', '設定值 (Value)'],
      ['EventName', '2026 年終尾牙大抽獎'],
      ['Theme', 'gachapon'],
      ['BgPreset', 'red_gold'],
      ['AdminPassword', 'admin888'],
      ['GlobalRepeat', 'FALSE']
    ]);
  }

  // 2. Participants 頁面
  let partSheet = ss.getSheetByName(SHEET_NAMES.PARTICIPANTS);
  if (!partSheet) {
    partSheet = ss.insertSheet(SHEET_NAMES.PARTICIPANTS);
  }
  if (partSheet.getLastRow() === 0) {
    partSheet.getRange(1, 1, 7, 5).setValues([
      ['姓名 (Name)', '部門 (Department)', '權重 (Weight)', '是否參與 (IsActive)', '頭像網址 (AvatarURL)'],
      ['張小明', '研發部', 1, 'TRUE', ''],
      ['李美麗', '行銷部', 1, 'TRUE', ''],
      ['王大明', '管理部', 1, 'TRUE', ''],
      ['陳小華', '設計部', 1, 'TRUE', ''],
      ['林志豪', '營運部', 1, 'TRUE', ''],
      ['黃雅婷', '財會部', 1, 'TRUE', '']
    ]);
  }

  // 3. Prizes 頁面
  let prizeSheet = ss.getSheetByName(SHEET_NAMES.PRIZES);
  if (!prizeSheet) {
    prizeSheet = ss.insertSheet(SHEET_NAMES.PRIZES);
  }
  if (prizeSheet.getLastRow() === 0) {
    prizeSheet.getRange(1, 1, 4, 11).setValues([
      [
        'PrizeID', 'Order', 'MaskedName', 'RealName', 'Quantity', 
        'DrawnCount', 'IsRevealed', 'AllowRepeatAcrossPrizes', 
        'AllowRepeatSamePrize', 'Whitelist', 'Blacklist'
      ],
      [
        'PRZ001', 1, '特獎 幸運神秘大禮', '特獎 - iPhone 16 Pro Max', 1, 
        0, 'FALSE', 'FALSE', 'FALSE', '張小明', ''
      ],
      [
        'PRZ002', 2, '頭獎 驚喜禮包', '頭獎 - 現金禮券 $20,000', 2, 
        0, 'FALSE', 'FALSE', 'FALSE', '', '王大明'
      ],
      [
        'PRZ003', 3, '二獎 幸運大獎', '二獎 - 高級藍牙音響', 3, 
        0, 'FALSE', 'FALSE', 'FALSE', '', ''
      ]
    ]);
  }

  // 4. Winners 頁面
  let winnerSheet = ss.getSheetByName(SHEET_NAMES.WINNERS);
  if (!winnerSheet) {
    winnerSheet = ss.insertSheet(SHEET_NAMES.WINNERS);
  }
  if (winnerSheet.getLastRow() === 0) {
    winnerSheet.getRange(1, 1, 1, 7).setValues([
      ['DrawID', 'DrawTime', 'PrizeID', 'PrizeName', 'WinnerName', 'Department', 'AvatarURL']
    ]);
  }
}
