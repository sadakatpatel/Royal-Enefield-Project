const GalleryPage = {
    imageItems: [],
    currentIndex: 0,
    zoomLevel: 1,

    init() {
        this.cacheImageItems();
        this.initFilters();
        this.initLightbox();
        this.initVideoLightbox();
    },

    cacheImageItems() {
        this.imageItems = Array.from(document.querySelectorAll('.gallery-card-button'))
            .filter(button => !button.closest('[data-category]')?.classList.contains('hidden'))
            .map(button => {
                let colours = [];
                if (button.dataset.colours) {
                    try {
                        colours = JSON.parse(button.dataset.colours);
                    } catch (error) {
                        console.error(`Unable to parse colours for ${button.dataset.title}`, error);
                    }
                }

                return {
                    src: button.dataset.image,
                    title: button.dataset.title,
                    alt: button.querySelector('img')?.alt || button.dataset.title,
                    colours
                };
            });
    },

    initFilters() {
        const buttons = document.querySelectorAll('.gallery-filter-btn');
        const sections = document.querySelectorAll('[data-gallery-section]');
        const cards = document.querySelectorAll('[data-category]');

        buttons.forEach(button => {
            button.addEventListener('click', () => {
                buttons.forEach(item => item.classList.remove('active'));
                button.classList.add('active');
                const filter = button.dataset.filter;

                cards.forEach(card => {
                    card.classList.toggle('hidden', filter !== 'all' && card.dataset.category !== filter);
                });

                sections.forEach(section => {
                    const hasVisibleCards = [...section.querySelectorAll('[data-category]')]
                        .some(card => !card.classList.contains('hidden'));
                    section.classList.toggle('hidden', filter !== 'all' && !hasVisibleCards);
                });

                this.cacheImageItems();
            });
        });
    },

    initLightbox() {
        const lightbox = document.getElementById('gallery-lightbox');
        const stage = document.getElementById('gallery-lightbox-stage');
        const image = document.getElementById('gallery-lightbox-image');
        const title = document.getElementById('gallery-lightbox-title');
        const count = document.getElementById('gallery-lightbox-count');
        const closeButton = lightbox?.querySelector('.gallery-lightbox-close');
        const prevButton = lightbox?.querySelector('.gallery-lightbox-prev');
        const nextButton = lightbox?.querySelector('.gallery-lightbox-next');
        const zoomIn = document.getElementById('gallery-zoom-in');
        const zoomOut = document.getElementById('gallery-zoom-out');
        const zoomReset = document.getElementById('gallery-zoom-reset');
        const zoomValue = document.getElementById('gallery-zoom-value');
        const modelColoursPanel = document.getElementById('gallery-lightbox-model-colours');
        const selectedColour = document.getElementById('gallery-lightbox-selected-colour');
        const colourOptions = document.getElementById('gallery-lightbox-colour-options');
        if (!lightbox || !stage || !image || !title || !count || !closeButton) return;

        const applyZoom = () => {
            image.style.transform = `scale(${this.zoomLevel})`;
            image.style.cursor = this.zoomLevel > 1 ? 'zoom-out' : 'zoom-in';
            if (zoomValue) zoomValue.textContent = `${Math.round(this.zoomLevel * 100)}%`;
        };

        const resetZoom = () => {
            this.zoomLevel = 1;
            applyZoom();
        };

        const render = () => {
            const item = this.imageItems[this.currentIndex];
            if (!item) return;
            const firstColourImage = item.colours?.[0]?.[2] || item.src;
            image.src = firstColourImage;
            image.alt = item.alt;
            image.style.filter = '';
            title.textContent = item.title;
            count.textContent = `${this.currentIndex + 1} / ${this.imageItems.length}`;

            if (modelColoursPanel && selectedColour && colourOptions) {
                const hasColours = Array.isArray(item.colours) && item.colours.length > 0;
                modelColoursPanel.hidden = !hasColours;
                colourOptions.replaceChildren();

                if (hasColours) {
                    selectedColour.textContent = item.colours[0][0];
                    item.colours.forEach((colour, colourIndex) => {
                        const button = document.createElement('button');
                        button.type = 'button';
                        button.className = 'gallery-lightbox-colour';
                        button.classList.toggle('active', colourIndex === 0);
                        button.style.setProperty('--colour', colour[1]);
                        button.setAttribute('aria-label', `Select ${colour[0]} colour`);

                        const swatch = document.createElement('i');
                        const label = document.createElement('span');
                        label.textContent = colour[0];
                        button.append(swatch, label);
                        button.addEventListener('click', () => {
                            colourOptions.querySelectorAll('.gallery-lightbox-colour')
                                .forEach(option => option.classList.remove('active'));
                            button.classList.add('active');
                            selectedColour.textContent = colour[0];
                            image.alt = `${item.alt} — ${colour[0]}`;
                            image.src = colour[2];
                            image.style.filter = '';
                        });
                        colourOptions.appendChild(button);
                    });
                }
            }
            resetZoom();
        };

        const open = index => {
            this.currentIndex = index;
            render();
            lightbox.classList.add('open');
            lightbox.setAttribute('aria-hidden', 'false');
            document.body.style.overflow = 'hidden';
            closeButton.focus();
        };

        const close = () => {
            lightbox.classList.remove('open');
            lightbox.setAttribute('aria-hidden', 'true');
            document.body.style.overflow = '';
            image.src = '';
            resetZoom();
        };

        const navigate = direction => {
            if (!this.imageItems.length) return;
            this.currentIndex = (this.currentIndex + direction + this.imageItems.length) % this.imageItems.length;
            render();
        };

        document.querySelectorAll('.gallery-card-button').forEach(button => {
            button.addEventListener('click', () => {
                const currentItem = {
                    src: button.dataset.image,
                    title: button.dataset.title,
                    alt: button.querySelector('img')?.alt || button.dataset.title
                };
                const index = this.imageItems.findIndex(item => item.src === currentItem.src && item.title === currentItem.title);
                open(index >= 0 ? index : 0);
            });
        });

        closeButton.addEventListener('click', close);
        prevButton?.addEventListener('click', () => navigate(-1));
        nextButton?.addEventListener('click', () => navigate(1));
        zoomIn?.addEventListener('click', () => {
            this.zoomLevel = Math.min(this.zoomLevel + 0.25, 3);
            applyZoom();
        });
        zoomOut?.addEventListener('click', () => {
            this.zoomLevel = Math.max(this.zoomLevel - 0.25, 1);
            applyZoom();
        });
        zoomReset?.addEventListener('click', resetZoom);
        image.addEventListener('click', () => {
            this.zoomLevel = this.zoomLevel === 1 ? 2 : 1;
            applyZoom();
        });

        lightbox.addEventListener('click', event => {
            if (event.target === lightbox || event.target === stage) close();
        });

        document.addEventListener('keydown', event => {
            if (!lightbox.classList.contains('open')) return;
            if (event.key === 'Escape') close();
            if (event.key === 'ArrowLeft') navigate(-1);
            if (event.key === 'ArrowRight') navigate(1);
            if (event.key === '+' || event.key === '=') {
                this.zoomLevel = Math.min(this.zoomLevel + 0.25, 3);
                applyZoom();
            }
            if (event.key === '-') {
                this.zoomLevel = Math.max(this.zoomLevel - 0.25, 1);
                applyZoom();
            }
        });
    },

    initVideoLightbox() {
        const lightbox = document.getElementById('gallery-video-lightbox');
        const frame = document.getElementById('gallery-video-frame');
        const closeButton = lightbox?.querySelector('.gallery-video-close');
        if (!lightbox || !frame || !closeButton) return;

        const close = () => {
            lightbox.classList.remove('open');
            lightbox.setAttribute('aria-hidden', 'true');
            document.body.style.overflow = '';
            frame.src = '';
        };

        document.querySelectorAll('.gallery-video-button').forEach(button => {
            button.addEventListener('click', () => {
                frame.src = button.dataset.video;
                frame.title = button.dataset.title;
                lightbox.classList.add('open');
                lightbox.setAttribute('aria-hidden', 'false');
                document.body.style.overflow = 'hidden';
                closeButton.focus();
            });
        });

        closeButton.addEventListener('click', close);
        lightbox.addEventListener('click', event => {
            if (event.target === lightbox) close();
        });
        document.addEventListener('keydown', event => {
            if (event.key === 'Escape' && lightbox.classList.contains('open')) close();
        });
    }
};

document.addEventListener('DOMContentLoaded', () => GalleryPage.init());
