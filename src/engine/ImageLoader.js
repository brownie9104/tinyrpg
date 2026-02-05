(function () {
    class ImageLoader {
        constructor() {
            this.images = {};
            this.loading = 0;
            this.loaded = 0;
            this.errors = 0;
        }

        loadAll(callback) {
            const resources = window.MugRPG.Data.Resources;
            if (!resources || !resources.sheets) {
                if (callback) callback();
                return;
            }

            const sheets = resources.sheets;
            const keys = Object.keys(sheets);

            if (keys.length === 0) {
                if (callback) callback();
                return;
            }

            this.loading = keys.length;

            keys.forEach(key => {
                const src = sheets[key];
                const img = new Image();
                img.src = src;

                img.onload = () => {
                    this.images[key] = img;
                    this.loaded++;
                    this.checkDone(callback);
                };

                img.onerror = () => {
                    console.error(`Failed to load image: ${src}`);
                    this.errors++;
                    this.loaded++; // Count as handled to allow game start
                    this.checkDone(callback);
                };
            });
        }

        checkDone(callback) {
            if (this.loaded === this.loading) {
                console.log(`Asset Loading Complete. Success: ${this.loaded - this.errors}, Errors: ${this.errors}`);
                if (callback) callback();
            }
        }

        get(key) {
            return this.images[key];
        }
    }

    window.MugRPG.ImageLoader = new ImageLoader();
})();
