(function () {
    class NPC {
        constructor(x, y, name, type, dialogs, config = {}) {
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
                    this.char = 'K';
                    this.color = this.config.color || '#f4e'; // Pink/Purple default, or random?
                    // User requested specific colors for specific NPCs potentially, but random for generic.
                    // For Quest NPCs, let's stick to distinct colors or config.
                    if (!this.config.color) this.color = randomColor;
                    break;
                case 'instructor':
                    this.char = 'B';
                    this.color = '#ee5';
                    break;
                default:
                    this.char = '@';
                    this.color = this.config.color || '#ccc';
            }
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
            } else {
                this.handleVillager(player, scene);
            }
        }

        handleVillager(player, scene) {
            scene.showDialogue(`${this.name}: "안녕하세요! 날씨가 좋네요."`, [
                { label: "안녕히 가세요", action: () => scene.closeDialogue() }
            ]);
        }

        handleMerchant(player, scene) {
            // Define Shop Items if not already defined (or refreshed)
            if (!this.shopItems) {
                const items = [
                    window.MugRPG.Data.Items.Potion,
                    window.MugRPG.Data.Items.RecallScroll,
                    window.MugRPG.Data.Items.WoodenSword,
                    window.MugRPG.Data.Items.Sword,
                    window.MugRPG.Data.Items.Shield,
                    window.MugRPG.Data.Items.LeatherArmor,
                    window.MugRPG.Data.Items.ManaRing
                ];
                this.shopItems = items.filter(i => i);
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
            // Check Eligibility: Level 5+, No Subclass
            if (player.level >= 5 && !player.subclass) {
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
                scene.showDialogue(`${this.name}: "더 강해져서 돌아오게나 (레벨 5)."`, [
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
