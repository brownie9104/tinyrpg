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

            // UI Cache
            this.ui = {};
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
                if (event.key === "Escape") {
                    this.closeDialogue();
                }
                event.preventDefault();
                event.stopPropagation();
            }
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

                if (this.ui.invModal) this.ui.invModal.classList.add("hidden");
                if (this.ui.questModal) this.ui.questModal.classList.add("hidden");
                if (this.ui.itemDetailModal) this.ui.itemDetailModal.classList.add("hidden");
                if (this.ui.statsModal) this.ui.statsModal.classList.add("hidden");
                if (this.ui.skillModal) this.ui.skillModal.classList.add("hidden");

                this.updateDisplay();
                return;
            }

            if (this.isDialogueOpen || this.isItemDetailOpen) {
                return;
            }

            // Global Toggles
            const key = event.key.toLowerCase();
            if (key === 'i') { this.toggleInventory(); return; }
            if (key === 'j') { this.toggleQuestLog(); return; }
            if (key === 'k') { this.toggleSkillUI(); return; }
            if (key === 'u') { this.toggleStatsUI(); return; }

            if (this.isSkillUIOpen) {
                this.handleSkillUIInput(event);
                return;
            }

            if (this.isInventoryOpen || this.isQuestLogOpen || this.isStatsUIOpen) return;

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

            if (dx !== 0 || dy !== 0) {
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
                    this.log(`${monster.name} is in the way.`);
                    return;
                }

                // 3. Check Dungeon Entrance / Exit
                const tile = this.map.getTile(newX, newY);
                if (tile) {
                    if (tile.isEntrance) {
                        this.enterDungeon();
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
                    if (window.MugRPG.ItemSystem.use(item, this.player)) {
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
                    if (window.MugRPG.ItemSystem.equip(item, this.player)) {
                        if (item.uid) this.player.inventory = this.player.inventory.filter(i => i.uid !== item.uid);
                        else {
                            const slot = this.player.inventory.find(i => i.id === item.id && !i.uid);
                            if (slot) {
                                slot.count--;
                                if (slot.count <= 0) this.player.inventory = this.player.inventory.filter(i => i !== slot);
                            }
                        }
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
                if (invModal) invModal.classList.remove("hidden");
                this.renderInventoryModal();
            } else {
                if (invModal) invModal.classList.add("hidden");
            }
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
                <h2>임무 목록 (Quest List)</h2>
                <ul class="quest-list-full"></ul>
                <div style="margin-top:20px; text-align:right;">
                    <button id="close-quest-btn">닫기 (J)</button>
                </div>
            `;

            document.getElementById("close-quest-btn").onclick = () => this.toggleQuestLog();

            const list = container.querySelector(".quest-list-full");
            if (this.player.quests && this.player.quests.length > 0) {
                this.player.quests.forEach(q => {
                    const li = document.createElement("li");
                    li.className = "quest-item";
                    const status = q.completed ? '<span style="color:#4f4">[완료]</span>' : '<span style="color:#ea4">[진행 중]</span>';
                    li.innerHTML = `
                        <div class="quest-header">
                            <span class="quest-title">${q.name}</span>
                            ${status}
                        </div>
                        <div class="quest-body">
                            목표: ${(q.type === 'collect' ? window.MugRPG.ItemSystem.get(q.target).name : q.target)} ${q.count}${q.type === 'collect' ? '개 수집' : '마리 처치'}<br>
                            진행: ${q.progress || 0} / ${q.count}
                        </div>
                    `;
                    list.appendChild(li);
                });
            } else {
                list.innerHTML = "<li style='padding:20px; color:#888;'>진행 중인 임무가 없습니다.</li>";
            }
        }

        renderInventoryModal() {
            const container = document.getElementById("inv-modal-content");
            if (!container || !this.player) return;

            container.innerHTML = `
                <div class="inv-split">
                    <div class="inv-left" id="inv-equip-list">
                        <h2>장착 장비 (클릭하여 해제)</h2>
                         <div class="equip-slot ${this.player.equipment.weapon ? 'active' : ''}" data-slot="weapon">무기: ${this.player.equipment.weapon ? this.player.equipment.weapon.name : '없음'}</div>
                         <div class="equip-slot ${this.player.equipment.shield ? 'active' : ''}" data-slot="shield">방패: ${this.player.equipment.shield ? this.player.equipment.shield.name : '없음'}</div>
                         <div class="equip-slot ${this.player.equipment.armor ? 'active' : ''}" data-slot="armor">갑옷: ${this.player.equipment.armor ? this.player.equipment.armor.name : '없음'}</div>
                         <div class="equip-slot ${this.player.equipment.shoes ? 'active' : ''}" data-slot="shoes">신발: ${this.player.equipment.shoes ? this.player.equipment.shoes.name : '없음'}</div>
                         <div class="equip-slot ${this.player.equipment.gloves ? 'active' : ''}" data-slot="gloves">장갑: ${this.player.equipment.gloves ? this.player.equipment.gloves.name : '없음'}</div>
                         <div class="equip-slot ${this.player.equipment.ring ? 'active' : ''}" data-slot="ring">반지: ${this.player.equipment.ring ? this.player.equipment.ring.name : '없음'}</div>
                    </div>
                    <div class="inv-right">
                        <h2>가방 (클릭하여 정보)</h2>
                        <ul class="inv-bag-list"></ul>
                    </div>
                </div>
                <div style="margin-top:20px; text-align:right;">
                    <button id="close-inv-btn">닫기 (I / ESC)</button>
                </div>
             `;

            document.getElementById("close-inv-btn").onclick = () => this.toggleInventory();

            const equipSlots = container.querySelectorAll(".equip-slot");
            equipSlots.forEach(slot => {
                slot.onclick = () => {
                    const slotName = slot.getAttribute("data-slot");
                    if (this.player.equipment[slotName]) {
                        window.MugRPG.ItemSystem.unequip(slotName, this.player);
                        this.log(`${slotName} 장비 해제됨.`);
                        this.updateSidebarUI();
                        this.renderInventoryModal();
                    } else {
                        this.log("장착된 장비가 없습니다.");
                    }
                };
            });

            const list = container.querySelector(".inv-bag-list");
            if (this.player.inventory) {
                this.player.inventory.forEach(invOne => {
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
                        const desc = displayItem.desc || displayItem.description || "";

                        li.innerHTML = `
                            <div class="item-name">${displayItem.name}${countStr}</div>
                            <div class="item-desc">${desc}</div>
                         `;
                        li.className = "inv-item";

                        li.onclick = () => {
                            this.showItemDetail(displayItem);
                        };
                        list.appendChild(li);
                    }
                });
            }
        }
        tryInteract() {
            // Check neighbors
            const neighbors = [
                { x: 0, y: -1 }, { x: 0, y: 1 }, { x: -1, y: 0 }, { x: 1, y: 0 }
            ];
            for (let offset of neighbors) {
                const nx = this.player.x + offset.x;
                const ny = this.player.y + offset.y;
                const npc = this.map.npcs.find(n => n.x === nx && n.y === ny);
                if (npc) {
                    npc.interact(this.player, this);
                    return true;
                }
                const tile = this.map.getTile(nx, ny);
                if (tile) {
                    if (tile.isEntrance) {
                        this.enterDungeon();
                        return true;
                    } else if (tile.isExit) {
                        this.exitDungeon();
                        return true;
                    }
                }
            }
            return false;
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
                    btn.className = "btn";
                    btn.innerText = opt.label;
                    btn.onclick = () => {
                        this.closeDialogue();
                        opt.action();
                    };
                    optDiv.appendChild(btn);
                });
            }
        }

        closeDialogue() {
            this.isDialogueOpen = false;
            const modal = document.getElementById("dialogue-modal");
            if (modal) {
                modal.classList.add("hidden");
                modal.style.display = "none";
            }
        }

        enterDungeon() {
            this.log("어둠 속으로 내려갑니다...");

            this.savedMap = this.map;
            this.savedPlayerPos = { x: this.player.x, y: this.player.y };

            this.map = new window.MugRPG.GameMap(this.viewportWidth * 2, this.viewportHeight * 2);
            const startPos = this.map.generateDungeon();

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
            if (!this.player || this.isDialogueOpen || this.isInventoryOpen || this.isQuestLogOpen) return;

            if (this.processAutoMove) this.processAutoMove(dt);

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
                    } else {
                        const isDead = hitMonster.takeDamage(p.damage);
                        this.addFloatingText(hitMonster.x, hitMonster.y, `${p.damage}`, '#fff');
                        if (this.vfx) this.vfx.playEffect('hit', hitMonster.x, hitMonster.y);
                        this.log(`${hitMonster.name}에게 ${p.damage}의 피해!`);

                        if (isDead) {
                            this.onMonsterDeath(hitMonster);
                            if (!hitMonster.respawnTime) this.map.removeMonster(hitMonster); // Only remove if no respawn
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
                    x: this.player.x,
                    y: this.player.y,
                    skillIndex: this.player.skillIndex,
                    gold: this.player.gold,
                    inventory: this.player.inventory,
                    quests: this.player.quests,
                    equipment: this.player.equipment,
                    skills: this.player.skills,
                    cooldowns: this.player.cooldowns
                },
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
            if (!this.display) return;
            const canvas = this.display.getContainer();
            const ctx = canvas.getContext('2d');
            const options = this.display.getOptions();
            const cellW = canvas.width / options.width;
            const cellH = canvas.height / options.height;

            const cx = this.player.x;
            const cy = this.player.y;
            const startX = cx - Math.floor(this.viewportWidth / 2);
            const startY = cy - Math.floor(this.viewportHeight / 2);

            ctx.save();
            ctx.font = `bold ${options.fontSize}px sans-serif`;
            this.floatingTexts.forEach(ft => {
                const relX = ft.x - startX;
                const relY = ft.y - startY;

                if (relX >= -1 && relX <= this.viewportWidth && relY >= -1 && relY <= this.viewportHeight) {
                    const drawX = relX * cellW + cellW / 2;
                    const drawY = relY * cellH + ft.offsetY + cellH / 2;

                    ctx.fillStyle = ft.color;
                    ctx.globalAlpha = Math.max(0, 1 - (ft.currentTime / ft.lifeTime));
                    ctx.fillText(ft.text, drawX, drawY);
                }
            });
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

            const innerWrapper = document.createElement("div");
            innerWrapper.style.cssText = "display:flex; flex-direction:column; width:fit-content; position:relative;";

            innerWrapper.appendChild(canvasContainer);
            innerWrapper.appendChild(logPanel);

            gameArea.appendChild(innerWrapper);
            uiLayer.appendChild(gameArea);

            // Dialogue Modal (Fixed Position, attached to uiLayer)
            const dM = document.createElement("div");
            dM.id = "dialogue-modal";
            dM.className = "modal hidden";
            dM.style.cssText = "position:fixed; top:0; left:0; width:100%; height:100%; max-width:none; transform:none; bottom:auto; padding-right:250px; box-sizing:border-box; background:rgba(0,0,0,0.4); display:none; justify-content:center; align-items:center; z-index:1000; pointer-events:auto;";
            dM.innerHTML = `
                 <div class="modal-content" style="background:rgba(10, 10, 15, 0.95); padding:20px; border:1px solid #777; border-radius:8px; display:flex; flex-direction:column; align-items:center; text-align:center; min-width:300px;">
                    <p id="dialogue-text" style="margin-bottom:15px; word-break:keep-all; line-height:1.5; color:#fff; font-size:1.1em;"></p>
                    <div id="dialogue-options" class="options" style="display:flex; justify-content:center; gap:10px; flex-wrap:wrap;"></div>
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
                <div style="margin-top:10px; border-bottom:1px solid #666; font-size:1em; color:#ddd; padding-bottom:2px;">Skills</div>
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
                fontSize: 13,
                fontFamily: "'Outfit', monospace",
                bg: "#050505"
            });
            const container = document.getElementById("game-canvas-container") || document.getElementById("game-container");
            container.appendChild(this.display.getContainer());

            this.map = new window.MugRPG.GameMap(200, 200);

            if (this.initData && this.initData.player) {
                const saved = this.initData.player;
                this.player = new window.MugRPG.Player(saved.x, saved.y, saved.name, saved.class);
                this.player.level = saved.level;
                this.player.currentExp = saved.currentExp;
                this.player.maxExp = saved.maxExp;
                this.player.stats.hp = saved.hp;
                this.player.stats.maxHp = saved.maxHp;
                this.player.stats.mp = saved.mp;
                this.player.stats.maxMp = saved.maxMp;
                this.player.skills = saved.skills || [0, 4];
                this.player.cooldowns = saved.cooldowns || {};
                this.player.gold = saved.gold || 0;
                this.player.inventory = saved.inventory || [];
                this.player.quests = saved.quests || [];
                this.player.equipment = saved.equipment || {};

                this.log(`Welcome back, ${this.player.name} !`);
            } else {
                const startPos = this.map.getRandomFloorPosition();
                const name = (this.initData && this.initData.name) ? this.initData.name : "Hero";
                const raceName = (this.initData && this.initData.race) ? this.initData.race.name : "Human";

                this.player = new window.MugRPG.Player(startPos.x, startPos.y, name, raceName);
            }
        }

        updateDisplay() {
            if (!this.display) return;
            this.display.clear();

            const cx = this.player.x;
            const cy = this.player.y;
            const startX = cx - Math.floor(this.viewportWidth / 2);
            const startY = cy - Math.floor(this.viewportHeight / 2);

            for (let y = 0; y < this.viewportHeight; y++) {
                for (let x = 0; x < this.viewportWidth; x++) {
                    const mapX = startX + x;
                    const mapY = startY + y;

                    if (mapX >= 0 && mapX < this.map.width && mapY >= 0 && mapY < this.map.height) {
                        const vfxColor = this.vfx ? this.vfx.getColorAt(mapX, mapY) : null;
                        const bg = vfxColor || "black";

                        const tile = this.map.getTile(mapX, mapY);
                        if (tile) {
                            this.display.draw(x, y, tile.char, tile.color, bg);
                        }

                        // Projectiles (small N, linear is ok)
                        const proj = this.projectiles.find(p => p.x === mapX && p.y === mapY);
                        if (proj) {
                            this.display.draw(x, y, proj.char, proj.color, bg);
                        }

                        // NPCs
                        if (this.map.npcs) {
                            const npc = this.map.npcs.find(n => n.x === mapX && n.y === mapY);
                            if (npc) {
                                this.display.draw(x, y, npc.char, npc.color, bg);
                            }
                        }

                        // Render Monster (Optimized: O(1) lookup)
                        const monster = this.map.getMonsterAt(mapX, mapY);
                        if (monster && !monster.isDead) {
                            const charColor = monster.flashTimer > 0 ? '#FFFFFF' : monster.color;
                            this.display.draw(x, y, monster.char, charColor, bg);
                        }

                        if (mapX === this.player.x && mapY === this.player.y) {
                            this.display.draw(x, y, this.player.char, this.player.color, bg);
                        }
                    }
                }
            }
        }

        onMonsterDeath(monster) {
            this.log(`${monster.name} 처치!`);

            const exp = monster.maxHp * 2;
            const gold = Math.floor(monster.maxHp * 0.5) + 10;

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
                            if (newItem.uid) { // Equipment
                                this.player.inventory.push(newItem);
                            } else { // Stackable
                                const slot = this.player.inventory.find(s => s.id === l.id && !s.uid);
                                if (slot) slot.count++;
                                else this.player.inventory.push({ id: l.id, count: 1 });
                            }
                            this.log(`[${newItem.name}] 획득!`);
                            window.MugRPG.QuestSystem.checkProgress(this.player, l.id, 'collect');
                        }
                    }
                });
            }

            window.MugRPG.QuestSystem.checkProgress(this.player, monster.name);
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

        renderSkillModal() {
            const content = document.getElementById("skill-modal-content");
            if (!content) return;

            const classSkills = window.MugRPG.Data.ClassSkills[this.player.class] || [];

            let html = `<h2 style="border-bottom:1px solid #555; padding-bottom:10px;">Skill Management (${this.player.class})</h2>`;
            html += `<div style="display:flex; height:80%; gap:20px; marginTop:20px;">`;

            // Left: List
            html += `<div style="flex:1; border-right:1px solid #444; padding-right:10px;">`;
            html += `<ul style="list-style:none; padding:0;">`;

            classSkills.forEach((s, i) => {
                const skill = window.MugRPG.SkillSystem.getSkill(s.id);
                const isUnlocked = this.player.level >= s.level;
                const isSelected = i === this.skillUISelection;
                const isLearned = this.player.learnedSkills.has(s.id);

                let color = isLearned ? '#afa' : (isUnlocked ? '#ff0' : '#666');
                let bg = isSelected ? 'rgba(255,255,255,0.1)' : 'transparent';
                let border = isSelected ? '1px solid #777' : '1px solid transparent';
                let status = isLearned ? "Learned" : (isUnlocked ? "Available" : `Locked (Lv.${s.level})`);

                html += `<li style="padding:5px; background:${bg}; border:${border}; color:${color}; margin-bottom:5px;">
                            ${skill.name} <span style="font-size:0.8em; color:#888;">- ${status}</span>
                         </li>`;
            });
            html += `</ul></div>`;

            // Right: Detail & Assignment
            const selectedDef = classSkills[this.skillUISelection];
            if (selectedDef) {
                const skill = window.MugRPG.SkillSystem.getSkill(selectedDef.id);
                const isLearned = this.player.learnedSkills.has(selectedDef.id);
                const assignedSlot = this.player.skills.indexOf(selectedDef.id);
                const assignedKey = assignedSlot !== -1 ? ['Q', 'W', 'E', 'R'][assignedSlot] : "None";

                html += `<div style="flex:1; padding-left:10px;">
                            <h3 style="color:#eeb;">${skill.name}</h3>
                            <p>Type: ${skill.type}</p>
                            <p>Damage: ${skill.damage}</p>
                            <p>Cooldown: ${(skill.cooldown / 1000).toFixed(1)}s</p>
                            <hr style="border:0; border-top:1px solid #444; margin:10px 0;">
                            <p>Status: ${isLearned ? "<span style='color:#afa'>Learned</span>" : "<span style='color:#faa'>Not Learned</span>"}</p>
                            <p>Current Hotkey: <span style="color:#fff; font-weight:bold;">${assignedKey}</span></p>
                            <div style="margin-top:20px; padding:10px; background:#222; border:1px solid #444; font-size:0.9em; color:#ccc;">
                                Press <b style="color:#fff">[Q, W, E, R]</b> to assign to hotkey.<br>
                                Use usage keys to cast.<br>
                            </div>
                          </div>`;
            }

            html += `</div>`;
            html += `<div style="margin-top:auto; padding-top:10px; border-top:1px solid #444;">Press [K] or [ESC] to close.</div>`;

            content.innerHTML = html;
        }

        handleSkillUIInput(event) {
            if (event.key === "Escape" || event.key.toLowerCase() === 'k') {
                this.toggleSkillUI();
                return;
            }

            const classSkills = window.MugRPG.Data.ClassSkills[this.player.class] || [];

            if (event.key === 'ArrowUp') {
                this.skillUISelection--;
                if (this.skillUISelection < 0) this.skillUISelection = classSkills.length - 1;
                this.renderSkillModal();
            } else if (event.key === 'ArrowDown') {
                this.skillUISelection++;
                if (this.skillUISelection >= classSkills.length) this.skillUISelection = 0;
                this.renderSkillModal();
            }

            const keyMap = { 'q': 0, 'w': 1, 'e': 2, 'r': 3 };
            const lowerKey = event.key.toLowerCase();
            if (keyMap[lowerKey] !== undefined) {
                const skillDef = classSkills[this.skillUISelection];
                if (!skillDef) return;

                if (this.player.level < skillDef.level) return;

                const existingIndex = this.player.skills.indexOf(skillDef.id);
                if (existingIndex !== -1 && existingIndex !== keyMap[lowerKey]) {
                    this.player.skills[existingIndex] = null;
                }

                this.player.skills[keyMap[lowerKey]] = skillDef.id;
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

            if (this.isDialogueOpen || this.isInventoryOpen || this.isQuestLogOpen || this.isStatsUIOpen || this.isSkillUIOpen || isItemModalOpen) {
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
            const monster = this.map.getMonsterAt(newX, newY);
            if (monster && !monster.isDead) {
                this.log("몬스터가 길을 막고 있습니다.");
                this.stopAutoMove();
                return;
            }

            const npc = this.map.npcs.find(n => n.x === newX && n.y === newY);
            if (npc) {
                this.stopAutoMove();
                npc.interact(this.player, this);
                return;
            }

            if (!this.map.isPassable(newX, newY)) {
                this.stopAutoMove();
                return;
            }

            this.player.move(dx, dy, this.map);
            this.currentPath.shift();
        }
    }

    window.MugRPG.GameScene = GameScene;
})();
