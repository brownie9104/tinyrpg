(function () {
    class Projectile {
        constructor(x, y, dx, dy, options = {}) {
            this.x = x;
            this.y = y;
            this.dx = dx;
            this.dy = dy;
            this.speed = options.speed || 100; // ms per cell
            this.moveTimer = 0;
            this.damage = options.damage || 5;
            this.isDead = false;
            this.type = options.type || 'normal';
            this.target = options.target || null; // Homing Target
            this.onHit = options.onHit || null; // Callback on hit
            this.isEnemy = options.isEnemy || false;
            this.passWall = options.passWall || false; // Allow passing through walls
            this.source = options.source || null; // Source of projectile

            // Determine Char based on direction
            if (this.target) {
                this.char = '*'; // Magic ball
                this.color = '#88f';
            } else {
                if (dx !== 0) this.char = '-';
                else if (dy !== 0) this.char = '|';
                if (dx !== 0 && dy !== 0) {
                    if ((dx > 0 && dy > 0) || (dx < 0 && dy < 0)) this.char = '\\';
                    else this.char = '/';
                }
                this.color = options.color || '#fff';
            }
        }

        update(dt, map, scene) {
            if (this.isDead) return;

            // Homing Logic
            if (this.target) {
                if (this.target.isDead) { // Target died before hit
                    this.isDead = true;
                    return;
                }
                const dx = this.target.x - this.x;
                const dy = this.target.y - this.y;
                const dist = Math.abs(dx) + Math.abs(dy);

                if (dist === 0) {
                    // Hit Loop handled below or force match
                    // Just let move loop handle 'step into'
                }

                // Recalculate direction towards target
                // Normalize to 1 step
                if (Math.abs(dx) > Math.abs(dy)) {
                    this.dx = Math.sign(dx);
                    this.dy = 0;
                } else {
                    this.dx = 0;
                    this.dy = Math.sign(dy);
                }
            }

            // Trail Visual
            if (scene.vfx) {
                // Determine trail color based on type (Raw RGB for dynamic alpha)
                const color = this.type === 'projectile-explode' ? '255, 165, 0' : (this.type === 'chain' ? '100, 100, 255' : '200, 200, 200');
                scene.vfx.addEffect(this.x, this.y, color, 200);
            }

            this.moveTimer += dt;
            while (this.moveTimer >= this.speed) {
                this.moveTimer -= this.speed;
                this.x += this.dx;
                this.y += this.dy;

                // Hit Logic for Homing
                if (this.target && this.x === this.target.x && this.y === this.target.y) {
                    this.isDead = true;
                    if (this.onHit) {
                        this.onHit(scene, this.target, this);
                    } else {
                        // Default damage if no custom onHit
                        if (window.MugRPG.SkillSystem.isValidTarget(this.source, this.target)) {
                            const isDead = this.target.takeDamage(this.damage);
                            scene.addFloatingText(this.target.x, this.target.y, `${this.damage}`, '#ff0');
                            if (scene.vfx) scene.vfx.playEffect('hit', this.target.x, this.target.y);
                            if (isDead) scene.onMonsterDeath(this.target);
                        }
                    }
                    return;
                }

                // Wall Collision (Non-homing usually, but homing too)
                if (!map.isPassable(this.x, this.y)) {
                    // For Chain Projectiles or spectral arrows
                    if (this.passWall) {
                        // Just continue
                    } else {
                        this.isDead = true;
                        if (this.type === 'projectile-explode') {
                            this.explode(map, scene);
                            this.hit = true;
                        }
                        return;
                    }
                }
            }
        }

        explode(map, scene) {
            // Trigger Explosion Animation
            if (scene && scene.vfx) {
                scene.vfx.playEffect('explosion', this.x, this.y);
            }

            // Damage Logic
            // Radius 1 explosion (3x3)
            for (let dx = -1; dx <= 1; dx++) {
                for (let dy = -1; dy <= 1; dy++) {
                    const tx = this.x + dx;
                    const ty = this.y + dy;

                    // Optimization: Use getMonsterAt
                    const monster = map.getMonsterAt(tx, ty);
                    if (monster) {
                        if (window.MugRPG.SkillSystem.isValidTarget(this.source, monster)) {
                            const isDead = monster.takeDamage(this.damage);
                            if (scene) {
                                scene.addFloatingText(monster.x, monster.y, `${this.damage}`, '#ff0');
                                if (scene.vfx) scene.vfx.playEffect('hit', monster.x, monster.y);
                                scene.log(`${monster.name} caught in explosion: -${this.damage}`);
                                if (isDead) {
                                    scene.onMonsterDeath(monster);
                                }
                            }
                        }
                    }
                }
            }
        }
    }

    window.MugRPG.Projectile = Projectile;
})();
