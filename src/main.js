// Main Entry Point
console.log("MugRPG Initialized");
window.onerror = function (message, source, lineno, colno, error) {
    alert(`Error: ${message}\nLine: ${lineno}\nSource: ${source}`);
};

window.Game = {
    // Reference global classes
    sceneManager: new window.MugRPG.SceneManager(),
    lastTime: 0,

    init: function () {
        // Input Handling
        window.addEventListener("keydown", (e) => {
            // Prevent default scrolling for arrows and space
            if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
                e.preventDefault();
            }
            // Pass input to scene manager directly
            this.sceneManager.handleInput(e);
        });

        // Mouse Handling
        window.addEventListener("mousedown", (e) => {
            if (this.sceneManager && this.sceneManager.handleMouseInput) {
                this.sceneManager.handleMouseInput(e);
            }
        });

        // Start Game
        this.sceneManager.changeScene(new window.MugRPG.MainMenuScene(this.sceneManager));

        // Start Loop
        requestAnimationFrame((timestamp) => {
            this.lastTime = timestamp;
            this.gameLoop(timestamp);
        });
    },

    gameLoop: function (timestamp) {
        const dt = timestamp - this.lastTime;
        this.lastTime = timestamp;

        this.sceneManager.update(dt);
        this.sceneManager.render();

        requestAnimationFrame((timestamp) => this.gameLoop(timestamp));
    }
};

window.onload = () => {
    if (window.ROT) {
        console.log("Rot.js loaded");
        // Load Assets first
        window.MugRPG.ImageLoader.loadAll(() => {
            window.Game.init();
        });
    } else {
        console.error("Rot.js not loaded");
    }
};
