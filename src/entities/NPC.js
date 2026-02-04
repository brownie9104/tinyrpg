(function () {
    class NPC {
        constructor(id, x, y, name, type, dialogs, config = {}) {
            this.id = id;
            this.x = x;
            this.y = y;
            this.name = name;
            this.type = type; // Restored missing line
            this.dialogs = dialogs || ["안녕하세요 모험가님!"];
            this.config = config; // { questType: 'kill'|'collect', color: '#hex' }

            // Failsafe: Ensure critical NPCs have config
            if (this.name === "Slime Researcher" && !this.config.questType) {
                this.config.questType = 'collect';
                this.config.color = '#4ee';
            } else if (this.name === "Village Elder" && !this.config.questType) {
                this.config.questType = 'kill';
                this.config.color = '#f4e';
            }

            // Visuals
            this.color = this.config.color || config.color || '#fff';
            this.char = 'V';

            this.initVisuals();
        }

        initVisuals() {
            // Random Palette
            const palette = ['#e44', '#4e4', '#44e', '#ee4', '#e4e', '#4ee', '#f88', '#8f8', '#88f'];
            const randomColor = palette[Math.floor(Math.random() * palette.length)];

            this.char = '?'; // Default
            this.color = '#fff';

            switch (this.type) {
                case 'villager':
                    this.char = 'V';
                    this.color = this.config.color || randomColor;
                    break;
                case 'merchant':
                    this.char = 'M';
                    this.color = this.config.color || '#ea4'; // Gold fixed for merchant? Or random? Let's use Gold.
                    break;
                case 'quest':
                    this.char = '!'; // Changed from 'K' to '!' for better visibility as Quest NPC
                    this.color = this.config.color || '#f4e';
                    // ... check config
                    if (!this.config.color) this.color = randomColor;
                    break;
                case 'instructor':
                    this.char = 'B';
                    this.color = '#ee5';
                    break;
                case 'healer': // Added Healer case
                    this.char = 'H';
                    this.color = '#f8f';
                    break;
                case 'mainStory':
                    this.char = 'Y';
                    this.color = '#ffcc00'; // Gold/Yellow
                    break;
                default:
                    this.char = '@';
                    this.color = this.config.color || '#ccc';
            }
            if (!this.char) this.char = '?';
        }

        interact(player, scene) {
            // Prevent interaction if auto-moving
            if (scene.currentPath && scene.currentPath.length > 0) return;

            console.log(`Interacting with ${this.name} (${this.type})`);

            if (this.type === 'merchant') {
                this.handleMerchant(player, scene);
            } else if (this.type === 'quest') {
                this.handleQuest(player, scene);
            } else if (this.type === 'instructor') {
                this.handleInstructor(player, scene);
            } else if (this.type === 'mainStory') {
                const step = window.MugRPG.StorySystem ? window.MugRPG.StorySystem.getCurrentStep(player) : null;

                // 1. Try to Trigger Story Dialogue directly here (Backup for GameScene logic)
                if (step && step.trigger === 'talk_npc' && step.target === (this.id || this.type)) {
                    if (step.startDialogue && step.startDialogue.length > 0) {
                        scene.showDialogueSequence(step.startDialogue, () => {
                            window.MugRPG.StorySystem.checkProgress(player, { type: 'talk_npc', target: this.id || this.type });
                        });
                        return;
                    }
                }

                // 2. Fallback / Status Info
                let msg = "...";
                if (step) {
                    msg = `현재 목표: ${step.description}`;


                    if (step.trigger === 'kill_monster') {
                        msg += ` (진행도: ${player.storyProgress || 0}/${step.count})`;
                    }
                }

                scene.showDialogue(`${this.name}: "${msg}"`, [
                    { label: "알겠습니다", action: () => scene.closeDialogue() }
                ]);
            } else if (this.type === 'healer') {
                this.handleHealer(player, scene);
            } else {
                this.handleVillager(player, scene);
            }
        }

        handleHealer(player, scene) {
            scene.showDialogue(`${this.name}: "치료가 필요하신가요? (HP/MP 완전 회복)"`, [
                {
                    label: "치료해주세요",
                    action: () => {
                        player.stats.hp = player.stats.maxHp;
                        player.stats.mp = player.stats.maxMp;
                        if (scene.vfx) scene.vfx.playEffect('heal', player.x, player.y);
                        scene.log("체력과 마력이 모두 회복되었습니다.");
                        scene.updateSidebarUI();
                        scene.closeDialogue();
                    }
                },
                { label: "괜찮습니다", action: () => scene.closeDialogue() }
            ]);
        }

        handleVillager(player, scene) {
            scene.showDialogue(`${this.name}: "안녕하세요! 날씨가 좋네요."`, [
                { label: "안녕히 가세요", action: () => scene.closeDialogue() }
            ]);
        }

        handleMerchant(player, scene) {
            // Determine Shop Items based on Town
            if (!this.shopItems) {
                let shopTypes = ['general_store', 'weapon_store']; // Default

                // Find current town
                if (scene && scene.map && scene.map.towns) {
                    // Find town this NPC is in (simple distance check or if we stored townId on NPC)
                    // We can check which town is closest
                    let closestTown = null;
                    let minD = 9999;
                    for (let tid in scene.map.towns) {
                        const t = scene.map.towns[tid];
                        const d = Math.sqrt((this.x - t.x) ** 2 + (this.y - t.y) ** 2);
                        if (d < t.radius + 5) {
                            if (d < minD) {
                                minD = d;
                                closestTown = window.MugRPG.Data.Towns[tid];
                            }
                        }
                    }
                    if (closestTown && closestTown.shops) {
                        shopTypes = closestTown.shops;
                    }
                }

                // Collect unique items from shop types
                const itemsSet = new Set();
                shopTypes.forEach(type => {
                    const shopList = window.MugRPG.Data.ShopLists ? window.MugRPG.Data.ShopLists[type] : null;
                    if (shopList) {
                        shopList.forEach(id => itemsSet.add(id));
                    }
                    // Fallback for defaults if ShopLists not defined (temporary compatibility)
                    if (!window.MugRPG.Data.ShopLists) {
                        if (type === 'general_store') {
                            itemsSet.add('Potion'); itemsSet.add('RecallScroll');
                        }
                        if (type === 'weapon_store') {
                            itemsSet.add('WoodenSword'); itemsSet.add('Sword'); itemsSet.add('Shield'); itemsSet.add('LeatherArmor');
                        }
                    }
                });

                // Convert IDs to Item Objects
                this.shopItems = Array.from(itemsSet).map(id => window.MugRPG.Data.Items[id]).filter(i => i);

                // Fallback if empty (shouldn't happen if setup correct)
                if (this.shopItems.length === 0) {
                    this.shopItems = [window.MugRPG.Data.Items.Potion];
                }
            }

            // Open New UI
            scene.toggleMerchantUI(this);
        }

        handleQuest(player, scene) {
            // Filter quests specific to THIS NPC
            const activeQuest = player.quests.find(q => !q.completed && q.provider === this.name);
            const completedQuest = player.quests.find(q => q.completed && q.provider === this.name);

            // Priority 1: Reward Completed Quest
            if (completedQuest) {
                scene.showDialogue(`${this.name}: "오! 의뢰를 완수했군. 여기 보상일세."`, [
                    {
                        label: "보상 받기",
                        action: () => {
                            // Give Reward
                            const reward = completedQuest.reward;
                            if (reward.gold) player.gold += reward.gold;
                            if (reward.exp) {
                                player.gainExp(reward.exp, scene);
                                scene.log(`경험치 ${reward.exp} 획득!`);
                            }
                            if (reward.item) {
                                let item = window.MugRPG.ItemSystem.createItem(reward.item);
                                if (item) {
                                    player.inventory.push(item);
                                    scene.log(`${item.name} 획득!`);
                                }
                            }

                            // Remove quest
                            player.quests = player.quests.filter(q => q !== completedQuest);

                            scene.log(`퀘스트 완료: ${completedQuest.name}`);
                            scene.closeDialogue();
                            scene.updateSidebarUI();
                        }
                    }
                ]);
            }
            // Priority 2: Check Active Quest Status
            else if (activeQuest) {
                let targetName = activeQuest.type === 'collect' ? window.MugRPG.ItemSystem.get(activeQuest.target).name : activeQuest.target;

                // Fix: Resolve Monster Name if it's a kill quest and target is an ID
                if (activeQuest.type !== 'collect') {
                    const monster = window.MugRPG.Data.Monsters[activeQuest.target];
                    if (monster) targetName = monster.name;
                }

                scene.showDialogue(`${this.name}: "아직 진행 중인가? ${targetName} 부탁하네."\n(진행도: ${activeQuest.progress}/${activeQuest.count})`, [
                    { label: "알겠습니다", action: () => scene.closeDialogue() },
                    {
                        label: "의뢰 포기",
                        action: () => {
                            player.quests = player.quests.filter(q => q !== activeQuest);
                            this.assignmentCount = Math.max(0, (this.assignmentCount || 0) - 1);
                            scene.log("퀘스트를 포기했습니다.");
                            scene.closeDialogue();
                            scene.updateSidebarUI();
                        }
                    }
                ]);
            } else {
                // Priority 3: Offer New Quest based on TYPE

                // Check Max Quests Limit
                const maxQuests = this.config.maxQuests || Infinity;
                if (this.assignmentCount >= maxQuests) {
                    scene.showDialogue(`${this.name}: "지금은 줄 수 있는 의뢰가 없네. (일일 할당량 초과)"`, [
                        { label: "알겠습니다", action: () => scene.closeDialogue() }
                    ]);
                    return;
                }

                let tier = 1;
                if (player.level >= 3) tier = 2;
                if (player.level >= 5) tier = 3;

                const requiredType = this.config.questType;

                // Config Constraints
                const minTier = this.config.minTier || 1;
                const maxTier = this.config.maxTier || 100;

                const allQuests = Object.values(window.MugRPG.Data.Quests);

                const available = allQuests.filter(q => {
                    // Check if player already has this EXACT quest (regardless of provider? or purely duplicate?)
                    // To prevent duplicate SAME quests
                    if (player.quests.some(pq => pq.id === q.id)) return false;

                    const qTier = q.tier || 1;
                    if (qTier > tier) return false;
                    if (qTier < minTier || qTier > maxTier) return false;

                    if (requiredType === 'collect') {
                        return q.type === 'collect';
                    } else if (requiredType === 'kill') {
                        return !q.type || q.type === 'kill';
                    }
                    return true;
                });

                if (available.length === 0) {
                    scene.showDialogue(`${this.name}: "지금은 줄 수 있는 의뢰가 없네."`, [
                        { label: "알겠습니다", action: () => scene.closeDialogue() }
                    ]);
                    return;
                }

                const baseQuest = available[Math.floor(Math.random() * available.length)];

                // Fallback
                let fallbackQuest = { id: 'custom', name: "사냥 의뢰", target: "Rabbit", count: 3, reward: { gold: 50, exp: 20 }, progress: 0 };
                const q = baseQuest ? JSON.parse(JSON.stringify(baseQuest)) : fallbackQuest;

                let targetName = q.type === 'collect' ? window.MugRPG.ItemSystem.get(q.target).name : q.target;

                // Fix: Resolve Monster Name if it's a kill quest and target is an ID
                if (q.type !== 'collect') {
                    const monster = window.MugRPG.Data.Monsters[q.target];
                    if (monster) targetName = monster.name;
                }
                const unit = q.type === 'collect' ? '개' : '마리';
                const action = q.type === 'collect' ? '구해' : '처치해';

                scene.showDialogue(`${this.name}: "일거리가 있는데... ${targetName} ${q.count}${unit} ${action} 줄 수 있나?"`, [
                    {
                        label: "의뢰 수락",
                        action: () => {
                            const newQuest = {
                                ...q,
                                progress: 0,
                                completed: false,
                                provider: this.name // IMPORTANT: Tag with Provider
                            };
                            player.quests.push(newQuest);
                            this.assignmentCount = (this.assignmentCount || 0) + 1;

                            scene.log(`퀘스트 수락됨: ${q.name} (의뢰인: ${this.name})`);
                            scene.closeDialogue();
                            scene.updateSidebarUI();
                        }
                    },
                    { label: "거절", action: () => scene.closeDialogue() }
                ]);
            }
        }

        handleInstructor(player, scene) {
            // Check Eligibility: Level 10+, No Subclass
            if (player.level >= 10 && !player.subclass) {
                scene.showDialogue(`${this.name}: "자네는 강해졌군. 이제 운명을 선택할 시간일세."`, [
                    {
                        label: "준비되었습니다.",
                        action: () => {
                            scene.closeDialogue();
                            scene.toggleJobSelection();
                        }
                    },
                    { label: "아직입니다.", action: () => scene.closeDialogue() }
                ]);
            } else if (player.subclass) {
                scene.showDialogue(`${this.name}: "자부심을 가지고 자네의 길을 걷게나... ${player.subclass}여."`, [
                    { label: "명심하겠습니다.", action: () => scene.closeDialogue() }
                ]);
            } else {
                scene.showDialogue(`${this.name}: "더 강해져서 돌아오게나 (레벨 10)."`, [
                    { label: "알겠습니다.", action: () => scene.closeDialogue() }
                ]);
            }
        }

        update(dt, map) {
            // Simple random movement
            if (Math.random() < 0.02) { // 2% chance per frame to try move
                const dx = Math.floor(Math.random() * 3) - 1;
                const dy = Math.floor(Math.random() * 3) - 1;
                if (dx !== 0 || dy !== 0) {
                    const nx = this.x + dx;
                    const ny = this.y + dy;

                    // Check bounds and blocking
                    // For town NPCs, maybe keep them near spawn? 
                    // Or just check if passable.
                    if (map.isPassable(nx, ny)) {
                        // Don't walk into other NPCs or Player?
                        // Ideally check that, but for now just map.
                        this.x = nx;
                        this.y = ny;
                    }
                }
            }
        }
    }

    window.MugRPG.NPC = NPC;
})();
