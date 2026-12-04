# 技術內容查證結果

查證對象：`content/ch01.md`～`content/ch14.md`。行號是查證時的行號。2026-12-04 已直接修正下面「確定要改」的 4 處，以及標示「已修正」的 2 處，其他內容沒有改。

## 結論

- 十四章全部讀過一遍。沒有找到會讓讀者學錯控制原理的公式錯誤。
- 找到 4 處確定要改的錯誤，以及 5 處寫得不夠清楚的地方。
- 另外有 3 個提醒，不算錯。

## 確定要改（4 處，已修正）

### 1. 論文作者寫錯
- 位置：第 12 章第 5074 行
- 原文：「Haifeng Zhang 等：A Brief Survey of Observers for Disturbance Estimation and Compensation」
- 正確：作者是 Teng Li、Hongjun Xing、Ehsan Hashemi、Hamid D. Taghirad、Mahdi Tavakoli。
- 依據：[Crossref 書目資料](https://api.crossref.org/works/10.1017%2FS0263574723001091)

### 2. 論文書名對不上
- 位置：第 12 章第 5072 行
- 原文：「Kouhei Ohnishi 等：Advanced Motion Control in Mechatronics」
- 應為：Kouhei Ohnishi、Shibata、Murakami 的「Motion Control for Advanced Mechatronics」。
- 依據：[Crossref 書目資料](https://api.crossref.org/works/10.1109%2F3516.491410)。用原文書名搜尋，找不到同名著作，最接近的就是這一篇，所以「原本想引用的是它」是推斷。

### 3. PX4 陀螺儀濾波順序寫反
- 位置：第 12 章 12.104 節（約第 3521 行起）
- 原文：固定陷波 → 動態陷波 → 低通
- 正確：動態陷波 → 固定陷波 → 低通
- 補充：原文有提醒「實際順序依韌體版本確認」，影響較小。
- 依據：[PX4 原始碼](https://github.com/PX4/PX4-Autopilot/blob/main/src/modules/sensors/vehicle_angular_velocity/VehicleAngularVelocity.cpp) 的 `FilterAngularVelocity`（2026-12-04 的 main 分支）

### 4. 平行夾爪不是平行機構的代表
- 位置：第 2 章 2.18.3 節（第 1903 行起）
- 原文：把 Parallel Gripper 列為平行機構，與 Delta、Stewart 並列。
- 問題：「平行夾爪」指兩片夾指平行移動，不代表有多條運動鏈撐同一個平台。
- 建議：刪掉這一列，或加註說明。
- 依據：名詞定義，由查證者自行判斷。

## 寫得不夠清楚（5 處）

以下都由查證者自行推導判斷，沒有另外找外部資料。

| 位置 | 問題 | 建議 |
|---|---|---|
| 第 4 章 945～957 行（已修正） | 三相電流寫成 I cos θe，沒說 θe 是什麼角。若把它當成轉子角（d 軸對齊 a 相），會得到全是 d 軸的電流，表貼式馬達不會出力 | 註明 θe 是電流向量的角度；若是轉子角，a 相改為 −I sin θe，另兩相同樣各差 120° |
| 第 3 章 1818～1830 行（已修正） | 流程圖列了「外部作用力」，公式沒有這一項 | 公式加上 JᵀF，或註明先忽略 |
| 第 5 章 3723～3731 行 | 標題是「常見強健損失函數」，但 RANSAC 與 Gating 是挑選資料的方法，不是損失函數 | 標題改為「常見強健處理方法」 |
| 第 2 章 1589 與 1598 行、第 8 章 1725 行 | 大寫 Exp、Log 又加上 [·]× 或 ∨。常見寫法是大寫直接對向量運算、小寫對矩陣運算，兩套混在一起 | 統一成一套 |
| 第 5 章 2442 行 | 同上 | 同上 |

## 提醒（不算錯）

- **ISO/TS 15066**（第 13 章 3920 行）：協作機器人的要求已大致併入 ISO 10218:2025。[ISO 網頁](https://www.iso.org/standard/62996.html)在搜尋結果中仍列為現行，引用前請再確認。
- **ROS 2 連結**（第 13 章 5710 行）：指向測試網站 `repo.test.ros2.org`，建議改成 `docs.ros.org`。
- **Capture Point 連結**（第 10 章 5297 行）：指向 IEEE 的測試網站 `xplorestaging.ieee.org`，建議改成 `ieeexplore.ieee.org`。

## 怎麼查的

- **公式與數字**：由 AI 逐章閱讀，重要公式與數值例子動手重算。不是每一句都找了外部資料。
- **參考連結**：98 個不同網址全部連線測試。84 個正常；1 個回應 202；12 個網站拒絕自動程式（403 或 418），不代表連結壞掉；1 個因本機憑證驗證問題連不上（第 6 章 5385 行）。
- **連結對不對題**：只抽查其中一部分，沒有逐一核對網頁內容。
- **延伸閱讀書目**：全部看過，有疑問的才查 Crossref。

## 沒有查到的部分

- 標準只核對了編號與主題，沒有讀付費條文。
- PX4 等軟體只對照查證當天的版本，以後可能改變。
- 沒有請專業人士複審。
