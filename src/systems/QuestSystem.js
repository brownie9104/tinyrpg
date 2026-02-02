(function () {
    // Quests are now in src/data/QuestData.js
    // window.MugRPG.Data.Quests

    class QuestSystem {
        static get(id) {
            const quests = window.MugRPG.Data.Quests || {};
            return quests[id] ? JSON.parse(JSON.stringify(quests[id])) : null;
        }

        static checkProgress(player, target, type = 'kill') {
            player.quests.forEach(q => {
                if (q.completed) return;

                if (type === 'kill' && (!q.type || q.type === 'kill')) {
                    if (q.target === target) {
                        q.progress = (q.progress || 0) + 1;
                    }
                } else if (type === 'collect' && q.type === 'collect') {
                    // Check all collect quests or specific target?
                    // target param is item ID if type is collect
                    if (q.target === target) {
                        const item = player.inventory.find(i => i.id === q.target);
                        q.progress = item ? (item.count || 1) : 0;
                    }
                }

                if (q.progress >= q.count) {
                    q.completed = true;
                }
            });
        }
    }

    // window.MugRPG.Quests = Quests; // Removed
    window.MugRPG.QuestSystem = QuestSystem;
})();
