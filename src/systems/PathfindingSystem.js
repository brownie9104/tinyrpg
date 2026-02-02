(function () {
    class PathfindingSystem {
        /**
         * Finds a path from (sx, sy) to (tx, ty) on the given map.
         * @param {number} sx - Start X
         * @param {number} sy - Start Y
         * @param {number} tx - Target X
         * @param {number} ty - Target Y
         * @param {object} map - GameMap instance (must have isPassable)
         * @returns {Array<{x,y}>} - Array of coordinate objects, excluding the start position. Empty if no path.
         */
        static findPath(sx, sy, tx, ty, map) {
            const passableCallback = (x, y) => {
                if (x === sx && y === sy) return true; // Start node is always passable
                return map.isPassable(x, y);
            };

            // Topology 4: Cardinal directions only
            const astar = new ROT.Path.AStar(tx, ty, passableCallback, { topology: 4 });
            const path = [];

            astar.compute(sx, sy, (x, y) => {
                path.push({ x, y });
            });

            // ROT.js includes the start position in the path. Remove it.
            if (path.length > 0) {
                path.shift();
            }

            return path;
        }
    }

    // Expose Global
    window.MugRPG = window.MugRPG || {};
    window.MugRPG.PathfindingSystem = PathfindingSystem;
})();
