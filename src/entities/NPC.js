(function () {
    class NPC {
        constructor(x, y, name, type, dialogs, config = {}) {
            this.x = x;
            this.y = y;
            this.name = name;
            this.type = type; // Restored missing line
            this.dialogs = dialogs || ["Hello adventurer!"];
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
                default:
                    this.char = '@';
                    this.color = this.config.color || '#ccc';
            }
        }

        interact(player, scene) {
            console.log(`Interacting with ${this.name} (${this.type})`);

            if (this.type === 'merchant') {
                this.handleMerchant(player, scene);
            } else if (this.type === 'quest') {
                this.handleQuest(player, scene);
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
            // Top Level Menu
            scene.showDialogue(`${this.name}: "어서오세요! 무엇을 하시겠습니까?"`, [
                {
                    label: "구매하기",
                    action: () => this.showBuyMenu(player, scene)
                },
                {
                    label: "판매하기",
                    action: () => this.showSellMenu(player, scene)
                },
                { label: "떠나기", action: () => scene.closeDialogue() }
            ]);
        }

        showBuyMenu(player, scene) {
            const items = [
                window.MugRPG.Data.Items.Potion,
                window.MugRPG.Data.Items.WoodenSword,
                window.MugRPG.Data.Items.Sword,
                window.MugRPG.Data.Items.Shield,
                window.MugRPG.Data.Items.LeatherArmor,
                window.MugRPG.Data.Items.ManaRing
            ];

            const options = items.filter(i => i).map(item => {
                return {
                    label: `구매: ${item.name} (${item.value}G)`,
                    action: () => {
                        if (player.gold >= item.value) {
                            player.gold -= item.value;
                            const newItem = window.MugRPG.ItemSystem.createItem(item.id);

                            if (newItem.uid) {
                                player.inventory.push(newItem);
                                scene.log(`${item.name} 구매 완료! (옵션 생성됨)`);
                            } else {
                                const slot = player.inventory.find(s => s.id === item.id && !s.uid);
                                if (slot) slot.count++;
                                else player.inventory.push({ id: item.id, count: 1 });
                                scene.log(`${item.name} 구매 완료!`);
                            }

                            window.MugRPG.QuestSystem.checkProgress(player, item.id, 'collect');
                            scene.updateSidebarUI();
                            // Stay in buy menu
                        } else {
                            scene.log("골드가 부족합니다.");
                        }
                    }
                };
            });
            options.push({ label: "뒤로가기", action: () => this.handleMerchant(player, scene) });
            scene.showDialogue(`${this.name}: "물건을 보고 가세요."`, options);
        }

        showSellMenu(player, scene) {
            if (!player.inventory || player.inventory.length === 0) {
                scene.showDialogue(`${this.name}: "판매할 물건이 없으시군요."`, [
                    { label: "뒤로가기", action: () => this.handleMerchant(player, scene) }
                ]);
                return;
            }

            const options = player.inventory.map(slot => {
                let item = slot;
                // Hydrate if stack
                if (!item.uid) {
                    const base = window.MugRPG.ItemSystem.get(item.id);
                    if (base) item = { ...base, ...slot }; // Keep count
                }

                // Sell Price = Value / 3
                const sellPrice = Math.floor((item.value || 10) / 3);
                const countStr = item.count ? ` x${item.count}` : ``;

                return {
                    label: `판매: ${item.name}${countStr} (${sellPrice}G)`,
                    action: () => {
                        // Sell Logic
                        player.gold += sellPrice;
                        scene.log(`${item.name} 판매됨. (+${sellPrice}G)`);

                        // Remove item
                        if (slot.uid) {
                            player.inventory = player.inventory.filter(i => i !== slot);
                        } else {
                            slot.count--;
                            if (slot.count <= 0) player.inventory = player.inventory.filter(i => i !== slot);
                        }

                        scene.updateSidebarUI();
                        // Refresh Sell Menu
                        this.showSellMenu(player, scene);
                    }
                };
            });

            options.push({ label: "뒤로가기", action: () => this.handleMerchant(player, scene) });
            scene.showDialogue(`${this.name}: "무엇을 파시겠습니까? (가격의 1/3)"`, options);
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
                const targetName = activeQuest.type === 'collect' ? window.MugRPG.ItemSystem.get(activeQuest.target).name : activeQuest.target;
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

                const targetName = q.type === 'collect' ? window.MugRPG.ItemSystem.get(q.target).name : q.target;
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
