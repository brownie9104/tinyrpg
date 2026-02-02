(function () {
    class Projectile {
        constructor(x, y, dx, dy) {
            this.x = x;
            this.y = y;
            this.dx = dx;
            this.dy = dy;
            this.speed = 100; // ms per cell
            this.moveTimer = 0;
            this.damage = 5;
            this.isDead = false;

            // Determine Char based on direction
            if (dx !== 0) this.char = '-';
            else if (dy !== 0) this.char = '|';
            // Diagonals if needed
            if (dx !== 0 && dy !== 0) {
                if ((dx > 0 && dy > 0) || (dx < 0 && dy < 0)) this.char = '\\';
                else this.char = '/';
            }

            this.color = '#fff';
        }

        update(dt, map, scene) {
            if (this.isDead) return;

            // Trail Visual
            if (scene.vfx) {
                // Determine trail color based on type (Raw RGB for dynamic alpha)
                const color = this.type === 'projectile-explode' ? '255, 165, 0' : '200, 200, 200';
                scene.vfx.addEffect(this.x, this.y, color, 200);
            }

            this.moveTimer += dt;
            while (this.moveTimer >= this.speed) {
                this.moveTimer -= this.speed;
                this.x += this.dx;
                this.y += this.dy;

                // Wall Collision
                if (!map.isPassable(this.x, this.y)) {
                    this.isDead = true;
                    if (this.type === 'projectile-explode') {
                        this.explode(map, scene);
                        this.hit = true;
                    }
                    return;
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
                        const isDead = monster.takeDamage(this.damage);
                        if (scene) {
                            scene.addFloatingText(monster.x, monster.y, `${this.damage}`, '#ff0');
                            if (scene.vfx) scene.vfx.playEffect('hit', monster.x, monster.y);
                            scene.log(`${monster.name} caught in explosion: -${this.damage}`);
                            if (isDead) {
                                scene.player.gainExp(10 * monster.maxHp);
                                scene.log(`${monster.name} dies!`);
                                if (window.MugRPG.QuestSystem) {
                                    window.MugRPG.QuestSystem.checkProgress(scene.player, monster.name);
                                }
                                // map.removeMonster(monster); // Sync with Grid - Handled in GameScene
                            }
                        }
                    }
                }
            }
        }
    }

    window.MugRPG.Projectile = Projectile;
})();
