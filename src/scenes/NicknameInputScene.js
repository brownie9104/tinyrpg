(function () {
    class NicknameInputScene {
        constructor(sceneManager, selectedRace) {
            this.sceneManager = sceneManager;
            this.selectedRace = selectedRace;
            this.inputValue = "";
        }

        enter() {
            console.log("당신의 이름을 입력하세요");
            this.setupDOM();
            setTimeout(() => {
                const input = document.getElementById("nickname-input");
                if (input) input.focus();
            }, 0);
        }

        exit() {
            console.log("Exited Nickname Input");
            const uiLayer = document.getElementById("ui-layer");
            if (uiLayer) uiLayer.innerHTML = "";
        }

        handleInput(event) {
            if (event.key === "Enter") {
                const input = document.getElementById("nickname-input");
                this.inputValue = input.value;
                if (this.inputValue.trim().length > 0) {
                    console.log(`Starting game as ${this.inputValue} (${this.selectedRace.name})`);
                    const gameScene = new window.MugRPG.GameScene(this.sceneManager);
                    gameScene.initData = {
                        name: this.inputValue,
                        race: this.selectedRace
                    };
                    // SceneManager handles change
                    this.sceneManager.changeScene(gameScene);
                }
            }
        }

        update(dt) {
            // No real-time updates needed for input scene
        }

        render() {
            // Static DOM, don't re-render
        }

        setupDOM() {
            const uiLayer = document.getElementById("ui-layer");
            uiLayer.innerHTML = `
                <div class="scene-container nickname-input">
                    <h2 class="scene-title">당신의 이름은?</h2>
                    <div class="input-container">
                        <input type="text" id="nickname-input" placeholder="입력하기" autocomplete="off" />
                    </div>
                    <div class="instruction">엔터를 눌러 완료</div>
                </div>
            `;
        }
    }

    window.MugRPG.NicknameInputScene = NicknameInputScene;
})();
