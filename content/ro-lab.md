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
| R1.3 Service | [Phase 04](https://github.com/gino07172002/ros2-learning-notes/tree/main/phase-04-services-toggle) | 用 Service 開關避障 |
| R1.4 Action | [Phase 13](https://github.com/gino07172002/ros2-learning-notes/tree/main/phase-13-actions-advanced) | 長時間任務：進度回報與取消 |
| R1.6 Interface | [Phase 08](https://github.com/gino07172002/ros2-learning-notes/tree/main/phase-08-custom-interfaces) | 自己定義 .msg、.srv、.action |
| R1.7 Parameter | [Phase 06](https://github.com/gino07172002/ros2-learning-notes/tree/main/phase-06-parameters) | 不改程式調整節點行為 |
| R1.8 Launch、R1.9 Namespace 與 Remap | [Phase 10](https://github.com/gino07172002/ros2-learning-notes/tree/main/phase-10-launch-files-basics)、[Phase 11](https://github.com/gino07172002/ros2-learning-notes/tree/main/phase-11-launch-files-advanced) | 一次開多個節點、條件啟動、命名空間 |
| R1.10 Lifecycle Node、R1.12 Composition | [Phase 09](https://github.com/gino07172002/ros2-learning-notes/tree/main/phase-09-executors-lifecycle-composition)、[Phase 37](https://github.com/gino07172002/ros2-learning-notes/tree/main/phase-37-lifecycle-diagnostics) | 受管節點的狀態切換；多個節點放進同一個程式 |
| R1.13 多台電腦 | [Phase 20](https://github.com/gino07172002/ros2-learning-notes/tree/main/phase-20-multi-machine) | ROS_DOMAIN_ID 與跨電腦通訊 |
| 整章總練習 | [Phase 07](https://github.com/gino07172002/ros2-learning-notes/tree/main/phase-07-mini-capstone-1)、[Capstone 1](https://github.com/gino07172002/ros2-learning-notes/tree/main/phase-14-capstone-1) | 把參數、服務、光達、受管節點組成一個小系統 |

---

# 第二章　機器人描述與座標

| 本文 | 學習筆記 | 做什麼 |
|---|---|---|
| R2.1 URDF、R2.2 Xacro、R2.6 robot_state_publisher | [Phase 15](https://github.com/gino07172002/ros2-learning-notes/tree/main/phase-15-urdf) | 用 xacro 寫兩輪差速車，讓 robot_state_publisher 發出 TF 樹 |
| R2.2 Xacro（巨集與拆檔） | [Phase 20B](https://github.com/gino07172002/ros2-learning-notes/tree/main/phase-20B-arm-urdf) | 用巨集寫六軸手臂，加上 MoveIt 要的 SRDF |
| R2.5 TF 樹、R2.7 固定與會動的座標、R2.9～R2.11 座標的時間 | [Phase 16](https://github.com/gino07172002/ros2-learning-notes/tree/main/phase-16-tf2) | 自己發布固定與會動的座標、查詢座標、看懂時間相關的錯誤 |
| R2.8 odom → base_link | [Phase 20A](https://github.com/gino07172002/ros2-learning-notes/tree/main/phase-20A-odometry-ekf) | 里程計與 IMU 融合，發布 odom 座標 |
| R2.8 map → odom | [Phase 21A](https://github.com/gino07172002/ros2-learning-notes/tree/main/phase-21A-slam-toolbox) | SLAM 建圖並發布 map → odom |
| R2.12 模擬時間 | [Phase 17](https://github.com/gino07172002/ros2-learning-notes/tree/main/phase-17-gazebo) | 在 Gazebo 裡放入機器人，檢查模擬中的 TF 樹 |

---

# 第三章　通訊、時間與即時性

| 本文 | 學習筆記 | 做什麼 |
|---|---|---|
| R3.2～R3.7 QoS（可靠度、佇列、Durability、Deadline、不相容） | [Phase 26](https://github.com/gino07172002/ros2-learning-notes/tree/main/phase-26-dds-qos) | 換不同 QoS 設定，看收不收得到；找出「收不到資料」的不相容設定 |
| R3.8～R3.10 Executor 與 Callback Group | [Phase 09](https://github.com/gino07172002/ros2-learning-notes/tree/main/phase-09-executors-lifecycle-composition) | 比較單執行緒與多執行緒 executor；改用 Reentrant callback group |
| R3.12 同一個程式內傳遞 | [Phase 09](https://github.com/gino07172002/ros2-learning-notes/tree/main/phase-09-executors-lifecycle-composition) | 多個節點放進同一個程式，比較大資料的 CPU 用量 |
| R3.13 中介軟體與網路 | [Phase 20](https://github.com/gino07172002/ros2-learning-notes/tree/main/phase-20-multi-machine) | 跨電腦通訊、Discovery Server、指定中介軟體 |

---

# 第四章　ros2_control

| 本文 | 學習筆記 | 做什麼 |
|---|---|---|
| R4.2 read → update → write、R4.3 硬體介面、R4.5 控制器管理者、R4.7 Broadcaster、R4.12 假硬體 | [Phase 18](https://github.com/gino07172002/ros2-learning-notes/tree/main/phase-18-ros2-control) | 在 URDF 加 `<ros2_control>` 區塊，用假硬體載入控制器，送命令看狀態變化 |
| R4.3 硬體介面與控制器都是外掛程式 | [Phase 19](https://github.com/gino07172002/ros2-learning-notes/tree/main/phase-19-pluginlib) | 自己寫一個外掛程式，在執行時載入 |
| R4.12 在模擬器裡用同一套控制器 | [Phase 17](https://github.com/gino07172002/ros2-learning-notes/tree/main/phase-17-gazebo) | 在 Gazebo 裡放入機器人 |

---

# 第五章　估測、導航與操作

| 本文 | 學習筆記 | 做什麼 |
|---|---|---|
| R5.2 robot_localization、R5.3 訊息裡的誤差 | [Phase 20A](https://github.com/gino07172002/ros2-learning-notes/tree/main/phase-20A-odometry-ekf) | 輪子里程計與 IMU 融合；填寫協方差，看融合後的累積誤差變小 |
| R5.4 SLAM 與定位 | [Phase 21A](https://github.com/gino07172002/ros2-learning-notes/tree/main/phase-21A-slam-toolbox) | 用 slam_toolbox 建地圖 |
| R5.5 Nav2 是一組伺服器、R5.6 代價地圖 | [Phase 22A](https://github.com/gino07172002/ros2-learning-notes/tree/main/phase-22A-nav2-basics) | 啟動 Nav2 的各個節點、載入地圖 |
| R5.7 行為樹 | [Phase 23A](https://github.com/gino07172002/ros2-learning-notes/tree/main/phase-23A-nav2-bt-plugin)、[Phase 30](https://github.com/gino07172002/ros2-learning-notes/tree/main/phase-30-nav2-bt-advanced) | 自己寫行為樹節點：電量低就回去充電 |
| R5.10 MoveIt 2、R5.12 交給 ros2_control | [Phase 21B](https://github.com/gino07172002/ros2-learning-notes/tree/main/phase-21B-moveit-setup-assistant)、[Phase 22B](https://github.com/gino07172002/ros2-learning-notes/tree/main/phase-22B-moveit-cpp) | 產生 MoveIt 2 的設定；用程式規劃手臂軌跡 |
| 整章總練習 | [Capstone A](https://github.com/gino07172002/ros2-learning-notes/tree/main/phase-CapstoneA-mobile) | Gazebo、Nav2、SLAM、自訂行為樹組成一條自動巡航 |

---

# 第六章　模擬、記錄、診斷與部署

| 本文 | 學習筆記 | 做什麼 |
|---|---|---|
| R6.1 Gazebo、R6.2 模擬時間 | [Phase 17](https://github.com/gino07172002/ros2-learning-notes/tree/main/phase-17-gazebo) | 在 Gazebo 裡放入機器人，檢查模擬中的感測器與座標 |
| R6.4～R6.6 rosbag2 | [Phase 05](https://github.com/gino07172002/ros2-learning-notes/tree/main/phase-05-debug-tools)、[Phase 32](https://github.com/gino07172002/ros2-learning-notes/tree/main/phase-32-rosbag2-advanced) | 錄製與重播；只錄需要的 Topic、QoS 設定、拿錄下的資料離線建圖 |
| R6.7、R6.8 診斷 | [Phase 36](https://github.com/gino07172002/ros2-learning-notes/tree/main/phase-36-diagnostics-watchdog)、[Phase 37](https://github.com/gino07172002/ros2-learning-notes/tree/main/phase-37-lifecycle-diagnostics) | 監控多個 Topic，沒收到就標 ERROR；把受管節點的狀態接到診斷 |
| R6.9 查問題的工具 | [Phase 05](https://github.com/gino07172002/ros2-learning-notes/tree/main/phase-05-debug-tools)、[Phase 35](https://github.com/gino07172002/ros2-learning-notes/tree/main/phase-35-foxglove-bridge) | 畫出通訊圖、即時繪圖；用瀏覽器看 Topic、座標與診斷 |
| R6.11 容器 | [Phase 24](https://github.com/gino07172002/ros2-learning-notes/tree/main/phase-24-docker) | 把整套程式包成容器，一個指令開兩個容器互通 |
| R6.12 自動測試 | [Phase 12](https://github.com/gino07172002/ros2-learning-notes/tree/main/phase-12-testing)、[Phase 25](https://github.com/gino07172002/ros2-learning-notes/tree/main/phase-25-ci-cd) | 單元測試與整合測試；每次上傳程式自動跑測試、建映像檔 |
| 全篇總練習 | [Capstone Final](https://github.com/gino07172002/ros2-learning-notes/tree/main/phase-Capstone-Final) | 把整套移動機器人系統包成容器，一個指令在任何電腦上重現 |
