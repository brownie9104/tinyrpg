(function () {
    class MainMenuScene {
        constructor(sceneManager) {
            this.sceneManager = sceneManager;
        }

        enter() {
            console.log("Entered Main Menu");
            this.hasSave = !!localStorage.getItem('mugRPG_saveData');
            this.setupDOM();
        }

        exit() {
            console.log("Exited Main Menu");
        }

        handleInput(event) {
            if (event.key === "Enter") {
                // Default: New Game
                this.sceneManager.changeScene(new window.MugRPG.RaceSelectionScene(this.sceneManager));
            } else if (event.key === "l" || event.key === "L") {
                if (this.hasSave) {
                    this.loadGame();
                }
            }
        }

        loadGame() {
            try {
                const json = localStorage.getItem('mugRPG_saveData');
                if (json) {
                    const data = JSON.parse(json);
                    console.log("Loading Game", data);
                    const gameScene = new window.MugRPG.GameScene(this.sceneManager);
                    gameScene.initData = data; // Pass full save data object
                    this.sceneManager.changeScene(gameScene);
                }
            } catch (e) {
                console.error("Failed to load save", e);
                alert("Failed to load save file.");
            }
        }

        update(dt) {
            // No real-time updates needed
        }

        render() {
            // Static DOM
        }

        setupDOM() {
            const uiLayer = document.getElementById("ui-layer");
            const loadClass = this.hasSave ? '' : 'disabled';
            const loadStyle = this.hasSave ? 'cursor: pointer;' : 'cursor: not-allowed; opacity: 0.5;';

            uiLayer.innerHTML = `
                <div class="scene-container main-menu">
                    <h1 class="game-title">TinyRPG</h1>
                    <div class="menu-options">
                        <div class="menu-option active" onclick="window.Game.sceneManager.currentScene.startGame()">New Game (Enter)</div>
                        <div class="menu-option ${loadClass}" style="${loadStyle}" onclick="window.Game.sceneManager.currentScene.loadGame()">Continue (L)</div>
                    </div>
                </div>
            `;
        }

        startGame() {
            this.sceneManager.changeScene(new window.MugRPG.RaceSelectionScene(this.sceneManager));
        }
    }

    window.MugRPG.MainMenuScene = MainMenuScene;
})();
