(function () {
    class FloatingText {
        constructor(x, y, text, color) {
            this.x = x; // Grid X (will be converted to pixel in render)
            this.y = y; // Grid Y
            this.text = text;
            this.color = color || '#fff';

            this.lifeTime = 2000; // ms (Increased from 1000)
            this.currentTime = 0;
            this.offsetY = 0; // Pixel offset
        }

        update(dt) {
            this.currentTime += dt;

            // Float up
            // velocityYear mentioned in request, interpreted as float speed
            // Move up 60 pixels (approx 2 tiles) over lifetime
            const progress = this.currentTime / this.lifeTime;
            this.offsetY = -60 * progress;
        }

        isFinished() {
            return this.currentTime >= this.lifeTime;
        }
    }

    window.MugRPG.FloatingText = FloatingText;
})();
