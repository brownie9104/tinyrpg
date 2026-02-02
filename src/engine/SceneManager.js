(function () {
    class SceneManager {
        constructor() {
            this.currentScene = null;
        }

        changeScene(scene) {
            if (this.currentScene) {
                this.currentScene.exit();
            }
            this.currentScene = scene;
            this.currentScene.enter();
        }

        update(dt) {
            if (this.currentScene && this.currentScene.update) {
                this.currentScene.update(dt);
            }
        }

        handleInput(event) {
            if (this.currentScene && this.currentScene.handleInput) {
                this.currentScene.handleInput(event);
            }
        }

        handleMouseInput(event) {
            if (this.currentScene && this.currentScene.handleMouseInput) {
                this.currentScene.handleMouseInput(event);
            }
        }

        render() {
            if (this.currentScene) {
                this.currentScene.render();
            }
        }
    }

    window.MugRPG.SceneManager = SceneManager;
})();
