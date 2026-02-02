(function () {
    // Basic Item Database moved to src/data/ItemData.js
    // window.MugRPG.Data.Items

    class ItemSystem {
        static get(id) {
            const items = window.MugRPG.Data.Items || {};
            if (items[id]) return { ...items[id] };

            const found = Object.values(items).find(i => i.id === id);
            return found ? { ...found } : null;
        }

        static createItem(id) {
            const base = ItemSystem.get(id);
            if (!base) return null;

            if (base.type === 'weapon' || base.type === 'equipment') {
                // Return unique instance with random stats
                const instance = { ...base };
                instance.uid = Date.now() + Math.random().toString(36).substr(2, 5);
                instance.stats = {};

                // Random Logic
                // Weapon: Base Atk + Random (1~3) + Random Stat (Str/Dex/Wis 1~5)
                if (base.type === 'weapon') {
                    instance.atk = (base.atk || 0) + Math.floor(Math.random() * 3); // 0~2 bonus
                    const randStat = Math.random();
                    const val = Math.floor(Math.random() * 5) + 1; // 1~5
                    if (randStat < 0.33) instance.stats.str = val;
                    else if (randStat < 0.66) instance.stats.dex = val;
                    else instance.stats.wis = val;
                }
                // Equipment: Base Def + Random (1~2) + Random Stat
                else {
                    instance.def = (base.def || 0) + Math.floor(Math.random() * 2);
                    const randStat = Math.random();
                    const val = Math.floor(Math.random() * 3) + 1; // 1~3
                    if (randStat < 0.33) instance.stats.str = val;
                    else if (randStat < 0.66) instance.stats.dex = val;
                    else instance.stats.wis = val;
                }

                // Construct Description with stats
                let statStr = "";
                if (instance.stats.str) statStr += ` 힘+${instance.stats.str}`;
                if (instance.stats.dex) statStr += ` 민+${instance.stats.dex}`;
                if (instance.stats.wis) statStr += ` 지+${instance.stats.wis}`;

                instance.desc = `${base.desc} [${statStr}]`;
                return instance;
            } else {
                // Consumable / Stackable
                // Fix: Include name for UI messages
                return { id: base.id, name: base.name, count: 1 };
            }
        }

        static use(item, player, context = {}) {
            if (item.type === 'consumable') {
                if (item.effect === 'heal') {
                    player.stats.hp = Math.min(player.stats.hp + item.power, player.stats.maxHp);
                    return true; // Used
                } else if (item.effect === 'restore_mp') {
                    player.stats.mp = Math.min(player.stats.mp + item.power, player.stats.maxMp);
                    return true;
                } else if (item.effect === 'teleport_town') {
                    if (context && context.map) {
                        // Check if in Dungeon
                        if (context.scene && context.scene.savedMap) {
                            context.scene.exitDungeon();
                        }

                        const town = context.scene ? context.scene.map.townCenter : context.map.townCenter;
                        if (town) {
                            player.x = town.x;
                            player.y = town.y;
                            if (window.Game && window.Game.sceneManager && window.Game.sceneManager.currentScene) {
                                window.Game.sceneManager.currentScene.log("마을로 이동했습니다.");
                                if (window.Game.sceneManager.currentScene.vfx) {
                                    window.Game.sceneManager.currentScene.vfx.playEffect('levelup', player.x, player.y);
                                }
                            }
                            return true;
                        }
                    }
                }
            } else if (item.type === 'weapon' || item.type === 'equipment') {
                return ItemSystem.equip(item, player);
            }
            return false;
        }

        static equip(item, player) {
            const slot = item.slot;
            if (!slot || !player.equipment) return false;

            // Unequip current if exists
            if (player.equipment[slot]) {
                ItemSystem.unequip(slot, player);
            }

            // Equip new
            player.equipment[slot] = item;

            // Apply Stats
            if (item.atk) { /* Add atk logic if we had stats object details */ }
            if (item.def) { /* Add def logic */ }
            // For now, simpler: we just store it. Stats calculation should sum equipment?
            // Or apply permanent mod? Summing is safer.

            return true;
        }

        static unequip(slot, player) {
            const item = player.equipment[slot];
            if (!item) return;

            // Remove from slot
            player.equipment[slot] = null;

            // Return to inventory
            // Check if exists in inventory (stackable?)
            const invSlot = player.inventory.find(s => s.id === item.id);
            if (invSlot) invSlot.count++;
            else player.inventory.push({ id: item.id, count: 1 });
        }
    }

    // window.MugRPG.Items = Items; // Removed
    window.MugRPG.ItemSystem = ItemSystem;
})();
