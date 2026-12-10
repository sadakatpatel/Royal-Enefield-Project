const ProductPage = {
    init() {
        this.initGallery();
        this.init360Viewer();
    },

    initGallery() {
        const mainImage = document.getElementById('product-gallery-main-image');
        const thumbs = document.querySelectorAll('.product-gallery-thumb');
        if (!mainImage || !thumbs.length) return;

        thumbs.forEach(thumb => {
            thumb.addEventListener('click', () => {
                thumbs.forEach(item => item.classList.remove('active'));
                thumb.classList.add('active');
                mainImage.src = thumb.dataset.image;
            });
        });
    },

    init360Viewer() {
        const viewer = document.getElementById('product-360-viewer');
        const image = document.getElementById('product-360-image');
        const status = document.getElementById('product-360-status');
        const leftButton = document.getElementById('product-360-left');
        const rightButton = document.getElementById('product-360-right');
        const openButton = document.getElementById('product-open-360');
        if (!viewer || !image || !status) return;

        const config = {
            prefix: viewer.dataset.framePrefix,
            suffix: viewer.dataset.frameSuffix,
            start: Number(viewer.dataset.frameStart),
            pad: Number(viewer.dataset.framePad),
            count: Number(viewer.dataset.frameCount)
        };
        let frame = config.start;
        let dragging = false;
        let dragStartX = 0;
        let dragStartFrame = frame;

        if (!config.prefix) {
            console.error('Product 360 frame prefix is missing');
            return;
        }

        const frameUrl = frameNumber => {
            const number = String(frameNumber).padStart(config.pad, '0');
            return `${config.prefix}${number}${config.suffix}`;
        };

        const loadFrame = nextFrame => {
            frame = ((nextFrame - config.start) % config.count + config.count) % config.count + config.start;
            const url = frameUrl(frame);
            image.onload = () => {
                status.textContent = `Frame ${frame - config.start + 1} / ${config.count}`;
            };
            image.onerror = () => {
                console.error(`Unable to load product 360 frame: ${url}`);
                status.textContent = 'Frame unavailable';
            };
            image.src = url;
        };

        leftButton?.addEventListener('click', () => loadFrame(frame - 1));
        rightButton?.addEventListener('click', () => loadFrame(frame + 1));

        viewer.addEventListener('pointerdown', event => {
            dragging = true;
            dragStartX = event.clientX;
            dragStartFrame = frame;
            viewer.setPointerCapture(event.pointerId);
        });

        viewer.addEventListener('pointermove', event => {
            if (!dragging) return;
            const step = Math.round((event.clientX - dragStartX) / 14);
            loadFrame(dragStartFrame + step);
        });

        viewer.addEventListener('pointerup', () => {
            dragging = false;
        });

        viewer.addEventListener('pointercancel', () => {
            dragging = false;
        });

        openButton?.addEventListener('click', () => {
            viewer.scrollIntoView({ behavior: 'smooth', block: 'center' });
        });

        loadFrame(frame);
    }
};

document.addEventListener('DOMContentLoaded', () => ProductPage.init());
