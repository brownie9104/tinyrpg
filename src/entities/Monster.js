(function () {
    // Monster Types are now in src/data/MonsterData.js
    // window.MugRPG.Data.Monsters

    // Monster Types are now in src/data/MonsterData.js
    // window.MugRPG.Data.Monsters

    class Monster {
        constructor(x, y, typeOrName) {
            this.x = x;
            this.y = y;

            let type = typeOrName;
            if (typeof typeOrName === 'string') {
                if (window.MugRPG.Data && window.MugRPG.Data.Monsters) {
                    type = window.MugRPG.Data.Monsters[typeOrName];
                }
            }

            if (!type) {
                console.error("Unknown Monster Type:", typeOrName);
                type = { name: "Unknown", char: '?', color: '#fff', hp: 10, attack: 1, exp: 0 };
            }

            this.name = type.name;
            this.char = type.char;
            this.color = type.color;
            this.hp = Math.floor(type.hp * (window.MugRPG.Settings ? window.MugRPG.Settings.MonsterHpMultiplier : 1));
            this.maxHp = this.hp;
            this.attack = Math.floor(type.attack * (window.MugRPG.Settings ? window.MugRPG.Settings.MonsterAtkMultiplier : 1));
            this.exp = type.exp;
            this.loot = type.loot || [];

            // AI
            this.ai = type.ai || 'melee';
            this.skill = type.skill || (this.ai === 'ranged' ? 101 : 100);

            this.isDead = false;

            // Respawn Logic
            this.respawnTime = type.respawnTime || 0;
            this.respawnTimer = 0;
            this.originalX = x;
            this.originalY = y;
            this.originalType = typeOrName; // Store original identifier for respawn
            this.facing = { x: 0, y: 1 }; // Default facing

            // Movement Speed
            this.moveDelay = type.moveDelay || 1000; // Default 1 second per move
            this.lastMoveTime = 0;

            // Aggro Logic
            this.aggro = type.aggro !== false; // Default true if not specified
            this.isAggroed = false;
        }

        takeDamage(amount) {
            if (this.isDead) return false;
            this.hp -= amount;
            this.isAggroed = true; // Become aggressive when hit
            if (this.hp <= 0) {
                this.hp = 0;
                this.die(); // Call die() to trigger respawn logic
                return true; // Died
            }
            return false; // Alive
        }

        act(map, player, scene) {


            // Check Lifespan (for Summons)
            if (this.lifespan && this.summonTime) {
                if (Date.now() - this.summonTime > this.lifespan) {
                    scene.log(`${this.name} unsummoned.`);
                    if (scene.vfx) scene.vfx.playEffect('spawn', this.x, this.y); // Poof
                    this.die(); // Use die to handle proper cleanup, or just remove?
                    // die() sets isDead=true and handles respawnTimer.
                    // For summon, respawnTimer is usually 0.
                    // But we want it gone effectively.
                    map.removeMonsterFromGrid(this);
                    this.isDead = true;
                    return;
                }
            }

            if (this.isDead) {
                if (this.respawnTime > 0 && !this.isAlly) { // Allies don't auto-respawn like monsters
                    const now = Date.now();
                    if (this.respawnTimer > 0 && now > this.respawnTimer) {
                        this.respawn(map);
                        this.respawnTimer = 0;
                    }
                } else if (this.isAlly) {
                    // Remove ally corpse after some time?
                    map.removeMonsterFromGrid(this);
                }
                map.removeMonsterFromGrid(this);
                return;
            }

            if (this.ai === 'dummy') return; // Do nothing

            // Target Selection
            let target = null;
            if (this.isAlly) {
                // Find nearest neutral/enemy monster
                let nearest = null;
                let minD = 999;
                map.monsters.forEach(m => {
                    if (m !== this && !m.isAlly && !m.isDead) {
                        const d = Math.sqrt((m.x - this.x) ** 2 + (m.y - this.y) ** 2);
                        if (d < minD) {
                            minD = d;
                            nearest = m;
                        }
                    }
                });
                if (minD < 10) target = nearest; // Detection range 10

                // If no target, follow player
                if (!target) {
                    const dToP = Math.sqrt((player.x - this.x) ** 2 + (player.y - this.y) ** 2);
                    if (dToP > 3.0) { // Keep distance (don't crowd)
                        // Move to player
                        const dx = player.x - this.x;
                        const dy = player.y - this.y;
                        const moveX = dx > 0 ? 1 : (dx < 0 ? -1 : 0);
                        const moveY = dy > 0 ? 1 : (dy < 0 ? -1 : 0);
                        if (map.isPassable(this.x + moveX, this.y + moveY)) {
                            map.moveMonster(this, this.x + moveX, this.y + moveY);
                        }
                    }
                    return;
                }

            } else {
                // Enemy Logic: Target Player OR Allied Monsters
                let nearest = player;
                let minD = Math.sqrt((player.x - this.x) ** 2 + (player.y - this.y) ** 2);

                map.monsters.forEach(m => {
                    if (m.isAlly && !m.isDead) { // Target Allies
                        const d = Math.sqrt((m.x - this.x) ** 2 + (m.y - this.y) ** 2);
                        if (d < minD) {
                            minD = d;
                            nearest = m;
                        }
                    }
                });

                if (minD < 12) { // Aggro Range for Allies/Player
                    target = nearest;
                } else {
                    // If too far, maybe still target player if he's the persistent target?
                    // Or just wander?
                    // Standard RPG: Enemies usually alway know where player is or wander.
                    // Let's keep Player as default fallback if nothing is close?
                    // Or purely proximity.
                    // For now, let's say they target closest, but if everyone is far, target player (global aggro).
                    target = nearest;
                }
            }

            const dx = target.x - this.x;
            const dy = target.y - this.y;
            const dist = Math.sqrt(dx * dx + dy * dy);

            // Update Facing
            if (dx !== 0 || dy !== 0) {
                this.facing = Math.abs(dx) > Math.abs(dy) ? { x: Math.sign(dx), y: 0 } : { x: 0, y: Math.sign(dy) };
            }

            const now = Date.now();

            // Aggro Logic (for enemies)
            if (!this.isAlly && !this.aggro && !this.isAggroed) {
                if (Math.random() < 0.05 && now - this.lastMoveTime >= this.moveDelay) {
                    const rDx = Math.floor(Math.random() * 3) - 1;
                    const rDy = Math.floor(Math.random() * 3) - 1;
                    if (map.isPassable(this.x + rDx, this.y + rDy)) {
                        map.moveMonster(this, this.x + rDx, this.y + rDy);
                        this.lastMoveTime = now;
                    }
                }
                return;
            }

            // Combat Logic
            if (dist < 8) { // Aggro Range
                const attackRange = this.ai === 'ranged' ? 5.5 : 1.5;

                if (dist <= attackRange) {
                    // Attack
                    const success = window.MugRPG.SkillSystem.execute(this.skill, this, map, scene);
                } else {
                    // Move
                    if (now - this.lastMoveTime >= this.moveDelay) {
                        const moveX = dx > 0 ? 1 : (dx < 0 ? -1 : 0);
                        const moveY = dy > 0 ? 1 : (dy < 0 ? -1 : 0);

                        if (map.isPassable(this.x + moveX, this.y + moveY)) {
                            map.moveMonster(this, this.x + moveX, this.y + moveY);
                            this.lastMoveTime = now;
                        }
                    }
                }
            }
        }

        die() {
            this.isDead = true;
            if (this.respawnTime > 0) {
                this.respawnTimer = Date.now() + this.respawnTime;
            }
        }

        respawn(map) {
            this.isDead = false;
            this.hp = this.maxHp;
            this.x = this.originalX;
            this.y = this.originalY;
            this.isAggroed = false; // Reset aggro

            if (map && map.updateMonsterPosition) {
                map.updateMonsterPosition(this, this.x, this.y);
            }
        }
    }

    // Legacy support or alias
    window.MugRPG.Monster = Monster;
    // Types alias
    window.MugRPG.Monster.Types = window.MugRPG.Data.Monsters || {};
})();
