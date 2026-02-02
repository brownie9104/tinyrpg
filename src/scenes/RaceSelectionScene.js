(function () {
    class RaceSelectionScene {
        constructor(sceneManager) {
            this.sceneManager = sceneManager;
            this.races = [
                { id: 'warrior', name: 'Warrior', description: 'Melee (Slash, Whirlwind)' },
                { id: 'archer', name: 'Archer', description: 'Ranged (Bow, Multi-Shot)' },
                { id: 'mage', name: 'Mage', description: 'Magic (Fireball, Meteor)' }
            ];
            this.selectedindex = 0;
        }

        enter() {
            console.log("Entered Race Selection");
            this.setupDOM();
        }

        exit() {
            console.log("Exited Race Selection");
        }

        handleInput(event) {
            if (event.key === "ArrowUp") {
                this.selectedindex = (this.selectedindex - 1 + this.races.length) % this.races.length;
                this.updateDOM();
            } else if (event.key === "ArrowDown") {
                this.selectedindex = (this.selectedindex + 1) % this.races.length;
                this.updateDOM();
            } else if (event.key === "Enter") {
                const selectedRace = this.races[this.selectedindex];
                console.log("Selected Race:", selectedRace.name);
                this.sceneManager.changeScene(new window.MugRPG.NicknameInputScene(this.sceneManager, selectedRace));
            }
        }

        update(dt) {
            // No real-time updates needed
        }

        render() {
            // Only update on input
        }

        setupDOM() {
            // Initial render
            this.updateDOM();
        }

        updateDOM() {
            const uiLayer = document.getElementById("ui-layer");
            const listHtml = this.races.map((race, index) => {
                const activeClass = index === this.selectedindex ? 'active' : '';
                return `<div class="menu-option ${activeClass}">${race.name} - ${race.description}</div>`;
            }).join('');

            uiLayer.innerHTML = `
                <div class="scene-container race-selection">
                    <h2 class="scene-title">당신의 종족은?</h2>
                    <div class="menu-options">
                        ${listHtml}
                    </div>
                </div>
            `;
        }
    }

    window.MugRPG.RaceSelectionScene = RaceSelectionScene;
})();
