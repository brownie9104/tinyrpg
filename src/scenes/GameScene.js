(function () {
    class GameScene {
        constructor(sceneManager) {
            this.sceneManager = sceneManager;
            this.display = null;
            this.map = null;
            this.player = null;

            // Viewport settings
            this.viewportWidth = 40;
            this.viewportHeight = 25;
            this.projectiles = [];
            this.floatingTexts = [];
            this.activeSkills = []; // For duration/tick based skills
            this.deadMonsters = []; // Respawn Queue
            this.vfx = new window.MugRPG.VFXSystem();

            // Dialogue State
            this.isDialogueOpen = false;
            this.isSkillUIOpen = false;
            this.isStatsUIOpen = false;
            this.skillUISelection = 0; // Index of selected skill in list
            this.dialogueSelection = 0; // Index for dialogue options
            this.itemDetailSelection = 0; // Index for item actions

            // Merchant State
            this.isMerchantOpen = false;
            this.merchantSelection = 0;
            this.merchantTab = 'buy'; // 'buy' or 'sell'
            this.activeMerchant = null; // The NPC object

            // UI Cache
            this.ui = {};

            // Inventory State
            this.inventoryTab = 'bag'; // 'equip' or 'bag'
            this.inventorySelection = 0;

            // Auto Hunt State
            this.isAutoHunting = false;
            this.autoHuntStartPos = null;
            this.autoHuntTimer = 0;

            // Regeneration Tick
            this.tickTimer = 0;
        }

        enter() {
            console.log("Entered Game Scene");
            this.renderLayout();
            this.initGame();
            this.cacheUI();

            // Initial Draw
            this.updateDisplay();
            this.updateSidebarUI();

            // Event Listeners for Dialogue
            this.dialogueHandler = this.handleDialogueInput.bind(this);
            window.addEventListener('keydown', this.dialogueHandler);
        }

        exit() {
            console.log("Exited Game Scene");
            const container = document.getElementById("game-container");
            if (container) container.innerHTML = "";
            window.removeEventListener('keydown', this.dialogueHandler);
        }

        cacheUI() {
            // Cache frequently used DOM elements
            this.ui.invModal = document.getElementById("inventory-modal");
            this.ui.questModal = document.getElementById("quest-modal");
            this.ui.itemDetailModal = document.getElementById("item-detail-modal");
            this.ui.statsModal = document.getElementById("stats-modal");
            this.ui.skillModal = document.getElementById("skill-modal");
            this.ui.merchantModal = document.getElementById("merchant-modal");

            // Sidebar elements
            this.ui.header = document.getElementById("sb-header");
            this.ui.expBar = document.getElementById("sb-exp-bar-fill");
            this.ui.hpBar = document.getElementById("sb-hp-bar-fill");
            this.ui.mpBar = document.getElementById("sb-mp-bar-fill");
            this.ui.gold = document.getElementById("sb-gold");
            this.ui.skillList = document.getElementById("sb-skill-list");
        }

        handleDialogueInput(event) {
            if (this.isDialogueOpen) {
                const optDiv = document.getElementById("dialogue-options");
                const buttons = optDiv ? optDiv.querySelectorAll("button") : [];

                if (event.key === "Escape") {
                    this.closeDialogue();
                    return;
                } else if (event.key === "ArrowLeft") {
                    this.dialogueSelection--;
                    if (this.dialogueSelection < 0) this.dialogueSelection = buttons.length - 1;
                    this.updateDialogueSelection(buttons);
                } else if (event.key === "ArrowRight") {
                    this.dialogueSelection++;
                    if (this.dialogueSelection >= buttons.length) this.dialogueSelection = 0;
                    this.updateDialogueSelection(buttons);
                } else if (event.key === "Enter" || event.key === " ") {
                    if (buttons[this.dialogueSelection]) {
                        buttons[this.dialogueSelection].click();
                    }
                }

                event.preventDefault();
                event.stopPropagation();
            }
        }

        updateDialogueSelection(buttons) {
            buttons.forEach((btn, idx) => {
                if (idx === this.dialogueSelection) btn.classList.add("selected");
                else btn.classList.remove("selected");
            });
        }

        handleItemDetailInput(event) {
            const actions = document.getElementById("item-detail-actions");
            const buttons = actions ? actions.querySelectorAll("button") : [];

            if (event.key === "Escape") {
                this.isItemDetailOpen = false;
                if (this.ui.itemDetailModal) this.ui.itemDetailModal.classList.add("hidden");
                return;
            } else if (event.key === "ArrowLeft") {
                this.itemDetailSelection--;
                if (this.itemDetailSelection < 0) this.itemDetailSelection = buttons.length - 1;
                this.updateItemDetailSelection(buttons);
            } else if (event.key === "ArrowRight") {
                this.itemDetailSelection++;
                if (this.itemDetailSelection >= buttons.length) this.itemDetailSelection = 0;
                this.updateItemDetailSelection(buttons);
            } else if (event.key === "Enter" || event.key === " ") {
                if (buttons[this.itemDetailSelection]) {
                    buttons[this.itemDetailSelection].click();
                }
            }

            event.preventDefault();
            event.stopPropagation();
        }

        updateItemDetailSelection(buttons) {
            buttons.forEach((btn, idx) => {
                if (idx === this.itemDetailSelection) btn.classList.add("selected");
                else btn.classList.remove("selected");
            });
        }

        handleInput(event) {
            // Global Input: Escape closes everything
            if (event.key === "Escape") {
                this.isInventoryOpen = false;
                this.isQuestLogOpen = false;
                this.isItemDetailOpen = false;
                this.isStatsUIOpen = false;
                this.isSkillUIOpen = false;
                this.closeDialogue();
                if (this.isMerchantOpen) this.toggleMerchantUI(); // Ensure Merchant UI closes too

                if (this.ui.invModal) this.ui.invModal.classList.add("hidden");
                if (this.ui.questModal) this.ui.questModal.classList.add("hidden");
                if (this.ui.itemDetailModal) this.ui.itemDetailModal.classList.add("hidden");
                if (this.ui.statsModal) this.ui.statsModal.classList.add("hidden");
                if (this.ui.skillModal) this.ui.skillModal.classList.add("hidden");

                // Fix: Ensure Dungeon List closes
                if (this.isDungeonListOpen) {
                    this.isDungeonListOpen = false;
                    const dModal = document.getElementById(window.MugRPG.Data.UI.DungeonList.modalId);
                    if (dModal) dModal.classList.add("hidden");
                }
                // Merchant Modal handled by toggleMerchantUI

                this.updateDisplay();
                return;
            }

            if (this.isDialogueOpen) return;
            if (this.isMerchantOpen) {
                this.handleMerchantInput(event);
                return;
            }
            if (this.isJobMenuOpen) {
                this.handleJobSelectionInput(event);
                return;
            }

            if (this.isDungeonListOpen) {
                this.handleDungeonListInput(event);
                return;
            }

            if (this.isItemDetailOpen) {
                this.handleItemDetailInput(event);
                return;
            }

            // Global Toggles
            const key = event.key.toLowerCase();
            if (key === 'i') { this.toggleInventory(); return; }
            if (key === 'h') { this.toggleDungeonList(); return; }
            if (key === 'c') { this.saveGame(); this.log("게임이 저장되었습니다!"); return; }
            if (key === 'j') { this.toggleQuestLog(); return; }
            if (key === 'k') { this.toggleSkillUI(); return; }
            if (key === 'u') { this.toggleStatsUI(); return; }
            if (key === 'm') {
                this.isAutoHunting = !this.isAutoHunting;
                if (this.isAutoHunting) {
                    this.autoHuntStartPos = { x: this.player.x, y: this.player.y };
                    this.log("자동 사냥을 시작합니다.");
                } else {
                    this.autoHuntStartPos = null;
                    this.log("자동 사냥을 종료합니다.");
                }
                this.updateSidebarUI();
                return;
            }

            if (this.isSkillUIOpen) {
                this.handleSkillUIInput(event);
                return;
            }

            if (this.isInventoryOpen) {
                this.handleInventoryInput(event);
                return;
            }

            if (this.isQuestLogOpen || this.isStatsUIOpen) return;

            let dx = 0;
            let dy = 0;

            if (event.key === "ArrowUp") dy = -1;
            else if (event.key === "ArrowDown") dy = 1;
            else if (event.key === "ArrowLeft") dx = -1;
            else if (event.key === "ArrowRight") dx = 1;

            else if (key === 'z') {
                this.tryInteract();
                return;
            }

            // Skill Keys
            else if (['q', 'w', 'e', 'r'].includes(key)) {
                const keyIndex = ['q', 'w', 'e', 'r'].indexOf(key);
                if (this.player.skills[keyIndex] !== undefined) {
                    const skillId = this.player.skills[keyIndex];
                    window.MugRPG.SkillSystem.execute(skillId, this.player, this.map, this);
                } else {
                    this.log("사용 가능한 스킬이 없습니다.");
                }
                return;
            }
            else if (event.key === " ") {
                if (this.tryInteract()) return;
                // Fallback to primary skill
                window.MugRPG.SkillSystem.execute(this.player.skills[0], this.player, this.map, this);
                return;
            }

            if (dx !== 0 || dy !== 0 || ['q', 'w', 'e', 'r', 'z', ' '].includes(key)) {
                if (this.isAutoHunting) {
                    this.isAutoHunting = false;
                    this.autoHuntStartPos = null;
                    this.log("수동 조작으로 인해 자동 사냥이 종료되었습니다.");
                    this.updateSidebarUI();
                }
            }

            if (dx !== 0 || dy !== 0) {
                // Update Facing Immediate (Allow turning even if blocked)
                if (dx > 0) this.player.facing = { x: 1, y: 0 };
                else if (dx < 0) this.player.facing = { x: -1, y: 0 };
                else if (dy > 0) this.player.facing = { x: 0, y: 1 };
                else if (dy < 0) this.player.facing = { x: 0, y: -1 };

                const newX = this.player.x + dx;
                const newY = this.player.y + dy;

                // 1. Check for NPC
                const npc = this.map.npcs.find(n => n.x === newX && n.y === newY);
                if (npc) {
                    npc.interact(this.player, this);
                    return;
                }

                // 2. Check for Monster (Block, No Attack)
                // Optimization: Use getMonsterAt (O(1))
                const monster = this.map.getMonsterAt(newX, newY);
                if (monster && !monster.isDead) {
                    this.log(`${monster.name}이(가) 길을 막고 있습니다.`);
                    return;
                }

                // 3. Check Dungeon Entrance / Exit
                const tile = this.map.getTile(newX, newY);
                if (tile) {
                    if (tile.isEntrance) {
                        let biomeId = tile.biomeId;
                        if (!biomeId) {
                            // Fallback: Check generatedBiomes for location match
                            const match = this.map.generatedBiomes.find(
                                b => Math.abs(b.x - newX) <= 1 && Math.abs(b.y - newY) <= 1
                            );
                            if (match) biomeId = match.id;
                            console.log(`[GameScene] Spatial Fallback for Dungeon Entrance: ${biomeId} at ${newX},${newY}`);
                        }
                        this.enterDungeon(biomeId);
                        return;
                    } else if (tile.isExit) {
                        this.exitDungeon();
                        return;
                    }
                }

                const moved = this.player.move(dx, dy, this.map);
                if (moved) {
                    this.updateDisplay();
                    this.updateSidebarUI();
                } else {
                    this.log("이동할 수 없습니다.");
                }
            } else {
                // Check Bounds for Map Transition (Naïve)
                const nextX = this.player.x + dx;
                const nextY = this.player.y + dy;
                if (nextX < 0 || nextX >= this.map.width || nextY < 0 || nextY >= this.map.height) {
                    this.log("새로운 지역으로 이동합니다...");
                    this.loadNextLevel();
                }
            }
        }

        showItemDetail(item) {
            this.isItemDetailOpen = true;
            const modal = this.ui.itemDetailModal || document.getElementById("item-detail-modal");
            if (!modal) return;

            modal.classList.remove("hidden");
            const content = document.getElementById("item-detail-content");

            let html = `<h2>${item.name}</h2>`;
            html += `<p>${item.desc || item.description || ''}</p>`;
            html += `<hr style="border:0; border-top:1px solid #444; margin:10px 0;">`;

            let diffHtml = "";

            if (item.type === 'weapon' || item.type === 'equipment') {
                const current = this.player.equipment[item.slot];
                const fmtDiff = (label, newVal, oldVal) => {
                    const diff = (newVal || 0) - (oldVal || 0);
                    if (diff === 0) return "";
                    const color = diff > 0 ? '#4f4' : '#f44';
                    const sign = diff > 0 ? '+' : '';
                    return `<div>${label} <span style="color:${color}">(${sign}${diff})</span></div>`;
                };

                const getBaseStat = (i, key) => ((i.stats && i.stats[key]) ? i.stats[key] : 0);

                diffHtml += fmtDiff("공격력", item.atk, current ? current.atk : 0);
                diffHtml += fmtDiff("방어력", item.def, current ? current.def : 0);
                diffHtml += fmtDiff("힘 (STR)", getBaseStat(item, 'str'), current ? getBaseStat(current, 'str') : 0);
                diffHtml += fmtDiff("민첩 (DEX)", getBaseStat(item, 'dex'), current ? getBaseStat(current, 'dex') : 0);
                diffHtml += fmtDiff("지능 (WIS)", getBaseStat(item, 'wis'), current ? getBaseStat(current, 'wis') : 0);

                if (!diffHtml) diffHtml = "<div style='color:#888'>능력치 변화 없음</div>";
            }

            html += `<div class="stat-diff">${diffHtml}</div>`;
            content.innerHTML = html;

            const actions = document.getElementById("item-detail-actions");
            actions.innerHTML = "";

            const close = () => {
                this.isItemDetailOpen = false;
                modal.classList.add("hidden");
            };

            if (item.type === 'consumable') {
                const btn = document.createElement("button");
                btn.className = "dialogue-btn";
                btn.innerText = "사용";
                btn.onclick = () => {
                    if (window.MugRPG.ItemSystem.use(item, this.player, { map: this.map, scene: this })) {
                        if (item.uid) {
                            this.player.inventory = this.player.inventory.filter(i => i.uid !== item.uid);
                        } else {
                            const slot = this.player.inventory.find(i => i.id === item.id && !i.uid);
                            if (slot) {
                                slot.count--;
                                if (slot.count <= 0) this.player.inventory = this.player.inventory.filter(i => i !== slot);
                            }
                        }
                        this.log(`${item.name} 사용함.`);
                        this.updateSidebarUI();
                        this.renderInventoryModal();
                        close();
                    }
                };
                actions.appendChild(btn);
            } else if (item.type === 'weapon' || item.type === 'equipment') {
                const btn = document.createElement("button");
                btn.className = "dialogue-btn";
                btn.innerText = "장착";
                btn.onclick = () => {
                    // ItemSystem.equip now handles removing from inventory automatically
                    if (window.MugRPG.ItemSystem.equip(item, this.player)) {
                        this.log(`${item.name} 장착함.`);
                        this.updateSidebarUI();
                        this.renderInventoryModal();
                        close();
                    } else {
                        this.log("장착할 수 없습니다.");
                    }
                };
                actions.appendChild(btn);
            }

            const closeBtn = document.createElement("button");
            closeBtn.className = "dialogue-btn";
            closeBtn.innerText = "닫기";
            closeBtn.onclick = close;
            actions.appendChild(closeBtn);

            this.itemDetailSelection = 0;
            this.updateItemDetailSelection(actions.querySelectorAll("button"));
        }

        toggleInventory() {
            if (this.isQuestLogOpen) this.toggleQuestLog();
            if (this.isItemDetailOpen) {
                this.isItemDetailOpen = false;
                if (this.ui.itemDetailModal) this.ui.itemDetailModal.classList.add("hidden");
            }
            this.isInventoryOpen = !this.isInventoryOpen;
            const invModal = this.ui.invModal;
            if (this.isInventoryOpen) {
                this.inventoryTab = 'bag'; // Default to bag
                this.inventorySelection = 0;
                if (invModal) invModal.classList.remove("hidden");
                this.renderInventoryModal();
            } else {
                if (invModal) invModal.classList.add("hidden");
            }
        }

        toggleDungeonList() {
            if (this.isInventoryOpen) this.toggleInventory();
            if (this.isQuestLogOpen) this.toggleQuestLog();

            // Prevent opening if inside a dungeon (savedMap exists)
            if (this.savedMap) {
                this.log("던전 내부에서는 이동할 수 없습니다.");
                return;
            }

            this.isDungeonListOpen = !this.isDungeonListOpen;
            const uiData = window.MugRPG.Data.UI.DungeonList;
            let modal = document.getElementById(uiData.modalId);

            if (!modal) {
                // Create Modal lazily
                modal = document.createElement("div");
                modal.id = uiData.modalId;
                modal.className = "modal hidden";
                modal.style.cssText = "position:fixed; top:10%; left:50%; transform:translateX(-50%); width:400px; height:600px; background:rgba(10,10,15,0.95); border:1px solid #777; z-index:100; padding:20px; color:#fff; display:flex; flex-direction:column;";
                modal.innerHTML = `
                    <h2 style="text-align:center; margin-bottom:10px;">${uiData.title}</h2>
                    <div id="${uiData.containerId}" style="flex:1; overflow-y:auto; border-top:1px solid #444; border-bottom:1px solid #444; padding:10px 0;"></div>
                    <div id="${uiData.paginationId}" style="display:flex; justify-content:center; gap:10px; margin-top:10px;"></div>
                    <div style="margin-top:10px; text-align:right;">
                        <button id="close-dungeon-btn">닫기 (H)</button>
                    </div>
                 `;
                document.body.appendChild(modal);
                document.getElementById("close-dungeon-btn").onclick = () => this.toggleDungeonList();
                this.dungeonListPage = 0;
                this.dungeonItemsPerPage = 5;
            }

            if (this.isDungeonListOpen) {
                modal.classList.remove("hidden");
                modal.style.display = "flex";
                this.dungeonListPage = 0; // Reset page on open
                this.dungeonSelectionIndex = 0; // Reset cursor
                this.renderDungeonList();
            } else {
                modal.classList.add("hidden");
                modal.style.display = "none";
            }
        }

        getDungeonList() {
            const list = [];
            // Add Towns
            if (this.map.towns) {
                Object.values(this.map.towns).forEach(t => {
                    list.push({
                        ...t,
                        level: t.requiredLevel || 1,
                        type: 'town'
                    });
                });
            }
            // Add Biomes/Dungeons
            if (this.map.generatedBiomes) {
                list.push(...this.map.generatedBiomes);
            }

            // Sort by Level
            list.sort((a, b) => (a.level || 1) - (b.level || 1));
            return list;
        }

        renderDungeonList() {
            const uiData = window.MugRPG.Data.UI.DungeonList;
            const content = document.getElementById(uiData.containerId);
            const pagination = document.getElementById(uiData.paginationId);
            if (!content || !pagination) return;

            content.innerHTML = "";
            pagination.innerHTML = "";

            const list = this.getDungeonList();

            if (list.length === 0) {
                content.innerHTML = `<div style='text-align:center; color:#888;'>${uiData.emptyMessage}</div>`;
                return;
            }
            const totalPages = Math.ceil(list.length / this.dungeonItemsPerPage);

            // Validate Page
            if (this.dungeonListPage < 0) this.dungeonListPage = 0;
            if (this.dungeonListPage >= totalPages) this.dungeonListPage = totalPages - 1;

            const start = this.dungeonListPage * this.dungeonItemsPerPage;
            const end = start + this.dungeonItemsPerPage;
            const pageItems = list.slice(start, end);

            pageItems.forEach((biome, index) => {
                const div = document.createElement("div");
                const isSelected = index === (this.dungeonSelectionIndex % this.dungeonItemsPerPage); // Local index on page

                // Adjust index logic carefully:
                // this.dungeonSelectionIndex ranges from 0 to list.length-1
                // We check if current item matches selection
                // The loop index is 0..4 for the page items.
                // The global index for this item is start + index.

                const globalIndex = start + index;
                const active = globalIndex === this.dungeonSelectionIndex;

                let bg = active ? 'rgba(238, 170, 68, 0.2)' : 'transparent';
                let border = active ? '1px solid #ea4' : '1px solid #333';

                div.style.cssText = `display:flex; justify-content:space-between; align-items:center; padding:10px; border-bottom:1px solid #333; background:${bg}; border:${border}; cursor:pointer;`;
                div.onclick = () => {
                    this.dungeonSelectionIndex = globalIndex;
                    this.renderDungeonList();
                };

                const levelColor = biome.level > this.player.level + 3 ? '#f44' : (biome.level < this.player.level - 2 ? '#888' : '#fff');
                const coords = biome.x && biome.y ? ` (${biome.x},${biome.y})` : '';

                div.innerHTML = `
                    <div>
                        <div style="font-size:1.1em; font-weight:bold; color:${active ? '#fff' : '#ddd'};">${active ? '▶ ' : ''}${biome.name}${coords}</div>
                        <div style="font-size:0.9em; color:${levelColor};">권장 레벨: ${biome.level}</div>
                    </div>
                `;

                const btn = document.createElement("button");
                const requiredLevel = biome.requiredLevel || (biome.level || 1); // Use requiredLevel for towns, or recommend level for dungeons?? 
                // Wait, Biomes usually have recommendedLevel. Towns have requiredLevel (hard cap?). 
                // Let's treat 'requiredLevel' as hard cap.

                let canEnter = true;
                if (biome.type === 'town' && biome.requiredLevel && this.player.level < biome.requiredLevel) {
                    canEnter = false;
                }

                if (canEnter) {
                    btn.innerText = "이동";
                    btn.className = "dialogue-btn";
                    btn.onclick = (e) => {
                        e.stopPropagation();
                        this.startAutoTravel(biome);
                        this.toggleDungeonList();
                    };
                } else {
                    btn.innerText = `Lv.${biome.requiredLevel} 필요`;
                    btn.className = "dialogue-btn disabled";
                    btn.style.background = "#555";
                    btn.style.color = "#999";
                    btn.style.cursor = "not-allowed";
                    btn.onclick = (e) => e.stopPropagation();
                }
                btn.style.padding = "5px 10px";

                div.appendChild(btn);
                content.appendChild(div);
            });

            // Pagination Controls
            if (totalPages > 1) {
                const prevBtn = document.createElement("button");
                prevBtn.innerText = "< 이전";
                prevBtn.disabled = this.dungeonListPage === 0;
                prevBtn.onclick = () => {
                    this.dungeonListPage--;
                    this.renderDungeonList();
                };

                const nextBtn = document.createElement("button");
                nextBtn.innerText = "다음 >";
                nextBtn.disabled = this.dungeonListPage === totalPages - 1;
                nextBtn.onclick = () => {
                    this.dungeonListPage++;
                    this.renderDungeonList();
                };

                const pageInfo = document.createElement("span");
                pageInfo.innerText = `${this.dungeonListPage + 1} / ${totalPages}`;
                pageInfo.style.alignSelf = "center";

                pagination.appendChild(prevBtn);
                pagination.appendChild(pageInfo);
                pagination.appendChild(nextBtn);
            }
        }



        onJobChangeAvailable() {
            this.toggleJobSelection();
        }

        toggleJobSelection() {
            const uiData = window.MugRPG.Data.UI.JobSelection;
            let modal = document.getElementById(uiData.modalId);
            if (!modal) {
                modal = document.createElement("div");
                modal.id = uiData.modalId;
                modal.className = "hidden"; // CSS handles position
                modal.innerHTML = `
                    <h2 style="color:#ee5; margin-bottom:20px; font-size:2rem; text-shadow:0 0 10px #ee5;">${uiData.title}</h2>
                    <p style="margin-bottom:40px; font-size:1.2rem; color:#ccc;">${uiData.subtitle}</p>
                    <div id="${uiData.containerId}" class="menu-options" style="flex-direction:row;"></div>
                    <div style="margin-top:30px; color:#888;">[Arrow Keys] Select | [Enter] Confirm</div>
                `;
                document.body.appendChild(modal);
            }

            if (modal.classList.contains("hidden") || modal.style.display === "none") {
                this.isJobMenuOpen = true;
                this.jobSelectionIndex = 0; // Reset Selection
                this.renderJobSelection();
                modal.classList.remove("hidden");
                modal.style.display = "flex";
            } else {
                modal.classList.add("hidden");
                modal.style.display = "none";
                this.isJobMenuOpen = false;
            }
        }

        renderJobSelection() {
            const uiData = window.MugRPG.Data.UI.JobSelection;
            const container = document.getElementById(uiData.containerId);
            if (!container) return;

            container.innerHTML = "";

            const baseClass = this.player.class;
            const subclasses = window.MugRPG.Data.Subclasses ? window.MugRPG.Data.Subclasses[baseClass] : [];

            if (!subclasses || subclasses.length === 0) {
                container.innerHTML = `<p>${uiData.emptyMessage}</p>`;
                const closeBtn = document.createElement("button");
                closeBtn.innerText = "닫기";
                closeBtn.className = "dialogue-btn";
                closeBtn.onclick = () => this.toggleJobSelection();
                container.appendChild(closeBtn);
                return;
            }

            this.currentJobOptions = subclasses; // Store for input handling

            subclasses.forEach((sub, index) => {
                const card = document.createElement("div");
                card.className = `job-card ${index === this.jobSelectionIndex ? 'selected' : ''}`;
                card.onclick = () => {
                    this.jobSelectionIndex = index;
                    this.selectJob(sub.id);
                };

                // Add stats info or visuals here if available
                card.innerHTML = `
                    <h3>${sub.name}</h3>
                    <div style="width:100%; height:1px; background:#444; margin:10px 0;"></div>
                    <p>${sub.desc}</p>
                 `;
                container.appendChild(card);
            });
        }

        handleDungeonListInput(event) {
            // Re-generate list to match render logic
            const list = this.getDungeonList();

            if (list.length === 0) {
                if (event.key === 'Escape' || event.key === 'Esc' || event.key === 'h' || event.key === 'H') {
                    this.toggleDungeonList();
                }
                return;
            }

            if (event.key === 'ArrowUp') {
                this.dungeonSelectionIndex--;
                if (this.dungeonSelectionIndex < 0) this.dungeonSelectionIndex = list.length - 1;
                // Auto page switch?
                this.dungeonListPage = Math.floor(this.dungeonSelectionIndex / this.dungeonItemsPerPage);
                this.renderDungeonList();
            } else if (event.key === 'ArrowDown') {
                this.dungeonSelectionIndex++;
                if (this.dungeonSelectionIndex >= list.length) this.dungeonSelectionIndex = 0;
                this.dungeonListPage = Math.floor(this.dungeonSelectionIndex / this.dungeonItemsPerPage);
                this.renderDungeonList();
            } else if (event.key === 'ArrowLeft') {
                const totalPages = Math.ceil(list.length / this.dungeonItemsPerPage);
                this.dungeonListPage--;
                if (this.dungeonListPage < 0) this.dungeonListPage = totalPages - 1;
                this.dungeonSelectionIndex = this.dungeonListPage * this.dungeonItemsPerPage;
                this.renderDungeonList();
            } else if (event.key === 'ArrowRight') {
                const totalPages = Math.ceil(list.length / this.dungeonItemsPerPage);
                this.dungeonListPage++;
                if (this.dungeonListPage >= totalPages) this.dungeonListPage = 0;
                this.dungeonSelectionIndex = this.dungeonListPage * this.dungeonItemsPerPage;
                this.renderDungeonList();
            } else if (event.key === 'Enter' || event.key === ' ') {
                const selected = list[this.dungeonSelectionIndex];
                if (selected) {
                    this.startAutoTravel(selected);
                    this.toggleDungeonList();
                }
            } else if (event.key === 'Escape' || event.key === 'Esc' || event.key === 'h' || event.key === 'H') {
                this.toggleDungeonList();
            }
        }

        handleJobSelectionInput(event) {
            if (!this.currentJobOptions) return;

            if (event.key === 'ArrowLeft') {
                this.jobSelectionIndex--;
                if (this.jobSelectionIndex < 0) this.jobSelectionIndex = this.currentJobOptions.length - 1;
                this.renderJobSelection();
            } else if (event.key === 'ArrowRight') {
                this.jobSelectionIndex++;
                if (this.jobSelectionIndex >= this.currentJobOptions.length) this.jobSelectionIndex = 0;
                this.renderJobSelection();
            } else if (event.key === 'Enter' || event.key === ' ') {
                const selected = this.currentJobOptions[this.jobSelectionIndex];
                if (selected) this.selectJob(selected.id);
            } else if (event.key === 'Escape') {
                this.toggleJobSelection();
            }
        }

        selectJob(subclassId) {
            this.player.setSubclass(subclassId);
            this.log(`<strong>${subclassId}</strong>(으)로 전직했습니다!`);
            this.toggleJobSelection();
            this.updateSidebarUI(); // Update skills display

            if (this.vfx) this.vfx.playEffect('levelup', this.player.x, this.player.y);
        }

        startAutoTravel(target) {
            // Disable Auto Hunt
            if (this.isAutoHunting) {
                this.isAutoHunting = false;
                this.autoHuntStartPos = null;
                this.log("이동을 시작하여 자동 사냥이 종료되었습니다.");
                this.updateSidebarUI();
            }

            this.log(`${target.name}으로 이동 경로를 탐색합니다...`);
            const path = window.MugRPG.PathfindingSystem.findPath(this.player.x, this.player.y, target.x, target.y, this.map);

            if (path && path.length > 0) {
                this.startAutoMove(path, true); // Enable Travel Mode
                this.log(`이동 시작! (${path.length} 걸음)`);
            } else {
                this.log("길을 찾을 수 없습니다. (섬이거나 막혀있음)");
            }
        }

        startAutoMove(path, isTravelMode = false) {
            this.currentPath = path;
            this.isTravelMode = isTravelMode; // Store mode
            this.processAutoMove = null; // Override any custom processor
            this.autoMoveTimer = 0;
        }

        toggleQuestLog() {
            if (this.isInventoryOpen) this.toggleInventory();
            if (this.isItemDetailOpen) {
                this.isItemDetailOpen = false;
                if (this.ui.itemDetailModal) this.ui.itemDetailModal.classList.add("hidden");
            }
            this.isQuestLogOpen = !this.isQuestLogOpen;
            const qModal = this.ui.questModal;
            if (this.isQuestLogOpen) {
                if (qModal) qModal.classList.remove("hidden");
                this.renderQuestLogModal();
            } else {
                if (qModal) qModal.classList.add("hidden");
            }
        }

        renderQuestLogModal() {
            const container = document.getElementById("quest-modal-content");
            if (!container || !this.player) return;

            container.innerHTML = `
                <h2>임무 목록</h2>
                <div id="quest-log-list" style="height:400px; overflow-y:auto; padding-right:10px;"></div>
                <div style="margin-top:20px; text-align:right;">
                    <button id="close-quest-btn">닫기 (J)</button>
                </div>
            `;

            document.getElementById("close-quest-btn").onclick = () => this.toggleQuestLog();
            const listContainer = document.getElementById("quest-log-list");

            // 1. Main Story
            const storyStepId = this.player.storyStep || 1;
            const storyStep = window.MugRPG.Data.Story && window.MugRPG.Data.Story.Steps ? window.MugRPG.Data.Story.Steps[storyStepId] : null;

            if (storyStep) {
                const storyDiv = document.createElement("div");
                storyDiv.className = "quest-item story-quest";
                storyDiv.style.cssText = "background:rgba(238, 170, 68, 0.1); border:1px solid #ea4; padding:10px; margin-bottom:15px; border-radius:4px;";

                let progressHtml = "";
                if (storyStep.count) {
                    progressHtml = `<div style="text-align:right; color:#ddd; margin-top:5px;">진행: <span style="color:#fff; font-weight:bold;">${this.player.storyProgress || 0}</span> / ${storyStep.count}</div>`;
                }

                storyDiv.innerHTML = `
                    <div style="font-size:1.2em; font-weight:bold; color:#ea4; margin-bottom:5px;">[메인] ${storyStep.title}</div>
                    <div style="color:#ccc; line-height:1.4;">${storyStep.description}</div>
                    ${progressHtml}
                `;
                listContainer.appendChild(storyDiv);
            } else {
                const completedDiv = document.createElement("div");
                completedDiv.style.cssText = "padding:15px; text-align:center; color:#888; border:1px solid #444; margin-bottom:15px;";
                completedDiv.innerText = "메인 스토리를 모두 완료했습니다!";
                listContainer.appendChild(completedDiv);
            }

            // 2. Side Quests
            if (this.player.quests && this.player.quests.length > 0) {
                this.player.quests.forEach(q => {
                    const div = document.createElement("div");
                    div.className = "quest-item side-quest";
                    div.style.cssText = "background:rgba(50,50,50,0.5); border:1px solid #444; padding:10px; margin-bottom:10px; border-radius:4px;";

                    const status = q.completed ? '<span style="color:#4f4; float:right;">[완료]</span>' : '<span style="color:#aaa; float:right;">[진행 중]</span>';

                    // Localize Target
                    let targetName = q.target;
                    if (q.type === 'collect' && window.MugRPG.ItemSystem) {
                        const item = window.MugRPG.ItemSystem.get(q.target);
                        if (item) targetName = item.name;
                    } else if (window.MugRPG.Data.Monsters && window.MugRPG.Data.Monsters[q.target]) {
                        targetName = window.MugRPG.Data.Monsters[q.target].name;
                    }

                    div.innerHTML = `
                        <div style="font-weight:bold; color:#4fa; margin-bottom:5px;">${q.name} ${status}</div>
                        <div style="color:#bbb; font-size:0.9em; margin-bottom:5px;">${q.desc}</div>
                        <div style="background:#222; padding:5px; border-radius:4px; font-size:0.9em; color:#ddd;">
                            목표: ${targetName} ${q.count}${q.type === 'collect' ? '개 수집' : '마리 처치'}
                            <span style="float:right; color:${q.completed ? '#4f4' : '#eb0'};">${q.progress || 0} / ${q.count}</span>
                        </div>
                    `;
                    listContainer.appendChild(div);
                });
            } else {
                const noSideDiv = document.createElement("div");
                noSideDiv.style.cssText = "padding:10px; text-align:center; color:#666;";
                noSideDiv.innerText = "진행 중인 서브 임무가 없습니다.";
                listContainer.appendChild(noSideDiv);
            }
        }

        renderInventoryModal() {
            const container = document.getElementById("inv-modal-content");
            if (!container || !this.player) return;

            // Styles for selection
            const activeHeaderStyle = "color:#fff; border-bottom:2px solid #ea4; padding-bottom:5px;";
            const inactiveHeaderStyle = "color:#666; border-bottom:2px solid transparent; padding-bottom:5px;";

            const getSlotStyle = (isActive, isSelected) => {
                if (isSelected && isActive) return "background:rgba(238,170,68,0.3); border:1px solid #ea4; color:#fff;";
                if (isSelected) return "background:rgba(255,255,255,0.1); border:1px solid #666;";
                return "background:#1a1a1a; border:1px solid #333; color:#aaa;";
            };

            container.innerHTML = `
                <div class="inv-split" style="display:flex; gap:20px; height:400px;">
                    <div class="inv-left" id="inv-equip-list" style="flex:1; border-right:1px solid #444; padding-right:10px; display:flex; flex-direction:column; gap:5px;">
                        <h2 style="${this.inventoryTab === 'equip' ? activeHeaderStyle : inactiveHeaderStyle}">장착 장비 (Left)</h2>
                         ${this.renderEquipSlot("weapon", "무기")}
                         ${this.renderEquipSlot("shield", "방패")}
                         ${this.renderEquipSlot("armor", "갑옷")}
                         ${this.renderEquipSlot("shoes", "신발")}
                         ${this.renderEquipSlot("gloves", "장갑")}
                         ${this.renderEquipSlot("ring", "반지")}
                    </div>
                    <div class="inv-right" style="flex:2; display:flex; flex-direction:column;">
                        <h2 style="${this.inventoryTab === 'bag' ? activeHeaderStyle : inactiveHeaderStyle}">가방 (Right)</h2>
                        <ul class="inv-bag-list" style="flex:1; overflow-y:auto; list-style:none; padding:0; margin-top:10px;"></ul>
                    </div>
                </div>
                <div style="margin-top:20px; text-align:right;">
                     [Arrow Keys] 이동 | [Space] 상세 정보 | [ESC/I] 닫기
                </div>
             `;

            // Render Bag Items
            const list = container.querySelector(".inv-bag-list");
            if (this.player.inventory) {
                if (this.player.inventory.length === 0) {
                    list.innerHTML = "<li style='padding:10px; color:#666; text-align:center;'>가방이 비었습니다.</li>";
                } else {
                    this.player.inventory.forEach((invOne, index) => {
                        let item = invOne;
                        let displayItem = item;

                        if (!item.uid) { // Stack or base item
                            const base = window.MugRPG.ItemSystem.get(item.id);
                            if (base) {
                                displayItem = { ...base, count: item.count, id: item.id };
                            } else {
                                displayItem = { name: `Unknown Item (${item.id})`, desc: "System Error: Item not found", count: item.count, id: item.id };
                            }
                        }

                        if (displayItem) {
                            const li = document.createElement("li");
                            const countStr = displayItem.count ? ` x${displayItem.count}` : ``;

                            const isSelected = this.inventoryTab === 'bag' && this.inventorySelection === index;
                            li.style.cssText = `padding:8px; margin-bottom:5px; cursor:pointer; display:flex; justify-content:space-between; align-items:center; ${getSlotStyle(this.inventoryTab === 'bag', isSelected)}`;
                            li.setAttribute('data-index', index); // Add index for scroll targeting

                            li.innerHTML = `
                                <div>
                                    <span style="font-weight:bold;">${isSelected ? '▶ ' : ''}${displayItem.name}</span>${countStr}
                                </div>
                             `;

                            li.onclick = () => {
                                this.inventoryTab = 'bag';
                                this.inventorySelection = index;
                                this.showItemDetail(displayItem);
                                this.renderInventoryModal();
                            };
                            list.appendChild(li);
                        }
                    });
                }
            }

            // No need to update detail panel anymore - using modal instead
        }

        showItemDetailModal(item) {
            if (!item) return;

            // State for modal selection: 0 = Action (Use/Equip/Unequip), 1 = Close
            let modalSelection = 0;
            const isEquipped = this.inventoryTab === 'equip';

            // Determine action label
            let actionLabel = "";
            if (isEquipped) {
                actionLabel = "장착 해제";
            } else {
                if (item.type === 'consumable') actionLabel = "사용";
                else if (item.type === 'weapon' || item.type === 'equipment') actionLabel = "장착";
                else actionLabel = "확인";
            }

            // Create modal overlay
            const modal = document.createElement('div');
            modal.id = 'item-detail-modal';
            modal.style.cssText = `
                position: fixed;
                top: 0;
                left: 0;
                width: 100%;
                height: 100%;
                background: rgba(0, 0, 0, 0.9);
                display: flex;
                justify-content: center;
                align-items: center;
                z-index: 10000;
            `;

            const updateModalContent = () => {
                const content = `
                    <div style="background: #1a1a1a; border: 2px solid #ea4; border-radius: 8px; padding: 30px; max-width: 600px; width: 90%; max-height: 85%; overflow-y: auto; color: #fff; box-shadow: 0 0 20px rgba(234, 170, 68, 0.3);">
                        <div style="line-height:1.8;">
                            <!-- Header -->
                            <div style="font-size:24px; font-weight:bold; color:${item.rarityColor || '#fff'}; margin-bottom:15px; text-align:center;">${item.name}</div>
                            
                            <!-- Description -->
                            ${item.desc ? `<div style="color:#aaa; margin-bottom:15px; font-style:italic; text-align:center; border-bottom:1px solid #444; padding-bottom:15px;">${item.desc}</div>` : ''}
                            
                            <!-- Stats -->
                            ${this.getItemStatsHtml(item)}
                            
                            <!-- Equipment Skills -->
                            ${this.getItemSkillsHtml(item)}
                            
                            <!-- On-Hit Effects -->
                            ${item.onHitEffect ? this.getOnHitEffectsHtml(item.onHitEffect) : ''}
                            
                            <!-- Value -->
                            ${item.value ? `<div style="margin-top:15px; padding-top:15px; border-top:1px solid #444; color:#888; font-size:14px; text-align:center;">가치: ${item.value} 골드</div>` : ''}
                            
                            <!-- Buttons -->
                            <div style="display:flex; justify-content:center; gap:20px; margin-top:30px;">
                                <div id="modal-btn-0" style="padding:12px 30px; border-radius:4px; font-weight:bold; cursor:pointer; min-width:100px; text-align:center; transition: all 0.2s;
                                    ${modalSelection === 0 ? 'background:#ea4; color:#000; box-shadow:0 0 10px #ea4;' : 'background:#333; color:#aaa; border:1px solid #444;'}">
                                    ${actionLabel}
                                </div>
                                <div id="modal-btn-1" style="padding:12px 30px; border-radius:4px; font-weight:bold; cursor:pointer; min-width:100px; text-align:center; transition: all 0.2s;
                                    ${modalSelection === 1 ? 'background:#ea4; color:#000; box-shadow:0 0 10px #ea4;' : 'background:#333; color:#aaa; border:1px solid #444;'}">
                                    닫기
                                </div>
                            </div>
                            
                            <div style="margin-top:20px; text-align:center; color:#666; font-size:12px;">
                                [Arrow Keys] 이동 | [Space/Enter] 선택 | [ESC] 닫기
                            </div>
                        </div>
                    </div>
                `;
                modal.innerHTML = content;
            };

            updateModalContent();
            document.body.appendChild(modal);

            // Modal Input Handler
            const handleModalKey = (e) => {
                e.stopPropagation();
                e.preventDefault(); // Block main game input and other defaults

                if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
                    modalSelection = modalSelection === 0 ? 1 : 0;
                    updateModalContent();
                } else if (e.key === ' ' || e.key === 'Enter') {
                    if (modalSelection === 0) {
                        // Action
                        this.handleItemModalAction(item, actionLabel);
                    }
                    closeModal();
                } else if (e.key === 'Escape') {
                    closeModal();
                }
            };

            const closeModal = () => {
                modal.remove();
                document.removeEventListener('keydown', handleModalKey, true);
                this.renderInventoryModal(); // Re-render to reflect changes (e.g., count decreased)
            };

            // Use capture phase to intercept input from main game logic
            document.addEventListener('keydown', handleModalKey, true);
        }

        getItemStatsHtml(item) {
            let html = "";
            const stats = [];

            // Consumable Effects
            if (item.type === 'consumable' && item.effect) {
                let effectDesc = "";
                if (item.effect === 'heal') effectDesc = `HP 회복: +${item.power}`;
                else if (item.effect === 'restore_mp') effectDesc = `마나 회복: +${item.power}`;
                else if (item.effect === 'gold') effectDesc = `골드 획득: +${item.power}`;
                else if (item.effect === 'teleport_town') effectDesc = "마을로 귀환";

                if (effectDesc) {
                    html += `<div style="margin-bottom:15px; background:rgba(136,255,136,0.1); padding:15px; border-radius:4px; border:1px solid #4f4;">`;
                    html += `<div style="font-weight:bold; margin-bottom:8px; color:#fff;">✨ 사용 효과</div>`;
                    html += `<div style="font-size:16px; color:#8f8;">• ${effectDesc}</div>`;
                    html += `</div>`;
                }
            }

            // Comparison Logic for Equipment
            let equipped = null;
            const isEquippedView = this.inventoryTab === 'equip';

            if (!isEquippedView && (item.type === 'weapon' || item.type === 'equipment') && item.slot) {
                equipped = this.player.equipment[item.slot];
            }

            const getStatValue = (obj, key) => {
                if (!obj) return 0;
                let val = obj[key] || 0;
                if (obj.stats && obj.stats[key]) val += obj.stats[key];
                return val;
            };

            const formatComparison = (key, currentVal) => {
                if (!equipped) return "";
                const equippedVal = getStatValue(equipped, key);
                const diff = currentVal - equippedVal;
                if (diff === 0) return "";

                const color = diff > 0 ? "#4f4" : "#f44";
                const sign = diff > 0 ? "+" : "";
                return ` <span style="color:${color}; font-size:14px;">(${sign}${diff})</span>`;
            };

            const statFields = [
                { key: 'atk', label: '공격력' },
                { key: 'def', label: '방어력' },
                { key: 'str', label: window.MugRPG.Data.Stats?.str?.name || '힘' },
                { key: 'dex', label: window.MugRPG.Data.Stats?.dex?.name || '민첩' },
                { key: 'wis', label: window.MugRPG.Data.Stats?.wis?.name || '지혜' },
                { key: 'mpBonus', label: '마나' }
            ];

            statFields.forEach(field => {
                const val = getStatValue(item, field.key);
                const equippedVal = getStatValue(equipped, field.key);

                // If the item has the stat OR we are comparing against an item that has it
                if (val > 0 || (equipped && equippedVal > 0)) {
                    const compStr = formatComparison(field.key, val);
                    stats.push(`${field.label}: +${val}${compStr}`);
                }
            });

            if (stats.length > 0) {
                html += `<div style="margin-bottom:15px; color:#8ef; background:rgba(136,238,255,0.1); padding:15px; border-radius:4px;">`;
                html += `<div style="font-weight:bold; margin-bottom:8px; color:#fff;">📊 능력치</div>`;
                stats.forEach(stat => {
                    html += `<div style="font-size:16px;">• ${stat}</div>`;
                });
                html += `</div>`;
            }
            return html;
        }

        getItemSkillsHtml(item) {
            const skillTriggers = ['onAttackSkill', 'onHitSkill', 'onDodgeSkill', 'onKillSkill'];
            let hasSkills = false;
            let html = "";

            skillTriggers.forEach(triggerKey => {
                if (item[triggerKey]) {
                    if (!hasSkills) {
                        html += `<div style="margin-bottom:15px; background:rgba(238,170,68,0.15); padding:15px; border-radius:4px; border:1px solid #ea4;">`;
                        html += `<div style="color:#ea4; font-weight:bold; font-size:18px; margin-bottom:12px;">⚡ 장비 스킬</div>`;
                        hasSkills = true;
                    }

                    const trigger = item[triggerKey];
                    const skill = window.MugRPG.Data.Skills[trigger.skillId];
                    if (skill) {
                        const triggerNames = {
                            'onAttackSkill': '공격 시',
                            'onHitSkill': '피격 시',
                            'onDodgeSkill': '회피 시',
                            'onKillSkill': '처치 시'
                        };

                        html += `<div style="background:rgba(0,0,0,0.3); padding:12px; border-radius:4px; margin-bottom:10px;">`;
                        html += `<div style="color:#fff; font-weight:bold; font-size:17px; margin-bottom:8px;">${skill.nameKo || skill.name}</div>`;
                        html += `<div style="color:#ddd; font-size:14px; line-height:1.6;">`;
                        html += `<div style="margin-bottom:4px;">🎯 발동: <span style="color:#ea4;">${triggerNames[triggerKey]} ${(trigger.chance * 100).toFixed(0)}% 확률</span></div>`;
                        html += `<div style="margin-bottom:4px;">⏱️ 쿨다운: <span style="color:#8ef;">${(trigger.cooldown / 1000).toFixed(1)}초</span></div>`;
                        if (skill.desc) html += `<div style="margin-top:8px; color:#aaa;">💬 ${skill.desc}</div>`;
                        html += `</div>`;
                        html += `</div>`;
                    }
                }
            });

            if (hasSkills) html += `</div>`;
            return html;
        }

        getOnHitEffectsHtml(onHitEffect) {
            let html = `<div style="margin-bottom:15px; background:rgba(136,255,136,0.15); padding:15px; border-radius:4px; border:1px solid #8f8;">`;
            html += `<div style="color:#8f8; font-weight:bold; font-size:18px; margin-bottom:12px;">💀 추가 효과</div>`;
            html += `<div style="background:rgba(0,0,0,0.3); padding:12px; border-radius:4px;">`;
            html += `<div style="color:#ddd; font-size:14px;">`;
            const effectNames = {
                'poison': '중독',
                'burn': '화상',
                'freeze': '동결',
                'stun': '기절'
            };
            html += `${effectNames[onHitEffect.type] || onHitEffect.type} (<span style="color:#8f8;">${(onHitEffect.chance * 100).toFixed(0)}% 확률</span>)`;
            html += `</div>`;
            html += `</div>`;
            html += `</div>`;
            return html;
        }

        handleItemModalAction(item, action) {
            if (action === "사용") {
                if (window.MugRPG.ItemSystem.use(item, this.player, { scene: this, map: this.map })) {
                    this.log(`${item.name}을(를) 사용했습니다.`);
                    this.updateSidebarUI();
                    this.renderInventoryModal();
                }
            } else if (action === "장착") {
                if (window.MugRPG.ItemSystem.equip(item, this.player)) {
                    this.log(`${item.name}을(를) 장착했습니다.`);
                    this.updateSidebarUI();
                    this.renderInventoryModal();
                }
            } else if (action === "장착 해제") {
                // Find slot
                let slot = item.slot;
                if (slot) {
                    window.MugRPG.ItemSystem.unequip(slot, this.player);
                    this.log(`${item.name}의 장착을 해제했습니다.`);
                    this.updateSidebarUI();
                    this.renderInventoryModal();
                }
            }
        }

        renderEquipSlot(slotName, label) {
            const item = this.player.equipment[slotName];
            const slotsMap = ['weapon', 'shield', 'armor', 'shoes', 'gloves', 'ring'];
            const index = slotsMap.indexOf(slotName);
            const isSelected = this.inventoryTab === 'equip' && this.inventorySelection === index;

            const style = `padding:10px; cursor:pointer; border-radius:4px; ${isSelected ? (this.inventoryTab === 'equip' ? 'background:rgba(238,170,68,0.3); border:1px solid #ea4; color:#fff;' : 'background:rgba(255,255,255,0.1); border:1px solid #666;') : 'background:#1a1a1a; border:1px solid #333; color:#aaa;'}`;

            // Onclick wrapper
            // Note: onclick string interpolation is tricky with 'this'. Using ID logic or just global event handle via handleInput is better.
            // But for mouse support, we can fake it or rely on handleInventoryInput.
            // Let's rely on handleInventoryInput mainly, but add simple mouse CLICK to select.
            // We can't easily bind 'this' here. Let's skip inline onclick for slots and handle via listeners if needed, 
            // OR just stick to the requested Keyboard navigation primarily. 
            // Existing code had onclick logic. I'll replace it with a data-attribute based approach if I could, but simple string HTML is limiting.
            // Actually, I can leave the onclick empty here and attach listeners after innerHTML, similar to Shop.

            return `<div id="inv-slot-${index}" class="equip-slot" style="${style}" data-slot="${slotName}" data-index="${index}">
                        ${label}: ${item ? item.name : '없음'}
                    </div>`;
        }

        attachInventoryEventListeners() {
            // Attach click listeners to equipment slots
            const equipSlots = document.querySelectorAll('.equip-slot');
            equipSlots.forEach((slot, index) => {
                slot.onclick = () => {
                    this.inventoryTab = 'equip';
                    this.inventorySelection = index;
                    this.renderInventoryModal();
                };
            });
        }

        handleInventoryInput(event) {
            if (event.key === "Escape" || event.key.toLowerCase() === 'i') {
                this.toggleInventory();
                return;
            }

            const equipSlots = ['weapon', 'shield', 'armor', 'shoes', 'gloves', 'ring'];

            if (event.key === 'ArrowLeft') {
                if (this.inventoryTab === 'bag') {
                    this.inventoryTab = 'equip';
                    this.inventorySelection = 0; // Reset or keep memory? Reset is safer.
                    this.renderInventoryModal();
                }
            } else if (event.key === 'ArrowRight') {
                if (this.inventoryTab === 'equip') {
                    this.inventoryTab = 'bag';
                    this.inventorySelection = 0;
                    this.renderInventoryModal();
                }
            } else if (event.key === 'ArrowUp') {
                this.inventorySelection--;
                if (this.inventoryTab === 'equip') {
                    if (this.inventorySelection < 0) this.inventorySelection = equipSlots.length - 1;
                } else {
                    const max = Math.max(0, this.player.inventory.length - 1);
                    if (this.inventorySelection < 0) this.inventorySelection = max;
                }
                this.renderInventoryModal();
                this.scrollToSelectedInventoryItem();
            } else if (event.key === 'ArrowDown') {
                this.selectedItemForDetail = false; // Reset detail view
                this.inventorySelection++;
                if (this.inventoryTab === 'equip') {
                    if (this.inventorySelection >= equipSlots.length) this.inventorySelection = 0;
                } else {
                    const max = Math.max(0, this.player.inventory.length - 1);
                    if (this.inventorySelection > max) this.inventorySelection = 0;
                }
                this.renderInventoryModal();
                this.scrollToSelectedInventoryItem();
            } else if (event.key === ' ' || event.key === 'Enter') {
                if (this.inventoryTab === 'equip') {
                    // Equipment slot - Show detail
                    const slotName = equipSlots[this.inventorySelection];
                    const item = this.player.equipment[slotName];
                    if (item) {
                        this.showItemDetailModal(item);
                    } else {
                        this.log("장착된 장비가 없습니다.");
                    }
                } else {
                    // Bag Item - Show Detail
                    const invItem = this.player.inventory[this.inventorySelection];
                    if (invItem) {
                        let displayItem = invItem;
                        if (!invItem.uid) {
                            const base = window.MugRPG.ItemSystem.get(invItem.id);
                            if (base) displayItem = { ...base, count: invItem.count };
                        }
                        this.showItemDetailModal(displayItem);
                    }
                }
            }
        }

        scrollToSelectedInventoryItem() {
            // Only scroll for bag items, not equipment slots
            if (this.inventoryTab !== 'bag') return;

            // Find the selected item element
            const bagList = document.querySelector('.inv-bag-list');
            if (!bagList) return;

            const selectedItem = bagList.querySelector(`li[data-index="${this.inventorySelection}"]`);
            if (selectedItem) {
                // Scroll the selected item into view smoothly
                selectedItem.scrollIntoView({
                    behavior: 'smooth',
                    block: 'nearest',
                    inline: 'nearest'
                });
            }
        }

        tryInteract() {
            // Priority 1: Check neighbors for NPCs
            const neighbors = [
                { x: 0, y: -1 }, { x: 0, y: 1 }, { x: -1, y: 0 }, { x: 1, y: 0 }
            ];

            for (let offset of neighbors) {
                const nx = this.player.x + offset.x;
                const ny = this.player.y + offset.y;
                const npc = this.map.npcs.find(n => n.x === nx && n.y === ny);

                if (npc) {
                    // Story Dialogue Check
                    let storyHandled = false;
                    if (window.MugRPG.StorySystem) {
                        const step = window.MugRPG.StorySystem.getCurrentStep(this.player);
                        console.log(`[Interaction] NPC: ${npc.id} (${npc.type}), Step: ${step ? step.id : 'None'}, Trigger: ${step ? step.trigger : '-'}, Target: ${step ? step.target : '-'}`);

                        if (step && step.trigger === 'talk_npc' && step.target === (npc.id || npc.type)) {
                            console.log("Triggering Story Dialogue");
                            if (step.startDialogue && step.startDialogue.length > 0) {
                                storyHandled = true;
                                this.showDialogueSequence(step.startDialogue, () => {
                                    window.MugRPG.StorySystem.checkProgress(this.player, { type: 'talk_npc', target: npc.id || npc.type });
                                });
                            }
                        }
                    }

                    if (!storyHandled) {
                        npc.interact(this.player, this);
                    }
                    return true; // Stop after interacting
                }
            }

            // Priority 2: Check Tile in front (Facing)
            // Use current facing direction if available, otherwise just check under? 
            // Usually chest is 'bump' or 'interact'. Walls/Chests block movement.
            // Let's check the tile the player is FACING.
            const fx = this.player.x + this.player.facing.x;
            const fy = this.player.y + this.player.facing.y;
            const tile = this.map.getTile(fx, fy);

            if (tile) {
                if (tile.isEntrance) {
                    this.enterDungeon(tile.biomeId);
                    return true;
                } else if (tile.isExit) {
                    this.exitDungeon();
                    return true;
                } else if (tile.isChest) {
                    this.openChest(tile, fx, fy);
                    return true;
                }
            }

            // Priority 3: Check Tile UNDER player (for Exits/Entrances you stand on)
            const tileUnder = this.map.getTile(this.player.x, this.player.y);
            if (tileUnder) {
                if (tileUnder.isEntrance) {
                    this.enterDungeon(tileUnder.biomeId);
                    return true;
                } else if (tileUnder.isExit) {
                    this.exitDungeon();
                    return true;
                }
            }

            return false;
        }

        openChest(tile, x, y) {
            this.log("상자를 엽니다...");
            const lootTable = tile.loot || ['potion', 'gold'];

            // Simple Loot Logic: Pick 1-2 items
            const count = Math.floor(Math.random() * 2) + 1;
            for (let i = 0; i < count; i++) {
                const itemId = lootTable[Math.floor(Math.random() * lootTable.length)];

                if (itemId === 'gold') {
                    const amount = Math.floor(Math.random() * 50) + 10;
                    this.player.gold += amount;
                    this.log(`${amount} 골드를 획득했습니다!`);
                } else {
                    const item = window.MugRPG.ItemSystem.createItem(itemId);
                    if (item) {
                        this.player.addItem(item);
                        this.log(`${item.name}을(를) 획득했습니다!`);
                    }
                }
            }

            // Remove Chest
            // Revert tile to floor based on biome
            // We need to know what floor looks like. 
            // Simple fix: Change to generic floor or keep biome floor if we tracked it
            // BiomeData usually has floor. 
            // We can just set it to 'floor' type of current map's default or just "opened chest"
            // Let's just remove the 'chest' props and char

            // Better: Replace with biome floor.
            // Retrieve biome data if possible
            let floorTile = { type: 'floor', char: '.', color: '#555', blocked: false, biome: tile.biome };
            if (tile.biome && window.MugRPG.Data.Biomes[tile.biome]) {
                floorTile = { ...window.MugRPG.Data.Biomes[tile.biome].tiles.floor };
            } else if (tile.biome === 'dungeon') {
                floorTile = { type: 'floor', char: '.', color: '#222', blocked: false, biome: 'dungeon' };
            }

            this.map.setTile(x, y, floorTile);
            this.updateDisplay();
        }

        showDialogue(text, options = []) {
            this.isDialogueOpen = true;
            const modal = document.getElementById("dialogue-modal");
            const txt = document.getElementById("dialogue-text");
            const optDiv = document.getElementById("dialogue-options");

            if (modal && txt && optDiv) {
                modal.classList.remove("hidden");
                modal.style.display = "flex";
                txt.innerText = text;

                optDiv.innerHTML = "";
                options.forEach((opt) => {
                    const btn = document.createElement("button");
                    btn.className = "dialogue-btn";
                    btn.innerText = opt.label;
                    btn.onclick = () => {
                        this.closeDialogue();
                        opt.action();
                    };
                    optDiv.appendChild(btn);
                });

                this.dialogueSelection = 0;
                this.updateDialogueSelection(optDiv.querySelectorAll("button"));
            }
        }

        showDialogueSequence(lines, onComplete) {
            let index = 0;
            const next = () => {
                if (index >= lines.length) {
                    this.closeDialogue();
                    if (onComplete) onComplete();
                    return;
                }
                const line = lines[index];
                index++;
                this.showDialogue(line, [{ label: "다음", action: next }]);
            };
            next();
        }

        closeDialogue() {
            this.isDialogueOpen = false;
            const modal = document.getElementById("dialogue-modal");
            if (modal) {
                modal.classList.add("hidden");
                modal.style.display = "none";
            }
        }

        enterDungeon(biomeId) {
            let dungeonName = "Unknown Dungeon";
            if (biomeId && window.MugRPG.Data.Biomes[biomeId]) {
                dungeonName = window.MugRPG.Data.Biomes[biomeId].name;
            } else {
                // Try finding by ID if key lookup failed (though generateDungeon handles this too, we want name for log)
                const keys = Object.keys(window.MugRPG.Data.Biomes);
                const match = keys.find(k => window.MugRPG.Data.Biomes[k].id === biomeId);
                if (match) dungeonName = window.MugRPG.Data.Biomes[match].name;
            }

            this.log(`${dungeonName}에 진입합니다... (ID: ${biomeId})`);
            console.log(`[GameScene] Entering Dungeon. BiomeID: ${biomeId}, Name: ${dungeonName}`);

            this.savedMap = this.map;
            this.savedPlayerPos = { x: this.player.x, y: this.player.y };

            this.map = new window.MugRPG.GameMap(this.viewportWidth * 2, this.viewportHeight * 2);
            const startPos = this.map.generateDungeon(biomeId);

            this.player.x = startPos.x;
            this.player.y = startPos.y;

            this.projectiles = [];
            this.floatingTexts = [];

            this.updateDisplay();
        }

        exitDungeon() {
            if (this.savedMap) {
                this.log("던전을 빠져나왔습니다.");
                this.map = this.savedMap;
                this.player.x = this.savedPlayerPos.x;
                this.player.y = this.savedPlayerPos.y;

                this.savedMap = null;
                this.savedPlayerPos = null;

                this.projectiles = [];
                this.floatingTexts = [];

                this.updateDisplay();
            } else {
                this.log("돌아갈 곳이 없습니다!");
            }
        }

        loadNextLevel() {
            this.mapLevel = (this.mapLevel || 1) + 1;
            this.map = new window.MugRPG.GameMap(this.viewportWidth * 2, this.viewportHeight * 2);
            this.map.generate();

            const startPos = this.map.townCenter;
            this.player.x = startPos.x;
            this.player.y = startPos.y;

            this.projectiles = [];
            this.floatingTexts = [];

            this.log(`지도 ${this.mapLevel} - 새로운 모험이 시작됩니다!`);
            this.updateDisplay();
        }

        update(dt) {
            // Tick System
            this.tickTimer += dt;
            const settings = window.MugRPG.Settings;
            if (settings && this.tickTimer >= settings.TickDuration) {
                this.tickTimer -= settings.TickDuration;
                if (this.player) {
                    const oldHp = this.player.stats.hp;
                    const oldMp = this.player.stats.mp;
                    this.player.regenerate();

                    if (this.player.stats.hp !== oldHp || this.player.stats.mp !== oldMp) {
                        this.updateSidebarUI();
                    }
                }
            }
            if (!this.player || this.isDialogueOpen || this.isInventoryOpen || this.isQuestLogOpen || this.isDungeonListOpen || this.isMerchantOpen) return;

            // Update Buffs
            if (this.player.updateBuffs) this.player.updateBuffs(dt, this.map, this);
            this.map.monsters.forEach(m => {
                if (m.updateBuffs) m.updateBuffs(dt, this.map, this);
            });

            // Auto Path Movement
            if (this.currentPath && this.currentPath.length > 0) {
                this.autoMoveTimer = (this.autoMoveTimer || 0) + dt;
                if (this.autoMoveTimer >= 100) { // Move every 100ms
                    this.autoMoveTimer = 0;
                    const nextParam = this.currentPath[0];

                    // Check if path is blocked now?
                    // Simple move check
                    const dx = nextParam.x - this.player.x;
                    const dy = nextParam.y - this.player.y;

                    // Try move
                    // Ensure 1 tile dist
                    if (Math.abs(dx) + Math.abs(dy) === 1) {
                        const moved = this.player.move(dx, dy, this.map);
                        if (moved) {
                            this.currentPath.shift();
                            this.updateDisplay();
                        } else {
                            // Blocked by something? Cancel path
                            this.log("이동이 막혀 자동 이동이 중단되었습니다.");
                            this.currentPath = null;
                        }
                    } else {
                        // Player moved manually off path? Recalc or cancel?
                        // Cancel for safety
                        this.currentPath = null;
                    }
                }
            }

            if (this.processAutoMove) this.processAutoMove(dt);
            if (this.isAutoHunting) this.processAutoHunt(dt);

            // Update Monsters
            this.map.monsters.forEach(monster => {
                const action = monster.act(this.map, this.player, this);
                if (action) {
                    if (action.type === 'skill') {
                        window.MugRPG.SkillSystem.execute(action.id, monster, this.map, this);
                    } else if (action.type === 'attack') {
                        this.player.stats.hp -= action.damage;
                        this.log(`${monster.name}에게 ${action.damage}의 피해를 입었습니다!`);

                        this.addFloatingText(this.player.x, this.player.y, `-${action.damage}`, '#f00');
                        if (this.vfx) this.vfx.playEffect('hit', this.player.x, this.player.y);

                        if (this.player.stats.hp <= 0) {
                            this.log("당신은 죽었습니다...");
                            this.player.char = '%';
                            this.player.color = '#f00';
                        }
                    }
                }
            });

            // Update Projectiles
            this.projectiles.forEach(p => {
                p.update(dt, this.map, this);

                // Optimization: Use separate lists or explicit check relative to position?
                // For projectiles, just simple distance or cell check is fine. N is small.
                // But we can improve.

                // Check Monster Collision
                // Optimization: Use getMonsterAt(p.x, p.y)
                const hitMonster = this.map.getMonsterAt(p.x, p.y);

                if (hitMonster && !hitMonster.isDead && !p.isEnemy) {
                    p.isDead = true;

                    if (p.type === 'projectile-explode') {
                        p.explode(this.map, this);
                    } else if (p.onHit) {
                        // Custom OnHit Logic (e.g., Headshot with crit)
                        p.onHit(this, hitMonster, p);
                    } else {
                        const isDead = hitMonster.takeDamage(p.damage);
                        this.addFloatingText(hitMonster.x, hitMonster.y, `${p.damage}`, '#fff');

                        // Apply Status (Projectiles)
                        if (p.onHitEffect && hitMonster.applyStatus) {
                            if (Math.random() < p.onHitEffect.chance) {
                                hitMonster.applyStatus(p.onHitEffect.type, p.onHitEffect.duration, p.onHitEffect.power);
                            }
                        }

                        if (this.vfx) this.vfx.playEffect('hit', hitMonster.x, hitMonster.y);
                        this.log(`${hitMonster.name}에게 ${p.damage}의 피해!`);

                        if (isDead) {
                            this.onMonsterDeath(hitMonster);
                            if (!hitMonster.respawnTime) this.map.removeMonster(hitMonster);
                        }
                    }
                } else if (p.isEnemy) {
                    if (p.x === this.player.x && p.y === this.player.y) {
                        p.isDead = true;
                        this.player.stats.hp -= p.damage;
                        this.addFloatingText(this.player.x, this.player.y, `-${p.damage}`, '#f00');
                        this.log(`날아온 공격에 ${p.damage} 피해!`);
                        if (this.vfx) this.vfx.playEffect('hit', this.player.x, this.player.y);
                    }
                }
            });

            this.projectiles = this.projectiles.filter(p => !p.isDead);

            this.floatingTexts.forEach(ft => ft.update(dt));
            this.floatingTexts = this.floatingTexts.filter(ft => !ft.isFinished());

            // Handle Dead Monsters & Respawn
            // Optimized: We used removeMonster above. Need to handle respawn queue logic.
            // Problem: If I remove monster from map.monsters immediately, how do I track respawn?
            // Solution: onMonsterDeath adds to deadMonsters queue.
            // But wait, iterate logic (lines 750) was handling the "Dead Check".

            // Handle Dead Monsters & Respawn
            // Keep monsters that are alive OR have a respawn timer (even if dead)
            this.map.monsters = this.map.monsters.filter(m => !m.isDead || m.respawnTime > 0);

            if (this.map.npcs) {
                this.map.npcs.forEach(npc => npc.update(dt, this.map));
            }

            this.activeSkills.forEach(skill => {
                skill.elapsed += dt;
                if (skill.tickInterval) {
                    skill.tickTimer += dt;
                    while (skill.tickTimer >= skill.tickInterval) {
                        skill.tickTimer -= skill.tickInterval;
                        window.MugRPG.SkillSystem.onTick(skill, this.map, this);
                    }
                }
                if (skill.duration && skill.elapsed >= skill.duration) {
                    skill.isFinished = true;
                    if (skill.onEnd) window.MugRPG.SkillSystem.onEnd(skill, this.map, this);
                }
            });
            this.activeSkills = this.activeSkills.filter(s => !s.isFinished);
            this.vfx.update(dt);
        }

        saveGame() {
            if (!this.player) return;

            let saveX = this.player.x;
            let saveY = this.player.y;
            let saveSeed = this.map.seed;

            // If inside a dungeon, save the World Map state instead
            if (this.savedMap && this.savedPlayerPos) {
                saveX = this.savedPlayerPos.x;
                saveY = this.savedPlayerPos.y;
                saveSeed = this.savedMap.seed;
                // Optional: Log that we saved at entrance
                console.log("Saving at Dungeon Entrance (World Map coordinates)");
            }

            const saveData = {
                player: {
                    name: this.player.name,
                    class: this.player.class,
                    level: this.player.level,
                    currentExp: this.player.currentExp,
                    maxExp: this.player.maxExp,
                    hp: this.player.stats.hp,
                    maxHp: this.player.stats.maxHp,
                    mp: this.player.stats.mp,
                    maxMp: this.player.stats.maxMp,
                    x: saveX,
                    y: saveY,
                    skillIndex: this.player.skillIndex,
                    gold: this.player.gold,
                    inventory: this.player.inventory,
                    quests: this.player.quests,
                    equipment: this.player.equipment,
                    skills: this.player.skills,
                    learnedSkills: Array.from(this.player.learnedSkills || []), // Save Learned Skills
                    subclass: this.player.subclass || null,
                    cooldowns: this.player.cooldowns,
                    // Story Progress
                    storyStep: this.player.storyStep,
                    storyProgress: this.player.storyProgress
                },
                seed: saveSeed, // Save Map Seed
                timestamp: new Date().toISOString()
            };

            localStorage.setItem('mugRPG_saveData', JSON.stringify(saveData));
            console.log("Game Saved", saveData);
            this.log("게임 저장됨.");
        }

        addFloatingText(x, y, text, color) {
            this.floatingTexts.push(new window.MugRPG.FloatingText(x, y, text, color));
        }

        render() {
            this.updateDisplay();
            this.updateSidebarUI();
            this.renderFloatingTexts();
        }

        renderFloatingTexts() {
            const textCanvas = document.getElementById("text-layer-canvas");
            if (!textCanvas || !this.display) return;

            // Sync Canvas Size to Display Canvas (Scaled x2 for sharpness)
            const mainCanvas = this.display.getContainer();
            const rect = mainCanvas.getBoundingClientRect();

            // Ensure high-res internal buffer
            if (textCanvas.width !== rect.width * 2 || textCanvas.height !== rect.height * 2) {
                textCanvas.width = rect.width * 2;
                textCanvas.height = rect.height * 2;
            }

            const ctx = textCanvas.getContext('2d');
            ctx.clearRect(0, 0, textCanvas.width, textCanvas.height);

            const options = this.display.getOptions();
            // Calculate scale relative to viewport
            const cellW = textCanvas.width / this.viewportWidth;
            const cellH = textCanvas.height / this.viewportHeight;

            const cx = this.player.x;
            const cy = this.player.y;
            const startX = cx - Math.floor(this.viewportWidth / 2);
            const startY = cy - Math.floor(this.viewportHeight / 2);

            ctx.save();
            // Large font size for high-res canvas (relative to cell height)
            // Cell Height is roughly 32-40px in high res.
            const fontSize = Math.floor(cellH * 0.6);
            ctx.font = `bold ${fontSize}px 'Outfit', sans-serif`;

            this.floatingTexts.forEach(ft => {
                const relX = ft.x - startX;
                const relY = ft.y - startY;

                if (relX >= -1 && relX <= this.viewportWidth && relY >= -1 && relY <= this.viewportHeight) {
                    const drawX = relX * cellW + cellW / 2;
                    const drawY = relY * cellH + ft.offsetY * (cellH / (mainCanvas.height / this.viewportHeight)) + cellH / 2;
                    // Note on offsetY: ft.offsetY is in pixels relative to original 16px cell? 
                    // No, floatingText updates -60 pixels. We need to scale that visual movement.
                    // Let's re-calculate logic:
                    // FloatingText moves -60px. If we assume "pixel" meant "screen pixel", we should just use proportional.
                    // Effective scale factor = textCanvas.height / (options.height * options.fontSize) ?
                    // Simpler: Map movement to cell ratio. 60px is approx 2 tiles (32px * 2).
                    // So offsetY should be applied relative to cellH.

                    // Re-read FloatingText: offsetY goes 0 to -60. 
                    // In low-res (height ~400), 60 is 15%.
                    // In high-res (height ~800), we want same visual distance.
                    // So we scale the offset by (textCanvas.height / mainCanvas.height) if mainCanvas is logical size.
                    // But ROT canvas size varies.
                    // Let's just multiply offset by 2 since we doubled resolution?
                    // Actually, rect.height is screen size. textCanvas is 2x screen size.
                    // ft.offsetY was calibrated for... what? It was hardcoded -60.
                    // If -60 was good for previous view, let's keep it proportional.
                    // Proportional Offset = (ft.offsetY / 300) * textCanvas.height? (Assuming 300px base height?)
                    // Let's try explicit scale: offset * (textCanvas.height / 600).

                    // Scale movement based on canvas height (Reference height ~300px base)
                    const scaleFactor = textCanvas.height / 600;
                    const scaledOffset = ft.offsetY * scaleFactor;

                    const finalY = (relY * cellH) - (cellH * 0.2) + scaledOffset;

                    // Fade out
                    let alpha = 1.0;
                    const progress = ft.currentTime / ft.lifeTime;
                    if (progress > 0.7) {
                        alpha = 1.0 - ((progress - 0.7) / 0.3);
                    }
                    ctx.globalAlpha = Math.max(0, alpha);

                    ctx.textAlign = "center";
                    ctx.textBaseline = "middle";

                    // Outline
                    ctx.lineWidth = 6; // Thicker for high res
                    ctx.strokeStyle = '#000';
                    ctx.strokeText(ft.text, drawX, finalY);

                    ctx.fillStyle = ft.color;
                    ctx.fillText(ft.text, drawX, finalY);
                }
            });

            // 2. Render Status Labels
            const drawStatus = (entity) => {
                if (!entity.buffs || entity.buffs.length === 0) return;
                const ccBuff = entity.buffs.find(b => b.definition.cc);
                const slowBuff = entity.buffs.find(b => b.definition.id === 'slow');

                let label = null;
                let color = '#fff';

                if (ccBuff) {
                    label = ccBuff.definition.label;
                    color = ccBuff.definition.color;
                } else if (slowBuff) {
                    label = slowBuff.definition.label;
                    color = slowBuff.definition.color;
                }

                if (label) {
                    const relX = entity.x - startX;
                    const relY = entity.y - startY;
                    if (relX >= -1 && relX <= this.viewportWidth && relY >= -1 && relY <= this.viewportHeight) {
                        const drawX = relX * cellW + cellW / 2;
                        const drawY = relY * cellH - (cellH * 0.5);

                        ctx.globalAlpha = 1.0;
                        ctx.textAlign = "center";
                        ctx.textBaseline = "middle";
                        ctx.font = `bold ${Math.floor(cellH * 0.4)}px 'Outfit', sans-serif`;

                        ctx.lineWidth = 4;
                        ctx.strokeStyle = '#000';
                        ctx.strokeText(label, drawX, drawY);

                        ctx.fillStyle = color;
                        ctx.fillText(label, drawX, drawY);
                    }
                }
            };

            this.map.monsters.forEach(m => {
                if (!m.isDead) drawStatus(m);
            });
            if (this.player) drawStatus(this.player);

            ctx.restore();
        }

        renderLayout() {
            const uiLayer = document.getElementById("ui-layer");
            uiLayer.innerHTML = '';
            uiLayer.style.cssText = "display:flex; width:100vw; height:100vh; overflow:hidden; background:#000;";

            const gameArea = document.createElement("div");
            gameArea.id = "game-wrapper";
            gameArea.style.cssText = "flex:1; display:flex; flex-direction:column; align-items:center; justify-content:center; position:relative; min-width:0; background:#050505;";

            const canvasContainer = document.createElement("div");
            canvasContainer.id = "game-canvas-container";
            canvasContainer.style.cssText = "position:relative; display:inline-block; width:max-content; vertical-align:top;";

            const logPanel = document.createElement("div");
            logPanel.id = "log-panel";
            logPanel.style.cssText = "position:relative; width:100%; height:150px; background:rgba(0,0,0,0.7); border:1px solid #444; padding:5px; overflow-y:auto; font-size:0.8em; color:#eee; box-sizing:border-box; font-family:'Outfit',monospace; margin-top:5px; flex-shrink:0;";
            logPanel.innerHTML = `<div id="log-content"></div>`;

            const textCanvas = document.createElement("canvas");
            textCanvas.id = "text-layer-canvas";
            textCanvas.style.cssText = "position:absolute; top:0; left:0; width:100%; height:100%; pointer-events:none; z-index:10;";

            const innerWrapper = document.createElement("div");
            innerWrapper.style.cssText = "display:flex; flex-direction:column; width:fit-content; position:relative;";

            innerWrapper.appendChild(canvasContainer);
            canvasContainer.appendChild(textCanvas); // Append to container to match size
            innerWrapper.appendChild(logPanel);

            gameArea.appendChild(innerWrapper);
            uiLayer.appendChild(gameArea);

            // Dialogue Modal (Fixed Position, attached to uiLayer)
            const dM = document.createElement("div");
            dM.id = "dialogue-modal";
            dM.className = "modal hidden";
            dM.style.cssText = "position:fixed; top:0; left:0; width:100%; height:100%; max-width:none; transform:none; bottom:auto; padding-right:250px; box-sizing:border-box; background:rgba(0,0,0,0.4); display:none; justify-content:center; align-items:center; z-index:1000; pointer-events:auto;";
            dM.innerHTML = `
                 <div class="dialogue-box" style="min-width:280px; text-align:center;">
                    <p id="dialogue-text" style="margin-bottom:14px; word-break:keep-all; line-height:1.4; color:#fff; font-size:1.0em;"></p>
                    <div id="dialogue-options" class="options" style="display:flex; justify-content:center; gap:10px;"></div>
                 </div>
            `;
            uiLayer.appendChild(dM);

            const sidebar = document.createElement("div");
            sidebar.id = "sidebar";
            sidebar.style.cssText = "position:relative; width:250px; flex-shrink:0; background:rgba(20,20,20,0.95); border-left:1px solid #444; display:flex; flex-direction:column; gap:10px; font-family:'Outfit',monospace; color:#eee; box-sizing:border-box; padding:10px; z-index:20;";

            sidebar.innerHTML = `
                <div id="sb-header" style="font-size:1.2em; font-weight:bold; color:#fff; border-bottom:1px solid #666; padding-bottom:5px;"></div>
                <div class="sb-bar-group">
                    <div style="display:flex; justify-content:space-between; font-size:0.8em;"><span>EXP</span><span id="sb-exp-bar-fill-text"></span></div>
                    <div style="width:100%; height:12px; background:#333; border-radius:4px; overflow:hidden;">
                        <div id="sb-exp-bar-fill" style="width:0%; height:100%; transition:width 0.3s; color:#000; font-size:9px; text-align:center; line-height:12px; font-weight:bold;"></div>
                    </div>
                </div>
                <div class="sb-bar-group">
                    <div style="display:flex; justify-content:space-between; font-size:0.8em;"><span>HP</span><span id="sb-hp-bar-fill-text"></span></div>
                    <div style="width:100%; height:12px; background:#333; border-radius:4px; overflow:hidden;">
                        <div id="sb-hp-bar-fill" style="width:0%; height:100%; transition:width 0.3s; color:#fff; font-size:9px; text-align:center; line-height:12px;"></div>
                    </div>
                </div>
                <div class="sb-bar-group">
                    <div style="display:flex; justify-content:space-between; font-size:0.8em;"><span>MP</span><span id="sb-mp-bar-fill-text"></span></div>
                    <div style="width:100%; height:12px; background:#333; border-radius:4px; overflow:hidden;">
                        <div id="sb-mp-bar-fill" style="width:0%; height:100%; transition:width 0.3s; color:#fff; font-size:9px; text-align:center; line-height:12px;"></div>
                    </div>
                </div>
                <div style="font-size:1em; color:#ffd700; margin:5px 0;">Gold : <span id="sb-gold">0</span></div>
                <div style="display:grid; grid-template-columns: 1fr 1fr; gap:5px; font-size:0.9em; text-align:center;">
                    <div style="background:#222; padding:5px; border:1px solid #444;">스탯 [U]</div>
                    <div style="background:#222; padding:5px; border:1px solid #444;">가방 [I]</div>
                    <div style="background:#222; padding:5px; border:1px solid #444;">임무 [J]</div>
                    <div style="background:#222; padding:5px; border:1px solid #444;">스킬 [K]</div>
                </div>
                

                <div style="margin-top:10px; border-bottom:1px solid #666; font-size:1em; color:#ddd; padding-bottom:2px;">Equipment</div>
                <div style="display:grid; grid-template-columns: 1fr 1fr; gap:5px; font-size:0.8em; margin-top:5px;">
                    <div style="background:#1a1a1a; padding:4px; border:1px solid #333; overflow:hidden; white-space:nowrap; text-align:center;" title="Weapon" id="sb-eq-weapon">-</div>
                    <div style="background:#1a1a1a; padding:4px; border:1px solid #333; overflow:hidden; white-space:nowrap; text-align:center;" title="Shield" id="sb-eq-shield">-</div>
                    <div style="background:#1a1a1a; padding:4px; border:1px solid #333; overflow:hidden; white-space:nowrap; text-align:center;" title="Armor" id="sb-eq-armor">-</div>
                    <div style="background:#1a1a1a; padding:4px; border:1px solid #333; overflow:hidden; white-space:nowrap; text-align:center;" title="Gloves" id="sb-eq-gloves">-</div>
                    <div style="background:#1a1a1a; padding:4px; border:1px solid #333; overflow:hidden; white-space:nowrap; text-align:center;" title="Ring" id="sb-eq-ring">-</div>
                    <div style="background:#1a1a1a; padding:4px; border:1px solid #333; overflow:hidden; white-space:nowrap; text-align:center;" title="Shoes" id="sb-eq-shoes">-</div>
                </div>
                <div style="margin-top:10px; background:#222; padding:5px; border:1px solid #444; text-align:center; cursor:pointer;" onclick="window.Game.sceneManager.currentScene.saveGame(); window.Game.sceneManager.currentScene.log('Game Saved!');">저장 [C]</div>
                <div style="margin-top:5px; background:#222; padding:5px; border:1px solid #444; text-align:center; cursor:pointer;" onclick="window.Game.sceneManager.currentScene.toggleDungeonList()">던전 [H]</div>
                
                <div style="margin-top:10px; display:flex; justify-content:space-between; align-items:center;">
                   <span style="font-size:1em; color:#ddd; padding-bottom:2px;">Skills</span>
                   <div id="sb-auto-hunt" style="font-size:0.9em; font-weight:bold; color:#666;">M : Auto [OFF]</div>
                </div>
                <div style="border-bottom:1px solid #666; margin-bottom:5px;"></div>
                <div id="sb-skill-list" style="display:flex; flex-direction:column; gap:5px; margin-top:5px;"></div>
            `;
            uiLayer.appendChild(sidebar);

            const createModal = (id, contentId, extraClass = '') => {
                const m = document.createElement("div");
                m.id = id;
                m.className = `modal full-screen hidden ${extraClass}`;
                m.innerHTML = `<div class="modal-content large" id="${contentId}"></div>`;
                uiLayer.appendChild(m);
            };

            createModal("quest-modal", "quest-modal-content");
            createModal("inventory-modal", "inv-modal-content");

            const idM = document.createElement("div");
            idM.id = "item-detail-modal";
            idM.className = "modal full-screen hidden";
            idM.style.cssText = "position:fixed; top:0; left:0; width:100vw; height:100vh; background:rgba(0,0,0,0.7); display:flex; justify-content:center; align-items:center; z-index:2000;";
            idM.innerHTML = `
                 <div class="dialogue-box" style="width: 500px; text-align:center;">
                        <div id="item-detail-content"></div>
                        <div id="item-detail-actions" style="margin-top:20px; display:flex; justify-content:center; gap:10px;"></div>
                </div>
            `;
            uiLayer.appendChild(idM);

            createModal("stats-modal", "stats-modal-content");

            createModal("skill-modal", "skill-modal-content");
            createModal("merchant-modal", "merchant-modal-content");
        }

        updateSidebarUI() {
            if (!this.player) return;

            // Use Cached Elements
            if (this.ui.header) this.ui.header.innerText = `Lv.${this.player.level} ${this.player.name}`;

            const stats = this.player.getDerivedStats();

            // Helper for bars
            const setBar = (el, val, max, color, textEl) => {
                if (el) {
                    const pct = Math.floor((val / max) * 100);
                    el.style.width = `${pct}%`;
                    el.style.backgroundColor = color;
                    el.innerText = `${pct}%`;
                }
                if (textEl) textEl.innerText = `${val}/${max}`;
            };

            setBar(this.ui.expBar, this.player.currentExp, this.player.maxExp, "#eb0", document.getElementById("sb-exp-bar-fill-text"));
            setBar(this.ui.hpBar, this.player.stats.hp, this.player.stats.maxHp, "#f44", document.getElementById("sb-hp-bar-fill-text"));
            setBar(this.ui.mpBar, this.player.stats.mp, this.player.stats.maxMp, "#44f", document.getElementById("sb-mp-bar-fill-text"));

            if (this.ui.gold) this.ui.gold.innerText = `${this.player.gold}`;

            // Active Quest Update
            // Active Quest Update


            // Equipment
            const eq = this.player.equipment || {};
            const setEquip = (id, item) => {
                const el = document.getElementById(id);
                if (el) el.innerText = item ? item.name : "(Empty)";
            };
            setEquip("sb-eq-weapon", eq.weapon);
            setEquip("sb-eq-shield", eq.shield);
            setEquip("sb-eq-armor", eq.armor);
            setEquip("sb-eq-gloves", eq.gloves);
            setEquip("sb-eq-ring", eq.ring);
            setEquip("sb-eq-shoes", eq.shoes);

            // Auto Hunt Status
            const autoEl = document.getElementById("sb-auto-hunt");
            if (autoEl) {
                if (this.isAutoHunting) {
                    autoEl.innerText = "M : Auto [ON]";
                    autoEl.style.color = "#4f4";
                } else {
                    autoEl.innerText = "M : Auto [OFF]";
                    autoEl.style.color = "#666";
                }
            }

            // Skills
            if (this.ui.skillList) {
                const slots = ['Q', 'W', 'E', 'R'];
                let html = '';
                slots.forEach((key, i) => {
                    const skillId = this.player.skills[i];
                    const skill = skillId !== null && skillId !== undefined ? window.MugRPG.SkillSystem.getSkill(skillId) : null;
                    const name = skill ? skill.name : '-';
                    const color = skill ? '#fff' : '#666';

                    let cdStyle = 'width:0%';
                    if (skill) {
                        const now = Date.now();
                        const readyAt = this.player.cooldowns[skillId] || 0;
                        const remaining = Math.max(0, readyAt - now);
                        const total = skill.cooldown;
                        const pct = remaining > 0 ? (remaining / total) * 100 : 0;
                        if (pct > 0) cdStyle = `width:${pct}%; background:rgba(255,0,0,0.5); position:absolute; bottom:0; left:0; height:2px;`;
                    }

                    html += `
                        <div style="display:flex; align-items:center; background:#222; border:1px solid #444; padding:5px; position:relative; overflow:hidden;">
                            <div style="font-weight:bold; color:#eb0; width:20px; border-right:1px solid #444; margin-right:5px;">${key}</div>
                            <div style="color:${color}; font-size:0.9em;">${name}</div>
                            <div style="${cdStyle}"></div>
                        </div>
                    `;
                });
                this.ui.skillList.innerHTML = html;
            }
        }

        initGame() {
            const gameContainer = document.getElementById("game-container");
            this.display = new ROT.Display({
                width: this.viewportWidth,
                height: this.viewportHeight,
                width: this.viewportWidth,
                height: this.viewportHeight,
                fontSize: 16, // Reverted to 16 for retro feel
                fontFamily: "'Outfit', monospace",
                bg: "#050505"
            });
            // Override options for exact pixel match if needed, but for now relying on canvas context
            this.display.getContainer().style.imageRendering = "pixelated"; // CSS for sharp pixels
            const container = document.getElementById("game-canvas-container") || document.getElementById("game-container");
            container.appendChild(this.display.getContainer());

            let seed = null;
            if (this.initData && this.initData.seed !== undefined) {
                seed = this.initData.seed;
            }

            if (this.isTestMode || (window.MugRPG.Settings && window.MugRPG.Settings.TestMode)) {
                this.initTestMode();
                return;
            }

            this.map = new window.MugRPG.GameMap(200, 200, seed);

            if (this.initData && this.initData.player) {
                const saved = this.initData.player;
                console.log("[InitGame] Restoring Player from Save:", saved); // Debug
                this.player = new window.MugRPG.Player(saved.x, saved.y, saved.name, saved.class);
                this.player.level = saved.level;
                this.player.currentExp = saved.currentExp;
                this.player.maxExp = saved.maxExp;
                this.player.stats.hp = saved.hp;
                this.player.stats.maxHp = saved.maxHp;
                this.player.stats.mp = saved.mp;
                this.player.stats.maxMp = saved.maxMp;
                this.player.subclass = saved.subclass || null; // Restore subclass

                // Sanitize Skills
                const savedSkills = saved.skills || [0, 4];
                this.player.skills = savedSkills.map(sid => {
                    return window.MugRPG.SkillSystem.getSkill(sid) ? sid : null;
                });

                // Sanitize Learned Skills
                const savedLearned = saved.learnedSkills || [];
                this.player.learnedSkills = new Set();
                savedLearned.forEach(sid => {
                    if (window.MugRPG.SkillSystem.getSkill(sid)) {
                        this.player.learnedSkills.add(sid);
                    }
                });

                this.player.cooldowns = saved.cooldowns || {};
                this.player.gold = saved.gold || 0;
                this.player.inventory = saved.inventory || [];
                this.player.quests = saved.quests || [];
                // Ensure equipment slots are initialized (for old saves)
                this.player.equipment = {
                    weapon: null, shield: null, armor: null, shoes: null, gloves: null, ring: null,
                    ...saved.equipment
                };

                // Restore Story Progress
                this.player.storyStep = saved.storyStep || 1;
                this.player.storyProgress = saved.storyProgress || 0;

                this.log(`돌아오신 것을 환영합니다, ${this.player.name}님!`);
            } else {
                const startPos = this.map.getRandomFloorPosition();
                const name = (this.initData && this.initData.name) ? this.initData.name : "Hero";
                const raceName = (this.initData && this.initData.race) ? this.initData.race.id : "Human";

                this.player = new window.MugRPG.Player(startPos.x, startPos.y, name, raceName);

                // Initial Items: Recall Scroll x5
                if (window.MugRPG.Data.Items.RecallScroll) {
                    this.player.inventory.push({
                        id: window.MugRPG.Data.Items.RecallScroll.id,
                        count: 5
                    });
                }
            }


        }

        initTestMode() {
            this.display.clear(); // Clear initial display just in case

            // 1. Map Setup (50x50 Grass)
            this.map = new window.MugRPG.GameMap(50, 50);

            // Clear map to simple grass
            // Clear map to simple grass
            const grass = window.MugRPG.Data.MapTiles.Grass || { char: '.', color: '#2a2', blocked: false };
            const wall = window.MugRPG.Data.MapTiles.Wall || { char: '#', color: '#888', blocked: true };

            this.map.tiles = new Array(50 * 50).fill(null);
            for (let y = 0; y < 50; y++) {
                for (let x = 0; x < 50; x++) {
                    const idx = y * 50 + x;
                    if (x === 0 || x === 49 || y === 0 || y === 49) {
                        this.map.tiles[idx] = wall;
                    } else {
                        this.map.tiles[idx] = grass;
                    }
                }
            }
            this.map.explored = new Array(50).fill(0).map(() => new Array(50).fill(true)); // Reveal all

            // Reset entities
            this.map.monsters = [];
            this.map.npcs = [];
            this.map.items = [];

            // 2. Player Setup
            this.player = new window.MugRPG.Player(25, 25, "Tester", "Warrior");
            this.player.level = 99;
            this.player.stats.maxHp = 9999;
            this.player.stats.hp = 9999;
            this.player.stats.maxMp = 9999;
            this.player.stats.mp = 9999;
            this.player.stats.str = 999;
            this.player.stats.dex = 999;
            this.player.stats.wis = 999;

            // Unlock All Skills
            if (window.MugRPG.Data.Skills) {
                Object.keys(window.MugRPG.Data.Skills).forEach(key => {
                    const skill = window.MugRPG.Data.Skills[key];
                    if (skill && !skill.isMonster) {
                        this.player.learnedSkills.add(parseInt(key));
                    }
                });
            }

            // Auto-equip test skills
            this.player.skills[0] = 0; // Sword
            this.player.skills[1] = 2; // Fireball
            this.player.skills[2] = 20; // Skeleton
            this.player.skills[3] = 40; // Execute

            // Give Test Items
            this.player.addItem(window.MugRPG.Data.Items.RatDagger);
            this.player.addItem(window.MugRPG.Data.Items.IceSword);

            // 3. Spawn Scarecrows
            // Single Scarecrow
            const s1 = new window.MugRPG.Monster(15, 25, 'Scarecrow');
            this.map.addMonster(s1);

            // Two Scarecrows (Interval 5)
            // Center roughly at 35, 25
            const s2 = new window.MugRPG.Monster(35, 22, 'Scarecrow');
            const s3 = new window.MugRPG.Monster(35, 27, 'Scarecrow'); // 5 tiles apart vertically
            this.map.addMonster(s2);
            this.map.addMonster(s3);

            this.log("테스트 모드 시작. 모든 스킬이 잠금 해제되었습니다.");
        }

        updateDisplay() {
            if (!this.display) return;
            // Clear usually handled by overwriting, but we can full clear
            // this.display.clear(); // Removing full clear to prevent flicker if we overwrite

            const canvas = this.display.getContainer();
            const ctx = canvas.getContext('2d');
            const options = this.display.getOptions();
            // Calculate Cell Size based on actual canvas dimensions
            const cellW = canvas.width / options.width;
            const cellH = canvas.height / options.height;

            // Clear Canvas for Sprite Layering
            ctx.fillStyle = options.bg;
            ctx.fillRect(0, 0, canvas.width, canvas.height);

            const cx = this.player.x;
            const cy = this.player.y;
            const startX = cx - Math.floor(this.viewportWidth / 2);
            const startY = cy - Math.floor(this.viewportHeight / 2);

            for (let y = 0; y < this.viewportHeight; y++) {
                for (let x = 0; x < this.viewportWidth; x++) {
                    const mapX = startX + x;
                    const mapY = startY + y;

                    if (mapX >= 0 && mapX < this.map.width && mapY >= 0 && mapY < this.map.height) {
                        const tile = this.map.getTile(mapX, mapY);

                        // 1. Draw Background / Tile
                        if (tile) {
                            const vfxColor = this.vfx ? this.vfx.getColorAt(mapX, mapY) : null;
                            const bg = vfxColor || tile.backColor || "black";

                            // Try Sprite
                            if (this.drawSprite(ctx, x, y, tile, cellW, cellH, mapX, mapY)) {
                                // Sprite Drawn
                            } else {
                                // Fallback ASCII
                                this.display.draw(x, y, tile.char, tile.color, bg);
                            }
                        }

                        // 2. Items / Projectiles / Objects
                        const proj = this.projectiles.find(p => p.x === mapX && p.y === mapY);
                        if (proj) {
                            if (!this.drawSprite(ctx, x, y, proj, cellW, cellH, mapX, mapY)) {
                                this.display.draw(x, y, proj.char, proj.color, null);
                            }
                        }

                        // 3. NPCs
                        if (this.map.npcs) {
                            const npc = this.map.npcs.find(n => n.x === mapX && n.y === mapY);
                            if (npc) {
                                if (!this.drawSprite(ctx, x, y, npc, cellW, cellH, mapX, mapY)) {
                                    this.display.draw(x, y, npc.char, npc.color, null);
                                }
                            }
                        }

                        // 4. Monsters
                        const monster = this.map.getMonsterAt(mapX, mapY);
                        if (monster && !monster.isDead) {
                            if (!this.drawSprite(ctx, x, y, monster, cellW, cellH, mapX, mapY)) {
                                const charColor = monster.flashTimer > 0 ? '#FFFFFF' : monster.color;
                                this.display.draw(x, y, monster.char, charColor, null);
                            }
                        }

                        // 5. Player
                        if (mapX === this.player.x && mapY === this.player.y) {
                            if (!this.drawSprite(ctx, x, y, this.player, cellW, cellH, mapX, mapY)) {
                                this.display.draw(x, y, this.player.char, this.player.color, null);
                            }
                        }
                    }
                }
            }
        }

        getSpriteDef(entity) {
            if (!window.MugRPG.Data.Resources || !window.MugRPG.Data.Resources.sprites) return null;
            // Resolve Key: Try ID, then Name, then Type
            const keys = [entity.id, entity.originalType, entity.name, entity.type]; // e.g. 'Player', 'Warrior'
            // Special case for Player: Check Subclass or Class
            if (entity instanceof window.MugRPG.Player) {
                keys.unshift(entity.subclass);
                keys.unshift(entity.playerClass); // 'Warrior'
                keys.unshift('Player');
            }

            for (let k of keys) {
                if (k && window.MugRPG.Data.Resources.sprites[k]) {
                    return window.MugRPG.Data.Resources.sprites[k];
                }
            }
            return null;
        }

        drawSprite(ctx, vx, vy, entity, cellW, cellH, mapX, mapY) {
            const def = this.getSpriteDef(entity);
            if (!def) return false;

            const sheetEntry = window.MugRPG.Data.Resources.sheets[def.sheet];
            const img = window.MugRPG.ImageLoader.get(def.sheet);
            if (!img) return false;

            // Determine Animation Frame
            let animKey = 'idle_down';

            // Animation State Logic
            // Need to track 'facing' and 'moving'
            // Entities need a 'facing' prop: {x, y}
            // And maybe a timestamp for animation

            let facing = entity.facing || { x: 0, y: 1 };
            let dir = 'down';
            if (facing.x < 0) dir = 'left';
            else if (facing.x > 0) dir = 'right'; // Will mirror left
            else if (facing.y < 0) dir = 'up';
            else if (facing.y > 0) dir = 'down';

            // Check move state (heuristic: if simple entity, just idle?)
            // For now, simplify to idle unless we track movement
            // Player has 'facing', Monsters usually just move.
            // Let's assume IDLE for now unless we implement move state tracking.
            const action = 'idle';

            // Construct Key
            let key = `${action}_${dir}`;
            let mirror = false;

            // Handle Right Mirroring
            if (dir === 'right' && !def.anims[key]) {
                key = `${action}_left`;
                mirror = true;
            }

            if (!def.anims[key]) {
                // Fallback
                key = 'idle_down';
                if (!def.anims[key] && def.anims['idle']) key = 'idle'; // Simplest
            }

            const frames = def.anims[key];
            if (!frames || frames.length === 0) return false;

            // Frame Timing
            const now = Date.now();
            const speed = def.speed || 500;
            const frameIdx = Math.floor(now / speed) % frames.length;
            const tileIdx = frames[frameIdx];

            // Calculate Source Rect
            // Assume Sheet is Grid of 8x8 (or def.width x def.height)
            const tw = def.width || window.MugRPG.Data.Resources.meta.tileSize || 8;
            const th = def.height || window.MugRPG.Data.Resources.meta.tileSize || 8;

            // Sheet columns? Assume sheet width / tile width
            const cols = Math.floor(img.width / tw);
            const sx = (tileIdx % cols) * tw;
            const sy = Math.floor(tileIdx / cols) * th;

            // Destination
            const dx = vx * cellW;
            const dy = vy * cellH;

            // Draw
            ctx.save();
            // Anti-aliasing off handled by CSS
            ctx.imageSmoothingEnabled = false;

            if (mirror) {
                ctx.translate(dx + cellW, dy);
                ctx.scale(-1, 1);
                ctx.drawImage(img, sx, sy, tw, th, 0, 0, cellW, cellH);
            } else {
                ctx.drawImage(img, sx, sy, tw, th, dx, dy, cellW, cellH);
            }

            ctx.restore();
            return true;
        }

        onMonsterDeath(monster) {
            this.log(`${monster.name} 처치!`);

            // Track last killed monster for Revive skill
            // Prefer originalType (key in MonsterData) to get fresh stats
            // If not available, use name (but name might be modified e.g. "Undead ...")
            // Monster constructor sets originalType
            if (monster.originalType) {
                this.player.lastKilledMonster = monster.originalType;
            } else if (monster.name && !monster.name.startsWith("Undead")) {
                this.player.lastKilledMonster = monster.name;
            }

            if (window.MugRPG.StorySystem) {
                // Use originalType (ID) for story checking
                const targetId = monster.originalType || monster.name; // Fallback to name if ID missing
                window.MugRPG.StorySystem.checkProgress(this.player, { type: 'kill_monster', target: targetId });
            }

            const expMult = window.MugRPG.Settings ? window.MugRPG.Settings.ExpMultiplier : 1.0;
            const exp = Math.floor(monster.maxHp * 2 * expMult);
            const gold = Math.floor(monster.maxHp * 0.1) + 5;

            this.player.gainExp(exp);
            this.player.gold = (this.player.gold || 0) + gold;
            this.log(`경험치 +${exp}, 골드 +${gold}`);

            // Loot Logic
            if (monster.loot) {
                const loots = Array.isArray(monster.loot) ? monster.loot : [monster.loot];
                loots.forEach(l => {
                    if (Math.random() < l.chance) {
                        const newItem = window.MugRPG.ItemSystem.createItem(l.id);
                        if (newItem) {
                            this.player.addItem(newItem);
                            this.log(`[${newItem.name}] 획득!`);
                            window.MugRPG.QuestSystem.checkProgress(this.player, l.id, 'collect');
                        }
                    }
                });
            }

            // Quest Progress Check using ID (originalType)
            if (monster.originalType) {
                window.MugRPG.QuestSystem.checkProgress(this.player, monster.originalType);
            }
            // Fallback or specific tag checks (legacy)
            if (monster.name.includes("Rat")) window.MugRPG.QuestSystem.checkProgress(this.player, "Rat");
            if (monster.name.includes("Goblin")) window.MugRPG.QuestSystem.checkProgress(this.player, "Goblin");

            this.updateSidebarUI();
        }

        log(message) {
            const logContent = document.getElementById("log-content");
            if (logContent) {
                const line = document.createElement("div");
                line.innerText = message;
                logContent.appendChild(line);
                logContent.scrollTop = logContent.scrollHeight;
            }
        }
        toggleSkillUI() {
            this.isSkillUIOpen = !this.isSkillUIOpen;
            const sModal = this.ui.skillModal || document.getElementById("skill-modal");

            if (this.isSkillUIOpen) {
                this.isInventoryOpen = false;
                this.isQuestLogOpen = false;
                this.isStatsUIOpen = false;
                this.skillUISelection = 0;
                this.renderSkillModal();
                if (sModal) sModal.classList.remove("hidden");
            } else {
                if (sModal) sModal.classList.add("hidden");
            }
        }

        getAvailableSkills() {
            if (!this.player) return [];
            let allSkills = [];

            if (this.isTestMode) {
                allSkills = Object.entries(window.MugRPG.Data.Skills)
                    .filter(([id, s]) => !s.isMonster)
                    .map(([id, s]) => ({ ...s, id: parseInt(id) }))
                    .sort((a, b) => a.id - b.id);
            } else {
                const classSkills = window.MugRPG.Data.ClassSkills[this.player.class] || [];
                allSkills = classSkills.map(s => {
                    const data = window.MugRPG.Data.Skills[s.id];
                    return { ...data, id: s.id, level: s.level };
                });

                if (this.player.subclass) {
                    const subSkills = window.MugRPG.Data.ClassSkills[this.player.subclass] || [];
                    const mappedSub = subSkills.map(s => {
                        const data = window.MugRPG.Data.Skills[s.id];
                        return { ...data, id: s.id, level: s.level };
                    });
                    allSkills = [...allSkills, ...mappedSub];
                }
            }
            return allSkills;
        }

        renderSkillModal() {
            const content = document.getElementById("skill-modal-content");
            if (!content || !this.player) return;

            const allSkills = this.getAvailableSkills();

            let title = `${this.player.class}`;
            if (this.player.subclass) title += ` / ${this.player.subclass}`;

            let html = `<h2 style="border-bottom:1px solid #555; padding-bottom:10px;">Skill Management (${title})</h2>`;
            html += `<div style="display:flex; height:80%; gap:20px; margin-top:20px;">`;

            // Left: List
            html += `<div style="flex:1; border-right:1px solid #444; padding-right:10px; overflow-y:auto;">`;
            html += `<ul style="list-style:none; padding:0;">`;

            allSkills.forEach((skillDef, index) => {
                const isSelected = index === this.skillUISelection;
                const isLearned = this.player.learnedSkills.has(skillDef.id);
                // assignedIndex check might fail if player.skills has nulls? No, indexOf works.
                const assignedIndex = this.player.skills.indexOf(skillDef.id);
                const assignedKey = assignedIndex !== -1 ? ['Q', 'W', 'E', 'R'][assignedIndex] : null;

                const bg = isSelected ? '#333' : 'transparent';
                const border = isSelected ? '1px solid #ea4' : '1px solid transparent';
                const color = isLearned ? '#fff' : '#666';

                // Add ID for scrolling
                const itemId = `skill-item-${index}`;

                html += `
                    <li id="${itemId}" style="background:${bg}; border:${border}; padding:5px; margin-bottom:5px; color:${color}; opacity:${isLearned ? 1 : 0.7}; cursor:pointer;" onclick="window.Game.sceneManager.currentScene.skillUISelection=${index}; window.Game.sceneManager.currentScene.renderSkillModal();">
                        <div style="display:flex; justify-content:space-between;">
                            <span style="font-weight:bold;">${isSelected ? '▶ ' : ''}${skillDef.name}</span>
                            ${assignedKey ? `<span style="color:#ee5; font-weight:bold;">[${assignedKey}]</span>` : ''}
                        </div>
                    </li>
                `;
            });
            html += `</ul></div>`;

            // Right: Detail
            const selectedSkill = allSkills[this.skillUISelection];
            html += `<div style="flex:1; padding-left:10px;">`;
            if (selectedSkill) {
                const isLearned = this.player.learnedSkills.has(selectedSkill.id);
                const assignedIndex = this.player.skills.indexOf(selectedSkill.id);
                const assignedKey = assignedIndex !== -1 ? ['Q', 'W', 'E', 'R'][assignedIndex] : 'None';

                html += `
                    <h3 style="color:#ea4;">${selectedSkill.name}</h3>
                    <p style="color:#ccc; font-size:0.9em;">Type: ${selectedSkill.type}</p>
                    <p>Damage: <span style="color:#f88;">${selectedSkill.damage}</span></p>
                    <p>Cooldown: <span style="color:#8ff;">${selectedSkill.cooldown / 1000}s</span></p>
                    <hr style="border:0; border-top:1px solid #444; margin:10px 0;">
                    <p>Status: ${isLearned ? "<span style='color:#afa'>Learned</span>" : "<span style='color:#faa'>Not Learned</span>"}</p>
                    <p>Current Hotkey: <span style="color:#fff; font-weight:bold;">${assignedKey}</span></p>
                    <div style="margin-top:20px; padding:10px; background:#222; border:1px solid #444; font-size:0.9em; color:#ccc;">
                        Press <b style="color:#fff">[Q, W, E, R]</b> to assign.<br>
                        Click list or use Arrows to select.
                    </div>
                `;
            }
            html += `</div></div>`; // Close Flex and Right

            html += `<div style="margin-top:auto; padding-top:10px; border-top:1px solid #444;">Press [K] or [ESC] to close.</div>`;

            content.innerHTML = html;

            // Scroll into view logic
            setTimeout(() => {
                const selectedEl = document.getElementById(`skill-item-${this.skillUISelection}`);
                if (selectedEl) {
                    selectedEl.scrollIntoView({ behavior: 'auto', block: 'nearest' });
                }
            }, 0);
        }

        handleSkillUIInput(event) {
            if (event.key === "Escape" || event.key.toLowerCase() === 'k') {
                this.toggleSkillUI();
                return;
            }

            const allSkills = this.getAvailableSkills();


            if (event.key === 'ArrowUp') {
                this.skillUISelection--;
                if (this.skillUISelection < 0) this.skillUISelection = allSkills.length - 1;
                this.renderSkillModal();
            } else if (event.key === 'ArrowDown') {
                this.skillUISelection++;
                if (this.skillUISelection >= allSkills.length) this.skillUISelection = 0;
                this.renderSkillModal();
            }

            const keyMap = { 'q': 0, 'w': 1, 'e': 2, 'r': 3 };
            const lowerKey = event.key.toLowerCase();
            if (keyMap[lowerKey] !== undefined) {
                const skillDef = allSkills[this.skillUISelection];
                if (skillDef && (this.player.learnedSkills.has(skillDef.id) || this.player.level >= (skillDef.level || 0))) {
                    const existingIndex = this.player.skills.indexOf(skillDef.id);
                    if (existingIndex !== -1 && existingIndex !== keyMap[lowerKey]) {
                        this.player.skills[existingIndex] = null;
                    }
                    this.player.skills[keyMap[lowerKey]] = skillDef.id;
                }
                this.renderSkillModal();
                this.updateSidebarUI();
            }
        }

        toggleStatsUI() {
            this.isStatsUIOpen = !this.isStatsUIOpen;
            const m = this.ui.statsModal || document.getElementById("stats-modal");

            if (this.isStatsUIOpen) {
                this.isInventoryOpen = false;
                this.isQuestLogOpen = false;
                this.isSkillUIOpen = false;
                this.renderStatsModal();
                if (m) m.classList.remove("hidden");
            } else {
                if (m) m.classList.add("hidden");
            }
        }

        renderStatsModal() {
            const content = document.getElementById("stats-modal-content");
            if (!content) return;
            if (!this.player) return;

            const stats = this.player.getDerivedStats();
            const p = this.player;

            content.innerHTML = `
                <h2 style="border-bottom:1px solid #555; padding-bottom:10px;">Character Statistics</h2>
                <div style="display:grid; grid-template-columns: 1fr 1fr; gap:20px; text-align:left; margin-top:20px;">
                    <div>
                        <h3 style="color:#aaa;">Attributes</h3>
                        <div class="stat-row">Strength (STR): <span style="color:#eb0;">${p.stats.str}</span></div>
                        <div class="stat-row">Dexterity (DEX): <span style="color:#eb0;">${p.stats.dex}</span></div>
                        <div class="stat-row">Wisdom (WIS): <span style="color:#eb0;">${p.stats.wis}</span></div>
                    </div>
                    <div>
                        <h3 style="color:#aaa;">Combat Stats</h3>
                        <div class="stat-row">Attack Power: <span style="color:#f44;">${stats.atk}</span></div>
                        <div class="stat-row">Defense: <span style="color:#aaf;">${stats.def}</span></div>
                        <div class="stat-row">Critical Chance: <span style="color:#ea4;">${stats.crit}%</span></div>
                        <div class="stat-row">Cooldown Reduction: <span style="color:#4fa;">${stats.cdr}%</span></div>
                        <div class="stat-row">Max HP: <span style="color:#f44;">${stats.maxHp}</span></div>
                        <div class="stat-row">Max MP: <span style="color:#44f;">${p.stats.maxMp}</span></div>
                    </div>
                </div>
                <div style="margin-top:30px; font-size:0.8em; color:#666;">
                    * STR increases HP and ATK<br>
                    * DEX increases ATK and Critical Chance<br>
                    * WIS increases ATK and Cooldown Reduction
                </div>
                <div style="margin-top:20px; padding-top:10px; border-top:1px solid #444;">
                    Press [U] or [ESC] to close.
                </div>
             `;
        }

        handleMouseInput(e) {
            // Block if any UI is open
            const itemModal = document.getElementById("item-detail-modal");
            const isItemModalOpen = itemModal && !itemModal.classList.contains("hidden");

            if (this.isDialogueOpen || this.isInventoryOpen || this.isQuestLogOpen || this.isStatsUIOpen || this.isSkillUIOpen || isItemModalOpen || this.isMerchantOpen) {
                return;
            }

            // 1. Get Grid Coordinates
            const [screenX, screenY] = this.display.eventToPosition(e);

            const cx = this.player.x;
            const cy = this.player.y;
            const startX = cx - Math.floor(this.viewportWidth / 2);
            const startY = cy - Math.floor(this.viewportHeight / 2);

            const mapX = startX + screenX;
            const mapY = startY + screenY;

            if (!this.map.isValid(mapX, mapY)) return;

            const path = window.MugRPG.PathfindingSystem.findPath(this.player.x, this.player.y, mapX, mapY, this.map);

            if (path && path.length > 0) {
                this.startAutoMove(path);
                this.log(`이동합니다... (${mapX}, ${mapY})`);
            } else {
                this.log("갈 수 없는 곳입니다.");
            }
        }

        startAutoMove(path) {
            this.currentPath = path;
            this.isAutoMoving = true;
            this.autoMoveTimer = 0;
            this.autoMoveDelay = 100;
        }

        stopAutoMove() {
            this.currentPath = null;
            this.isAutoMoving = false;
        }

        processAutoMove(dt) {
            if (!this.isAutoMoving || !this.currentPath || this.currentPath.length === 0) {
                this.stopAutoMove();
                return;
            }

            this.autoMoveTimer += dt;
            if (this.autoMoveTimer < this.autoMoveDelay) return;
            this.autoMoveTimer = 0;

            const nextNode = this.currentPath[0];
            const dx = nextNode.x - this.player.x;
            const dy = nextNode.y - this.player.y;

            if (Math.abs(dx) > 1 || Math.abs(dy) > 1) {
                this.stopAutoMove();
                return;
            }

            const newX = this.player.x + dx;
            const newY = this.player.y + dy;

            // Collision Check with optimization
            // Priority 1: Monsters
            const monster = this.map.getMonsterAt(newX, newY);
            if (monster && !monster.isDead) {
                if (this.isTravelMode) {
                    // Travel Mode: Ignore Monster (Ghost Mode)
                    // console.log("Travel Mode: Passing through monster.");
                } else {
                    this.log("몬스터가 길을 막고 있습니다.");
                    this.stopAutoMove();
                    return;
                }
            }

            // Priority 2: NPCs
            const npc = this.map.npcs.find(n => n.x === newX && n.y === newY);
            if (npc) {
                if (this.isTravelMode) {
                    // Travel Mode: Ignore NPC interaction
                } else {
                    this.stopAutoMove();
                    npc.interact(this.player, this);
                    return;
                }
            }

            // Priority 3: Walls / Terrain
            // If in Travel Mode and blocked by monster, isPassable returns false.
            // We need to check pure tile blocking if we want to "ghost" through monsters.
            if (this.isTravelMode) {
                const tile = this.map.getTile(newX, newY);
                if (!tile || tile.blocked) {
                    this.log("길이 막혀 이동할 수 없습니다.");
                    this.stopAutoMove();
                    return;
                }
            } else {
                if (!this.map.isPassable(newX, newY)) {
                    this.stopAutoMove();
                    return;
                }
            }

            this.player.move(dx, dy, this.map);
            this.currentPath.shift();
        }


        toggleMerchantUI(npc) {
            this.isMerchantOpen = !this.isMerchantOpen;
            const mModal = this.ui.merchantModal || document.getElementById("merchant-modal");

            if (this.isMerchantOpen) {
                this.activeMerchant = npc;
                this.merchantTab = 'buy';
                this.merchantSelection = 0;
                this.isInventoryOpen = false;
                this.closeDialogue(); // Close any bg dialogue
                this.renderMerchantUI();
                if (mModal) mModal.classList.remove("hidden");

                // Add Key Listener - REMOVED (Handled by handleInput delegation)
                // this.merchantHandler = this.handleMerchantInput.bind(this);
                // window.addEventListener('keydown', this.merchantHandler);
            } else {
                this.activeMerchant = null;
                if (mModal) mModal.classList.add("hidden");
                // window.removeEventListener('keydown', this.merchantHandler);
            }
        }

        renderMerchantUI() {
            const content = document.getElementById("merchant-modal-content");
            if (!content || !this.activeMerchant) return;

            const tabBuyClass = this.merchantTab === 'buy' ? 'active-tab' : '';
            const tabSellClass = this.merchantTab === 'sell' ? 'active-tab' : '';
            const tabStyle = "padding:10px 20px; cursor:pointer; font-weight:bold; border-bottom:2px solid transparent; color:#888;";
            const activeStyle = "padding:10px 20px; cursor:pointer; font-weight:bold; border-bottom:2px solid #ea4; color:#ea4;";

            let html = `
            <div style="display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid #444; padding-bottom:10px; margin-bottom:10px;">
                <div style="font-size:1.5em; font-weight:bold; color:#ea4;">${this.activeMerchant.name}의 상점</div>
                <div style="font-size:1.2em; color:#ffd700;">보유 골드: ${this.player.gold} G</div>
            </div>
            <div style="display:flex; margin-bottom:20px; border-bottom:1px solid #333;">
                <div style="${this.merchantTab === 'buy' ? activeStyle : tabStyle}" id="tab-buy">구매하기</div>
                <div style="${this.merchantTab === 'sell' ? activeStyle : tabStyle}" id="tab-sell">판매하기</div>
            </div>
        `;

            let items = [];
            if (this.merchantTab === 'buy') {
                items = this.activeMerchant.shopItems || [];
            } else {
                items = this.player.inventory.map(slot => {
                    // Hydrate
                    if (!slot.uid) {
                        const base = window.MugRPG.ItemSystem.get(slot.id);
                        return base ? { ...base, ...slot } : slot;
                    }
                    return slot;
                });
            }

            // List View Table
            html += `<div style="height:60vh; overflow-y:auto; padding-right:10px;">
                        <table style="width:100%; border-collapse:collapse; font-size:0.9em;">
                            <thead>
                                <tr style="border-bottom:1px solid #666; color:#aaa; text-align:left;">
                                    <th style="padding:5px;">아이템 이름</th>
                                    <th style="padding:5px;">효과 / 설명</th>
                                    <th style="padding:5px; text-align:right;">가격</th>
                                </tr>
                            </thead>
                            <tbody>`;

            if (items.length === 0) {
                html += `<tr><td colspan="3" style="text-align:center; padding:20px; color:#666;">아이템이 없습니다.</td></tr>`;
            }

            items.forEach((item, index) => {
                const isSelected = index === this.merchantSelection;
                const bg = isSelected ? 'rgba(238, 170, 68, 0.2)' : (index % 2 === 0 ? 'rgba(255,255,255,0.02)' : 'transparent');
                const color = isSelected ? '#fff' : (item.color || '#ccc');

                // Price logic
                let price = 0;
                let priceLabel = "";
                if (this.merchantTab === 'buy') {
                    price = item.value || 0;
                    priceLabel = `${price} G`;
                } else {
                    price = Math.floor((item.value || 0) / 3);
                    priceLabel = `${price} G`;
                }

                const desc = item.desc || item.description || (item.stats ? `ATK:${item.stats.atk || 0} DEF:${item.stats.def || 0}` : "-");

                html += `
                <tr style="background:${bg}; cursor:pointer;" onclick="window.Game.sceneManager.currentScene.setMerchantSelection(${index})">
                    <td style="padding:8px 5px; color:${color}; font-weight:${isSelected ? 'bold' : 'normal'};">
                        ${isSelected ? '▶ ' : ''}${item.name} ${item.count ? `x${item.count}` : ''}
                    </td>
                    <td style="padding:8px 5px; color:#aaa;">${desc}</td>
                    <td style="padding:8px 5px; text-align:right; color:#ffd700;">${priceLabel}</td>
                </tr>
            `;
            });

            html += `   </tbody>
                    </table>
                </div>`;

            html += `<div style="margin-top:20px; padding-top:10px; border-top:1px solid #444; text-align:center; color:#888;">
                    [Tab] 전환 | [Arrow Keys] 이동 | [Enter/Space] 거래 | [ESC] 나가기
                  </div>`;

            content.innerHTML = html;

            // Attach Listeners
            const btnBuy = document.getElementById("tab-buy");
            const btnSell = document.getElementById("tab-sell");
            if (btnBuy) btnBuy.onclick = () => this.switchMerchantTab('buy');
            if (btnSell) btnSell.onclick = () => this.switchMerchantTab('sell');
        }

        setMerchantSelection(index) {
            this.merchantSelection = index;
            this.renderMerchantUI();
        }

        switchMerchantTab(tab) {
            if (this.merchantTab === tab) return;
            this.merchantTab = tab;
            this.merchantSelection = 0;
            this.renderMerchantUI();
        }

        handleMerchantInput(event) {
            if (event.key === "Escape") {
                this.toggleMerchantUI();
                return;
            }

            if (event.key === 'Tab') {
                event.preventDefault();
                this.merchantTab = this.merchantTab === 'buy' ? 'sell' : 'buy';
                this.merchantSelection = 0;
                this.renderMerchantUI();
                return;
            }

            let items = [];
            if (this.merchantTab === 'buy') items = this.activeMerchant.shopItems || [];
            else items = this.player.inventory; // Length check proxy

            // Navigation Logic
            if (event.key === 'ArrowUp') {
                this.merchantSelection--;
                if (this.merchantSelection < 0) this.merchantSelection = items.length - 1;
                this.renderMerchantUI();
            } else if (event.key === 'ArrowDown') {
                this.merchantSelection++;
                if (this.merchantSelection >= items.length) this.merchantSelection = 0;
                this.renderMerchantUI();
            } else if (event.key === 'ArrowLeft') {
                // Switch Tab Left (Buy <-> Sell)
                this.switchMerchantTab(this.merchantTab === 'buy' ? 'sell' : 'buy');
            } else if (event.key === 'ArrowRight') {
                // Switch Tab Right (Buy <-> Sell)
                this.switchMerchantTab(this.merchantTab === 'buy' ? 'sell' : 'buy');
            } else if (event.key === 'Enter' || event.key === ' ') {
                this.executeTrade();
            }
        }

        executeTrade() {
            if (this.merchantTab === 'buy') {
                const items = this.activeMerchant.shopItems || [];
                const item = items[this.merchantSelection];
                if (!item) return;

                if (this.player.gold >= item.value) {
                    this.player.gold -= item.value;
                    const newItem = window.MugRPG.ItemSystem.createItem(item.id);
                    if (newItem.uid) {
                        this.player.inventory.push(newItem);
                    } else {
                        const slot = this.player.inventory.find(s => s.id === item.id && !s.uid);
                        if (slot) slot.count++;
                        else this.player.inventory.push({ id: item.id, count: 1 });
                    }
                    this.log(`${item.name} 구매 완료! (-${item.value}G)`);
                    window.MugRPG.QuestSystem.checkProgress(this.player, item.id, 'collect');
                    this.renderMerchantUI();
                    this.updateSidebarUI();
                } else {
                    this.log("골드가 부족합니다!");
                }
            } else {
                // Sell
                const items = this.player.inventory; // need hydration? using index so accessing player.inv directly is fine
                const slot = items[this.merchantSelection];
                if (!slot) return;

                let item = slot;
                if (!item.uid) {
                    const base = window.MugRPG.ItemSystem.get(item.id);
                    if (base) item = { ...base, ...slot };
                }

                const sellPrice = Math.floor((item.value || 10) / 3);
                this.player.gold += sellPrice;

                // Remove logic
                if (slot.uid) {
                    this.player.inventory = this.player.inventory.filter(i => i !== slot);
                } else {
                    slot.count--;
                    if (slot.count <= 0) this.player.inventory = this.player.inventory.filter(i => i !== slot);
                }

                this.log(`${item.name} 판매 완료! (+${sellPrice}G)`);
                this.merchantSelection = Math.min(this.merchantSelection, this.player.inventory.length - 1);
                this.renderMerchantUI();
                this.updateSidebarUI();
            }
        }
        log(text) {
            const logPanel = document.getElementById("log-panel");
            const logContent = document.getElementById("log-content");
            if (logContent) {
                const div = document.createElement("div");
                div.innerText = text;
                div.style.marginBottom = "4px";
                logContent.appendChild(div);

                if (logPanel) {
                    logPanel.scrollTop = logPanel.scrollHeight;
                }
            }
            console.log(`[GameLog] ${text}`);
        }

        checkLineOfSight(x1, y1, x2, y2) {
            // Bresenham's Line Algorithm
            const dx = Math.abs(x2 - x1);
            const dy = Math.abs(y2 - y1);
            const sx = (x1 < x2) ? 1 : -1;
            const sy = (y1 < y2) ? 1 : -1;
            let err = dx - dy;

            let cx = x1;
            let cy = y1;

            while (true) {
                if (cx === x2 && cy === y2) break; // Reached target

                // Check wall
                if (cx !== x1 || cy !== y1) {
                    const tile = this.map.getTile(cx, cy);
                    if (tile && tile.isWall) return false;
                }

                if ((cx === x2 && cy === y2)) break;

                const e2 = 2 * err;
                if (e2 > -dy) { err -= dy; cx += sx; }
                if (e2 < dx) { err += dx; cy += sy; }
            }
            return true;
        }

        processAutoHunt(dt) {
            this.autoHuntTimer = (this.autoHuntTimer || 0) + dt;
            if (this.autoHuntTimer < 250) return; // Tick every 250ms
            this.autoHuntTimer = 0;

            if (!this.autoHuntStartPos || !this.player) return;

            // Initialize Stationary Tracking
            if (!this.autoHuntLastPos) {
                this.autoHuntLastPos = { x: this.player.x, y: this.player.y };
                this.autoHuntStationaryAttackCount = 0;
            }

            // Find valid target within 15 tiles of Start Position
            const targets = this.map.monsters.filter(m => {
                if (m.isDead) return false;
                const distFromStart = Math.abs(m.x - this.autoHuntStartPos.x) + Math.abs(m.y - this.autoHuntStartPos.y);
                return distFromStart <= 15;
            }).sort((a, b) => {
                const da = Math.abs(a.x - this.player.x) + Math.abs(a.y - this.player.y);
                const db = Math.abs(b.x - this.player.x) + Math.abs(b.y - this.player.y);
                return da - db;
            });

            if (targets.length === 0) return;

            // Anti-Stuck Logic: Force Move if attacked 3 times from same spot
            if (this.autoHuntStationaryAttackCount >= 3) {
                // Force move to random valid neighbor (Up, Down, Left, Right)
                const neighbors = [
                    { x: 0, y: -1 }, { x: 0, y: 1 }, { x: -1, y: 0 }, { x: 1, y: 0 }
                ];
                // Shuffle
                for (let i = neighbors.length - 1; i > 0; i--) {
                    const j = Math.floor(Math.random() * (i + 1));
                    [neighbors[i], neighbors[j]] = [neighbors[j], neighbors[i]];
                }

                for (let n of neighbors) {
                    const nx = this.player.x + n.x;
                    const ny = this.player.y + n.y;
                    if (this.map.isPassable(nx, ny) && !this.map.getMonsterAt(nx, ny) && !this.map.getNPCAt(nx, ny)) {
                        if (this.player.move(n.x, n.y, this.map)) {
                            this.autoHuntStationaryAttackCount = 0; // Reset
                            this.autoHuntLastPos = { x: this.player.x, y: this.player.y };
                            this.updateDisplay();
                            this.updateSidebarUI();
                            return; // Consumes 'turn'/tick
                        }
                    }
                }
                // If can't move, just reset to avoid infinite loop trying
                this.autoHuntStationaryAttackCount = 0;
            }

            const target = targets[0];
            const dist = Math.abs(this.player.x - target.x) + Math.abs(this.player.y - target.y);

            // [FIX] Evasion Logic: If overlapping (dist === 0), move to random neighbor
            if (dist === 0) {
                const neighbors = [
                    { x: 0, y: -1 }, { x: 0, y: 1 }, { x: -1, y: 0 }, { x: 1, y: 0 },
                    { x: -1, y: -1 }, { x: 1, y: -1 }, { x: -1, y: 1 }, { x: 1, y: 1 }
                ];
                // Shuffle
                for (let i = neighbors.length - 1; i > 0; i--) {
                    const j = Math.floor(Math.random() * (i + 1));
                    [neighbors[i], neighbors[j]] = [neighbors[j], neighbors[i]];
                }

                let moved = false;
                for (let n of neighbors) {
                    const nx = this.player.x + n.x;
                    const ny = this.player.y + n.y;

                    // Check strict passability (including monsters)
                    // Note: player.move() already checks map boundaries and isPassable.
                    // But we want to ensure we don't just swap with another monster or hit a wall.
                    // Explicitly check for monster presence to avoid bumping.
                    if (this.map.isPassable(nx, ny) && !this.map.getMonsterAt(nx, ny) && !this.map.getNPCAt(nx, ny)) {
                        moved = this.player.move(n.x, n.y, this.map);
                        if (moved) {
                            this.updateDisplay();
                            this.updateSidebarUI();
                            return; // Success, wait for next tick
                        }
                    }
                }

                if (!moved) this.log("움직일 공간이 없습니다!");
            }

            let skillUsed = false;
            const slotIndices = [3, 2, 1, 0];

            for (const idx of slotIndices) {
                const skillId = this.player.skills[idx];
                if (skillId === null || skillId === undefined) continue;

                const skill = window.MugRPG.SkillSystem.getSkill(skillId);
                if (!skill) continue;

                const readyAt = this.player.cooldowns[skillId] || 0;
                if (Date.now() < readyAt) continue;

                // Range & LoS Check
                let range = 1;
                let needsLoS = false;
                if (skill.type.includes('projectile')) { range = 8; needsLoS = true; }
                if (skill.type.includes('area')) { range = 5; }
                if (skill.type === 'teleport-attack') { range = 6; needsLoS = true; }

                if (dist <= range) {
                    if (needsLoS) {
                        const hasLos = this.checkLineOfSight(this.player.x, this.player.y, target.x, target.y);
                        if (!hasLos) continue; // Blocked, try next skill or move
                    }

                    // Face Target
                    const dx = target.x - this.player.x;
                    const dy = target.y - this.player.y;
                    if (dx !== 0) this.player.facing = { x: Math.sign(dx), y: 0 };
                    else if (dy !== 0) this.player.facing = { x: 0, y: Math.sign(dy) };

                    window.MugRPG.SkillSystem.execute(skillId, this.player, this.map, this);
                    skillUsed = true;

                    // Track Stationary Attack
                    if (this.player.x === this.autoHuntLastPos.x && this.player.y === this.autoHuntLastPos.y) {
                        this.autoHuntStationaryAttackCount = (this.autoHuntStationaryAttackCount || 0) + 1;
                    } else {
                        // Position changed (maybe by skill like teleport?)
                        this.autoHuntLastPos = { x: this.player.x, y: this.player.y };
                        this.autoHuntStationaryAttackCount = 0;
                    }

                    break;
                }
            }

            if (skillUsed) return;

            // Move Logic using Pathfinding
            if (dist > 1) {
                const path = window.MugRPG.PathfindingSystem.findPath(this.player.x, this.player.y, target.x, target.y, this.map);
                if (path && path.length > 0) {
                    const nextStep = path[0];
                    const dx = nextStep.x - this.player.x;
                    const dy = nextStep.y - this.player.y;

                    if (this.player.move(dx, dy, this.map)) {
                        this.updateDisplay();
                        this.updateSidebarUI();

                        // Reset Stationary Count on Move
                        this.autoHuntLastPos = { x: this.player.x, y: this.player.y };
                        this.autoHuntStationaryAttackCount = 0;
                    }
                }
            }
        }
    }

    window.MugRPG.GameScene = GameScene;
})();
