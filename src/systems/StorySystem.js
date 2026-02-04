(function () {
    class StorySystem {
        static getStep(id) {
            const steps = window.MugRPG.Data.Story.Steps || {};
            return steps[id] ? JSON.parse(JSON.stringify(steps[id])) : null;
        }

        static getCurrentStep(player) {
            return StorySystem.getStep(player.storyStep);
        }

        static checkProgress(player, context) {
            const step = StorySystem.getCurrentStep(player);
            if (!step) return false;

            // Check Trigger Type
            if (step.trigger !== context.type) return false;

            // Check Target
            if (step.target && step.target !== context.target) return false;

            // Update Progress
            let updated = false;

            // If it's a count-based objective (kill N monsters)
            if (step.count) {
                player.storyProgress = (player.storyProgress || 0) + 1;
                updated = true;
                if (player.storyProgress >= step.count) {
                    StorySystem.completeStep(player, step);
                    return true;
                }
            } else {
                // Single action (talk to NPC)
                StorySystem.completeStep(player, step);
                return true;
            }

            return updated; // Progress updated but not completed
        }

        static completeStep(player, step) {
            if (window.Game && window.Game.sceneManager && window.Game.sceneManager.currentScene) {
                const scene = window.Game.sceneManager.currentScene;
                scene.log(`[Story] ${step.title} Completed!`);

                // Give Rewards
                if (step.reward) {
                    if (step.reward.exp) {
                        player.gainExp(step.reward.exp);
                        scene.log(`Received ${step.reward.exp} EXP.`);
                    }
                    if (step.reward.gold) {
                        player.gold += step.reward.gold;
                        scene.log(`Received ${step.reward.gold} Gold.`);
                    }
                    if (step.reward.item) {
                        const itemBase = window.MugRPG.ItemSystem.createItem(step.reward.item);
                        if (itemBase) {
                            itemBase.count = step.reward.itemCount || 1;
                            player.addItem(itemBase);
                            scene.log(`Received ${itemBase.name} x${itemBase.count}.`);
                        }
                    }
                }

                // Play Sound/VFX
                if (scene.vfx) {
                    scene.vfx.playEffect('levelup', player.x, player.y); // Reuse levelup for now
                }
            }

            // Advance
            player.storyStep = step.nextId;
            player.storyProgress = 0; // Reset progress for next step

            // Check if next step is auto-trigger? (e.g. dialogue immediately?)
            // For now, wait for player action.

            // Log new objective
            const nextStep = StorySystem.getCurrentStep(player);
            if (nextStep && window.Game && window.Game.sceneManager && window.Game.sceneManager.currentScene) {
                window.Game.sceneManager.currentScene.log(`[New Objective] ${nextStep.description}`);
            }
        }
    }

    window.MugRPG.StorySystem = StorySystem;
})();
