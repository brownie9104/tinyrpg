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
            this.hp = type.hp;
            this.maxHp = type.hp;
            this.attack = type.attack;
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
            if (this.isDead) {
                if (this.respawnTime > 0) {
                    const now = Date.now();
                    if (this.respawnTimer > 0 && now > this.respawnTimer) {
                        this.respawn(map);
                        this.respawnTimer = 0;
                    }
                }
                map.removeMonsterFromGrid(this);
                return;
            }

            const now = Date.now();
            const dx = player.x - this.x;
            const dy = player.y - this.y;
            const dist = Math.sqrt(dx * dx + dy * dy);

            // Update Facing towards player if close
            if (dx !== 0 || dy !== 0) {
                if (Math.abs(dx) > Math.abs(dy)) {
                    this.facing = { x: dx > 0 ? 1 : -1, y: 0 };
                } else {
                    this.facing = { x: 0, y: dy > 0 ? 1 : -1 };
                }
            }

            // Aggro Check
            if (!this.aggro && !this.isAggroed) {
                // Passive: Random Movement or Idle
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

            if (dist < 8) { // Aggro Range for Active Monsters
                const attackRange = this.ai === 'ranged' ? 5.5 : 1.5;

                if (dist <= attackRange) {
                    // Attack using Skill
                    // Main difference for ranged: Might need Line of Sight check?
                    // For now, projectile skill handles collision, so just firing is fine.
                    // But if blocked, maybe move?
                    // Let's keep it simple: Try attack.
                    const success = window.MugRPG.SkillSystem.execute(this.skill, this, map, scene);

                    // If Ranged and too close, maybe flee?
                    // (Optional enhancement)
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
