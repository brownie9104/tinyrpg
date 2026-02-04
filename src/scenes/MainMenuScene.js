(function () {
    class MainMenuScene {
        constructor(sceneManager) {
            this.sceneManager = sceneManager;
            this.menuSelection = 0; // 0: New Game, 1: Continue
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
            const isTestMode = window.MugRPG.Settings ? window.MugRPG.Settings.TestMode : false;
            const max = isTestMode ? 3 : 2; // 0: New, 1: Continue, (2: Test if isTestMode)

            if (event.key === "ArrowUp") {
                this.menuSelection--;
                if (this.menuSelection < 0) this.menuSelection = max - 1;
                this.updateMenuVisuals();
            } else if (event.key === "ArrowDown") {
                this.menuSelection++;
                if (this.menuSelection >= max) this.menuSelection = 0;
                this.updateMenuVisuals();
            } else if (event.key === "Enter" || event.key === " ") {
                if (this.menuSelection === 0) {
                    this.startGame();
                } else if (this.menuSelection === 1) {
                    if (this.hasSave) this.loadGame();
                } else if (this.menuSelection === 2 && isTestMode) {
                    this.runTestMode();
                }
            } else if (event.key === "l" || event.key === "L") {
                if (this.hasSave) {
                    this.loadGame();
                }
            } else if ((event.key === "t" || event.key === "T") && isTestMode) {
                this.runTestMode();
            }
        }

        updateMenuVisuals() {
            const options = document.querySelectorAll(".menu-option");
            options.forEach((opt, idx) => {
                if (idx === this.menuSelection) opt.classList.add("active");
                else opt.classList.remove("active");
            });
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

            const isTestMode = window.MugRPG.Settings ? window.MugRPG.Settings.TestMode : false;

            let testOption = "";
            if (isTestMode) {
                testOption = `<div class="menu-option" onclick="window.Game.sceneManager.currentScene.menuSelection=2; window.Game.sceneManager.currentScene.runTestMode()">테스트 모드 (T)</div>`;
            }

            uiLayer.innerHTML = `
                <div class="scene-container main-menu">
                    <h1 class="game-title">TinyRPG</h1>
                    <div class="menu-options">
                        <div class="menu-option active" onclick="window.Game.sceneManager.currentScene.menuSelection=0; window.Game.sceneManager.currentScene.startGame()">새 게임 (Enter)</div>
                        <div class="menu-option ${loadClass}" style="${loadStyle}" onclick="if(!this.classList.contains('disabled')){ window.Game.sceneManager.currentScene.menuSelection=1; window.Game.sceneManager.currentScene.loadGame(); }">이어하기 (L)</div>
                        ${testOption}
                    </div>
                </div>
            `;
            this.menuSelection = 0;
            this.updateMenuVisuals();
        }

        startGame() {
            this.sceneManager.changeScene(new window.MugRPG.RaceSelectionScene(this.sceneManager));
        }

        runTestMode() {
            console.log("Starting Test Mode...");
            const gameScene = new window.MugRPG.GameScene(this.sceneManager);
            gameScene.isTestMode = true;
            this.sceneManager.changeScene(gameScene);
        }
    }

    window.MugRPG.MainMenuScene = MainMenuScene;
})();
