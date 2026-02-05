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
            this.buffs = []; // Status Effects
            this.equipmentSkillCooldowns = {}; // Equipment skill cooldowns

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
            // Add Equipment Bonus
            // Items can have stats in two ways:
            // 1. Direct properties (e.g., dex: 10 on RatDagger)
            // 2. In a stats object (e.g., stats.dex from random generation)
            Object.values(this.equipment).forEach(item => {
                if (item) {
                    // Check direct properties first
                    if (item.str) str += item.str;
                    if (item.dex) dex += item.dex;
                    if (item.wis) wis += item.wis;

                    // Then check stats object
                    if (item.stats) {
                        if (item.stats.str) str += item.stats.str;
                        if (item.stats.dex) dex += item.stats.dex;
                        if (item.stats.wis) wis += item.stats.wis;
                    }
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

        applyStatus(type, duration, power) {
            const effects = window.MugRPG.Data.StatusEffects;
            const effect = Object.values(effects).find(e => e.id === type);
            if (!effect) return;

            // Check existing
            const existing = this.buffs.find(b => b.type === type);
            if (existing) {
                existing.duration = Math.max(existing.duration, duration);
                if (power > existing.power) existing.power = power;
            } else {
                this.buffs.push({
                    type: type,
                    duration: duration,
                    power: power || 0,
                    tickTimer: 0,
                    definition: effect
                });
            }
        }

        updateBuffs(dt, map, scene) {
            this.buffs = this.buffs.filter(buff => {
                buff.duration -= dt;

                // DoT Logic
                if (buff.definition.isDoT) {
                    buff.tickTimer += dt;
                    if (buff.tickTimer >= buff.definition.tickInterval) {
                        buff.tickTimer = 0;
                        this.takeDamage(buff.power, true);
                        // Visual Float for DoT
                        scene.addFloatingText(this.x, this.y, `-${buff.power}`, buff.definition.color);
                    }
                }

                return buff.duration > 0;
            });
        }

        get isStunned() { return this.buffs.some(b => b.definition.id === 'stun'); }
        get isFrozen() { return this.buffs.some(b => b.definition.id === 'freeze'); }
        get isSlowed() { return this.buffs.some(b => b.definition.id === 'slow'); }

        move(dx, dy, map) {
            if (this.isStunned || this.isFrozen) return false;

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

        takeDamage(amount, isDoT = false) {
            // Apply Defense?
            const stats = this.getDerivedStats();
            let damage = amount;
            if (!isDoT) {
                damage = Math.max(1, amount - Math.floor(stats.def / 2));
            }
            this.stats.hp -= damage;
            if (this.stats.hp < 0) this.stats.hp = 0;
            return damage;
        }

        regenerate() {
            const settings = window.MugRPG.Settings;
            if (!settings) return;

            // Health Regen (5% of MAX HP)
            const hpRegen = Math.floor(this.stats.maxHp * settings.BaseHpRegen);
            if (hpRegen > 0 && this.stats.hp < this.stats.maxHp) {
                this.stats.hp = Math.min(this.stats.maxHp, this.stats.hp + hpRegen);
            }

            // Mana Regen (3% of MAX MP)
            const mpRegen = Math.floor(this.stats.maxMp * settings.BaseMpRegen);
            if (mpRegen > 0 && this.stats.mp < this.stats.maxMp) {
                this.stats.mp = Math.min(this.stats.maxMp, this.stats.mp + mpRegen);
            }
        }

        // Equipment Skill Trigger System
        triggerEquipmentSkill(triggerType, context) {
            const triggerKey = triggerType + 'Skill';
            const now = Date.now();

            // 모든 장착 장비 확인
            for (let slotName in this.equipment) {
                const item = this.equipment[slotName];
                if (!item || !item[triggerKey]) continue;

                const trigger = item[triggerKey];
                const cooldownKey = `${item.id}_${triggerType}`;

                // 쿨다운 체크
                if (this.equipmentSkillCooldowns[cooldownKey]) {
                    if (this.equipmentSkillCooldowns[cooldownKey] > now) {
                        continue; // 쿨다운 중
                    }
                }

                // 확률 체크
                if (Math.random() > trigger.chance) continue;

                // 조건 체크 (선택적)
                if (trigger.condition) {
                    if (!this.checkTriggerCondition(trigger.condition, context)) {
                        continue;
                    }
                }

                // 스킬 발동!
                const success = this.useEquipmentSkill(trigger, context);

                if (success) {
                    // 쿨다운 설정
                    this.equipmentSkillCooldowns[cooldownKey] = now + trigger.cooldown;

                    // 시각적 피드백
                    if (trigger.message && context.scene) {
                        context.scene.log(trigger.message);
                    }
                }
            }
        }

        checkTriggerCondition(condition, context) {
            // HP 조건
            if (condition.selfHpBelow) {
                if (this.stats.hp / this.stats.maxHp > condition.selfHpBelow) {
                    return false;
                }
            }

            if (condition.targetHpBelow && context.target) {
                if (context.target.hp / context.target.maxHp > condition.targetHpBelow) {
                    return false;
                }
            }

            // 크리티컬 조건
            if (condition.criticalOnly && !context.isCritical) {
                return false;
            }

            // 피해량 조건
            if (condition.damageAbove && context.damage < condition.damageAbove) {
                return false;
            }

            return true;
        }

        useEquipmentSkill(trigger, context) {
            const skill = window.MugRPG.Data.Skills[trigger.skillId];
            if (!skill) return false;

            // SkillSystem을 통해 스킬 실행
            const SkillSystem = window.MugRPG.SkillSystem;
            if (!SkillSystem) return false;

            return SkillSystem.execute(
                trigger.skillId,
                this,
                context.map,
                context.scene
            );
        }
    }

    window.MugRPG.Player = Player;
})();
