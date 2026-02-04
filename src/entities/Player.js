(function () {
    class Player {
        constructor(x, y, name, playerClass) {
            this.x = x;
            this.y = y;
            this.name = name || "Hero";
            this.class = playerClass || "Adventurer";
            this.subclass = null; // New Subclass field
            this.char = '@';
            this.color = '#ff0';
            this.stats = {
                hp: 100, maxHp: 100,
                mp: 50, maxMp: 50,
                str: 10, dex: 10, wis: 10
            };

            this.skills = [null, null, null, null]; // Equipped Skills (Q, W, E, R)
            this.learnedSkills = new Set(); // Permanent Unlocks
            this.cooldowns = {}; // Map skillId -> timestamp available
            this.level = 1;
            this.currentExp = 0;
            this.maxExp = 100;
            this.facing = { x: 0, y: 1 }; // Default facing down
            this.tempDamageBonus = 0; // For buffs like Blood Explosion

            // Economy & Quests
            this.gold = 100; // Start with some gold
            this.inventory = [{ id: 'potion', count: 3 }]; // Start with potions
            this.quests = []; // Active quests
            this.lastKilledMonster = null; // Track last killed for Revive skill

            // Story
            this.storyStep = 1;
            this.storyProgress = 0;

            // Equipment
            this.equipment = {
                weapon: null,
                shield: null,
                armor: null,
                shoes: null,
                gloves: null,
                ring: null
            };

            // Init Skills
            this.learnClassSkills();
            // Auto-equip first learned skill to Q
            if (this.learnedSkills.size > 0 && !this.skills[0]) {
                const first = Array.from(this.learnedSkills)[0];
                this.skills[0] = first;
            }
        }

        addItem(item) {
            if (!item) return;
            if (item.uid) {
                // Unique Item (Equipment)
                this.inventory.push(item);
            } else {
                // Stackable Item
                const existing = this.inventory.find(i => i.id === item.id && !i.uid);
                if (existing) {
                    existing.count += (item.count || 1);
                } else {
                    this.inventory.push(item);
                }
            }
        }

        learnClassSkills() {
            if (!window.MugRPG.Data.ClassSkills) return;
            const classSkills = window.MugRPG.Data.ClassSkills[this.class];
            if (!classSkills) return;

            classSkills.forEach(s => {
                if (this.level >= s.level) {
                    this.learnedSkills.add(s.id);
                }
            });
        }

        getDerivedStats() {
            // Base Stats
            let { str, dex, wis } = this.stats;
            // Add Equipment Bonus (simple sum for now if we add stats to items later)
            // For now, items have fixed values in ItemSystem, but we'll assume item object has them if we refactor.
            // Let's iterate equipment slots
            Object.values(this.equipment).forEach(item => {
                if (item && item.stats) {
                    if (item.stats.str) str += item.stats.str;
                    if (item.stats.dex) dex += item.stats.dex;
                    if (item.stats.wis) wis += item.stats.wis;
                }
            });

            // Rules from GameSetting
            const S = window.MugRPG.Settings ? window.MugRPG.Settings.StatScalings : {
                Str: { Atk: 2, MaxHp: 2 }, Dex: { Atk: 2, Crit: 0.03 }, Wis: { Atk: 3, Cdr: 0.02 }
            };
            const L = window.MugRPG.Settings ? window.MugRPG.Settings.LevelScaling : { MaxHp: 2, Atk: 1, Def: 1 };

            const levelBonusHp = (this.level - 1) * L.MaxHp;
            const levelBonusAtk = (this.level - 1) * L.Atk;
            const levelBonusDef = (this.level - 1) * L.Def;

            // Derived
            // Note: We use base 100 + stats. If GameSetting changes, dynamic calculation follows.
            // But maxHp in this.stats might be 'current max'. 
            // For now, let's keep the logic compatible with existing "100 + ..." structure but use multipliers.
            const maxHp = 100 + (str * S.Str.MaxHp) + levelBonusHp;

            let atk = (str * S.Str.Atk) + (dex * S.Dex.Atk) + (wis * S.Wis.Atk) + levelBonusAtk + (this.tempDamageBonus || 0);
            let def = levelBonusDef;
            let crit = dex * S.Dex.Crit * 100; // % represented as whole number or fraction? Original said "dex * 3" -> 30 for 10 dex? No.
            // Original: "dex * 3". If dex=10, crit=30. Probably 30%? Or 3% per point?
            // "DEX: 1 -> +3% Crit". So 10 DEX = 30%.
            // My setting says 0.03. So 10 * 0.03 = 0.3.
            // I should stick to original scale if it expects integer %, or update usage.
            // Usage in GameScene? let's Assume it expects integer % based on "dex * 3".
            // So if setting is 0.03, result should be * 100? Or just change setting to 3? 
            // Let's use setting values as "Per Point Value".
            // If setting says 0.03, code should probably be: dex * (S.Dex.Crit * 100).
            // OR change setting to 3. Let's change code to handle the setting as "Value".
            // If default was 3, let's assume setting is 3.

            // Wait, setting I wrote: Dex: { Atk: 2, Crit: 0.03 }. 
            // 3% is 0.03.
            // If original was `dex * 3`, it implies 1 Dex = 3 (Percent?).
            // Let's check usage of critChance.
            // I will assume `crit` here is in %.

            crit = dex * (S.Dex.Crit * 100);
            let cdr = wis * (S.Wis.Cdr * 100);

            // Add Item Stats (Fixed values from items)
            Object.values(this.equipment).forEach(item => {
                if (item) {
                    if (item.atk) atk += item.atk;
                    if (item.def) def += item.def;
                    if (item.mpBonus) { /* MP handled separately */ }
                    // Random stats on items would be here too
                    if (item.stats) {
                        if (item.stats.atk) atk += item.stats.atk;
                        if (item.stats.def) def += item.stats.def;
                    }
                }
            });

            // Cap CDR? e.g. 50%
            if (cdr > 50) cdr = 50;

            return { maxHp, atk, def, crit, cdr };
        }

        gainExp(amount) {
            this.currentExp += amount;
            if (this.currentExp >= this.maxExp) {
                this.levelUp();
            }
        }

        levelUp() {
            this.currentExp -= this.maxExp; // Carry over
            this.level++;
            // Steeper XP Curve: 50 * L^2 + 100
            // Lv1->2: 150
            // Lv2->3: 300
            // Lv3->4: 550
            this.maxExp = 50 * (this.level * this.level) + 100;

            // Stat Increase
            this.stats.maxHp += 20;
            this.stats.maxMp += 10;
            // Full Heal
            this.stats.hp = this.stats.maxHp;
            this.stats.mp = this.stats.maxMp;

            // Trigger Save
            if (window.Game && window.Game.sceneManager && window.Game.sceneManager.currentScene) {
                if (window.Game.sceneManager.currentScene.saveGame) {
                    window.Game.sceneManager.currentScene.saveGame();
                    window.Game.sceneManager.currentScene.log(`Level Up! You are now level ${this.level}. Game Saved.`);
                }
            }

            // Check for new skills
            const prevCount = this.learnedSkills.size;
            this.learnClassSkills();
            if (this.subclass) this.learnSubclassSkills();
            if (this.learnedSkills.size > prevCount) {
                if (window.Game && window.Game.sceneManager && window.Game.sceneManager.currentScene) {
                    window.Game.sceneManager.currentScene.log(`New Skill Unlocked! Press K to view.`);
                }
            }
        }

        setSubclass(subclassId) {
            this.subclass = subclassId;
            this.learnSubclassSkills();
        }

        learnSubclassSkills() {
            if (!window.MugRPG.Data.ClassSkills || !this.subclass) return;
            const skills = window.MugRPG.Data.ClassSkills[this.subclass];
            if (!skills) return;

            skills.forEach(s => {
                if (this.level >= s.level) {
                    this.learnedSkills.add(s.id);
                    // Auto equip if empty slot
                    for (let i = 0; i < 4; i++) {
                        if (!this.skills[i]) {
                            this.skills[i] = s.id;
                            break;
                        }
                    }
                }
            });
        }

        move(dx, dy, map) {
            // Update facing
            if (dx > 0) this.facing = { x: 1, y: 0 };
            else if (dx < 0) this.facing = { x: -1, y: 0 };
            else if (dy > 0) this.facing = { x: 0, y: 1 };
            else if (dy < 0) this.facing = { x: 0, y: -1 };

            const newX = this.x + dx;
            const newY = this.y + dy;

            if (map.isPassable(newX, newY)) {
                this.x = newX;
                this.y = newY;
                return true;
            }
            return false;
        }
        takeDamage(amount) {
            // Apply Defense?
            const stats = this.getDerivedStats();
            const damage = Math.max(1, amount - Math.floor(stats.def / 2)); // Simple defense formula
            this.stats.hp -= damage;
            if (this.stats.hp < 0) this.stats.hp = 0;
            return damage;
        }
    }

    window.MugRPG.Player = Player;
})();
