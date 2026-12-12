# ROS 2 篇　附錄　動手做對照
## Hands-on Lab Map

---

# 這份附錄是什麼

ROS 2 篇的本文講觀念，示範都在網頁裡模擬，不是真的 ROS 2。

要真的動手做，請看另一份 [ROS 2 學習筆記](https://github.com/gino07172002/ros2-learning-notes)：每個 phase 是一個可以編譯、執行的專案，附有步驟和踩雷紀錄。這份附錄只列出「本文的哪一節，對應筆記的哪一個 phase」，不重複筆記的內容。

使用時的順序建議：

1. 先讀本文的一節，弄懂為什麼。
2. 再到對應的 phase 照著做。
3. 做完回來看本文的示範，對照真機或模擬器上看到的現象。

---

# 版本與環境

- 學習筆記用的是 ROS 2 **Humble**，官方支援到 2027 年 5 月。
- 本篇寫作時（2026 年），最新的長期支援版是 **Lyrical**（支援到 2031 年），前一個是 **Jazzy**（支援到 2029 年）。
- 本文的觀念在這幾個版本都成立。指令和套件名稱偶爾會因版本不同而改變，照著筆記做時，以筆記所寫的版本為準。
- 環境設定（雲端的 TheConstructSim，或本機的 WSL2）見筆記的 [SETUP.md](https://github.com/gino07172002/ros2-learning-notes/blob/main/SETUP.md)。

---

# 第一章　把機器人控制系統拆成節點

| 本文 | 學習筆記 | 做什麼 |
|---|---|---|
| R1.1 Node、R1.2 Topic | [Phase 01](https://github.com/gino07172002/ros2-learning-notes/tree/main/phase-01-cloud-env-first-publisher)、[Phase 03](https://github.com/gino07172002/ros2-learning-notes/tree/main/phase-03-subscriber-lidar-brake) | 寫第一個發布者；訂閱光達、偵測到障礙物就煞車 |
| R1.2 資料舊了誰會發現 | [Phase 04](https://github.com/gino07172002/ros2-learning-notes/tree/main/phase-04-services-toggle)、[Phase 36](https://github.com/gino07172002/ros2-learning-notes/tree/main/phase-36-diagnostics-watchdog) | 關掉避障後，前一筆速度命令還在；用心跳與逾時監控多個 topic |
| R1.3 Interface | [Phase 08](https://github.com/gino07172002/ros2-learning-notes/tree/main/phase-08-custom-interfaces) | 自己定義 .msg、.srv、.action |
| R1.4 Service | [Phase 04](https://github.com/gino07172002/ros2-learning-notes/tree/main/phase-04-services-toggle) | 用 Service 開關避障 |
| R1.5 Action | [Phase 13](https://github.com/gino07172002/ros2-learning-notes/tree/main/phase-13-actions-advanced) | 長時間任務：進度回報與取消 |
| R1.7 Parameter | [Phase 06](https://github.com/gino07172002/ros2-learning-notes/tree/main/phase-06-parameters) | 不改程式調整節點行為 |
| R1.8 Launch、R1.9 Namespace 與 Remap | [Phase 10](https://github.com/gino07172002/ros2-learning-notes/tree/main/phase-10-launch-files-basics)、[Phase 11](https://github.com/gino07172002/ros2-learning-notes/tree/main/phase-11-launch-files-advanced) | 一次開多個節點、條件啟動、命名空間 |
| R1.10 Lifecycle Node、R1.12 Composition | [Phase 09](https://github.com/gino07172002/ros2-learning-notes/tree/main/phase-09-executors-lifecycle-composition)、[Phase 37](https://github.com/gino07172002/ros2-learning-notes/tree/main/phase-37-lifecycle-diagnostics) | 受管節點的狀態切換；多個節點放進同一個程式 |
| R1.13 多台電腦 | [Phase 20](https://github.com/gino07172002/ros2-learning-notes/tree/main/phase-20-multi-machine) | ROS_DOMAIN_ID 與跨電腦通訊 |
| 整章總練習 | [Phase 07](https://github.com/gino07172002/ros2-learning-notes/tree/main/phase-07-mini-capstone-1)、[Capstone 1](https://github.com/gino07172002/ros2-learning-notes/tree/main/phase-14-capstone-1) | 把參數、服務、光達、受管節點組成一個小系統 |

---

# 其他各章

第二章以後的對照，會在各章完成時補上。
