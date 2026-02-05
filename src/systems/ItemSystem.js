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
            let success = false;

            if (item.type === 'consumable') {
                if (item.effect === 'heal') {
                    player.stats.hp = Math.min(player.stats.hp + item.power, player.stats.maxHp);
                    success = true;
                } else if (item.effect === 'restore_mp') {
                    player.stats.mp = Math.min(player.stats.mp + item.power, player.stats.maxMp);
                    success = true;
                } else if (item.effect === 'teleport_town') {
                    if (context && context.map) {
                        // Check if in Dungeon
                        if (context.scene && context.scene.savedMap) {
                            context.scene.exitDungeon();
                        }

                        // Determine Target Town
                        let town = null;
                        const currentMap = context.scene ? context.scene.map : context.map;

                        // If savedMap existed (was in dungeon), context.scene.map is now the World Map (because of exitDungeon above? wait, exitDungeon sets this.map = savedMap)
                        // But wait, allow exitDungeon to finish first?
                        // exitDungeon executes synchronously. So context.scene.map IS the world map now.
                        // We should re-fetch map from scene just in case

                        const actualMap = context.scene ? context.scene.map : context.map;

                        if (item.targetTownId) {
                            if (actualMap.towns && actualMap.towns[item.targetTownId]) {
                                town = actualMap.towns[item.targetTownId];
                            } else {
                                console.warn(`Target town ${item.targetTownId} not found.`);
                            }
                        }

                        // Fallback to townCenter if no ID or not found
                        if (!town) {
                            town = actualMap.townCenter;
                        }

                        if (town) {
                            player.x = town.x;
                            player.y = town.y;
                            if (window.Game && window.Game.sceneManager && window.Game.sceneManager.currentScene) {
                                const townName = town.name || "마을";
                                window.Game.sceneManager.currentScene.log(`${townName}(으)로 이동했습니다.`);
                                if (window.Game.sceneManager.currentScene.vfx) {
                                    window.Game.sceneManager.currentScene.vfx.playEffect('levelup', player.x, player.y);
                                }
                            }
                            success = true;
                        } else {
                            if (window.Game && window.Game.sceneManager && window.Game.sceneManager.currentScene) {
                                window.Game.sceneManager.currentScene.log("이동할 마을을 찾을 수 없습니다.");
                            }
                        }
                    }
                } else if (item.effect === 'gold') {
                    // Gold Pouch Effect
                    const goldAmount = item.power || 50;
                    player.gold += goldAmount;
                    if (context && context.scene) {
                        context.scene.log(`${goldAmount} 골드를 획득했습니다!`);
                    }
                    success = true;
                }
            } else if (item.type === 'weapon' || item.type === 'equipment') {
                success = ItemSystem.equip(item, player);
            }

            // Decrement item count if success and it's a consumable from inventory
            if (success && item.type === 'consumable') {
                const index = player.inventory.findIndex(inv => inv.id === item.id);
                if (index !== -1) {
                    if (player.inventory[index].count > 1) {
                        player.inventory[index].count--;
                    } else {
                        player.inventory.splice(index, 1);
                    }
                }
            }

            return success;
        }

        static equip(item, player, inventoryIndex = -1) {
            const slot = item.slot;
            if (!slot || !player.equipment) return false;

            // Unequip current if exists
            if (player.equipment[slot]) {
                ItemSystem.unequip(slot, player);
            }

            // Remove from inventory if it came from there
            // For unique items (uid exists), find and remove the exact instance
            if (item.uid) {
                const index = player.inventory.findIndex(invItem => invItem.uid === item.uid);
                if (index !== -1) {
                    player.inventory.splice(index, 1);
                }
            } else if (inventoryIndex >= 0 && inventoryIndex < player.inventory.length) {
                // For stackable items or when index is provided
                const invItem = player.inventory[inventoryIndex];
                if (invItem.count && invItem.count > 1) {
                    invItem.count--;
                } else {
                    player.inventory.splice(inventoryIndex, 1);
                }
            }

            // Equip new
            player.equipment[slot] = item;

            return true;
        }

        static unequip(slot, player) {
            const item = player.equipment[slot];
            if (!item) return;

            // Remove from slot
            player.equipment[slot] = null;

            // Return to inventory - add the exact item instance back
            // For unique items (with uid), add the whole item object
            if (item.uid) {
                player.inventory.push(item);
            } else {
                // For non-unique items (shouldn't happen with current system, but safe fallback)
                const invSlot = player.inventory.find(s => s.id === item.id);
                if (invSlot && invSlot.count) {
                    invSlot.count++;
                } else {
                    player.inventory.push({ ...item, count: 1 });
                }
            }
        }
    }

    // window.MugRPG.Items = Items; // Removed
    window.MugRPG.ItemSystem = ItemSystem;
})();
