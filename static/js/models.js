const ModelsPage = {
    compareSelection: [],

    init() {
        this.initFilters();
        this.initPurposeFinder();
        this.initComparison();
        this.init360Viewer();
        this.initReveal();
    },

    initFilters() {
        const buttons = document.querySelectorAll('.models-filter-btn');
        const cards = document.querySelectorAll('.model-showcase-card');

        buttons.forEach(button => {
            button.addEventListener('click', () => {
                buttons.forEach(item => item.classList.remove('active'));
                button.classList.add('active');
                const filter = button.dataset.filter;

                cards.forEach(card => {
                    const visible = filter === 'all' || card.dataset.category === filter;
                    card.classList.toggle('hidden', !visible);
                });
            });
        });
    },

    initPurposeFinder() {
        const buttons = document.querySelectorAll('.purpose-options button');
        const result = document.getElementById('purpose-result');
        const resultTitle = result?.querySelector('h3');
        const resultText = result?.querySelector('p');
        const resultLink = result?.querySelector('.purpose-result-btn');
        if (!result || !resultTitle || !resultText || !resultLink) return;

        const recommendations = {
            city: {
                name: 'Hunter 350',
                text: 'Light, agile and easy to manoeuvre—best for daily city rides and quick escapes.'
            },
            touring: {
                name: 'Bullet 350',
                text: 'A familiar road presence, relaxed control and classic character for long journeys.'
            },
            heritage: {
                name: 'Classic 350',
                text: 'Timeless styling, refined performance and the iconic Royal Enfield character.'
            }
        };

        buttons.forEach(button => {
            button.addEventListener('click', () => {
                buttons.forEach(item => item.classList.remove('active'));
                button.classList.add('active');
                const recommendation = recommendations[button.dataset.purpose];
                const card = [...document.querySelectorAll('.model-showcase-card')]
                    .find(item => item.dataset.name === recommendation.name);

                resultTitle.textContent = recommendation.name;
                resultText.textContent = recommendation.text;
                resultLink.href = card?.querySelector('.model-primary-btn')?.href || '#model-range';
                result.scrollIntoView({ behavior: 'smooth', block: 'center' });
            });
        });
    },

    initComparison() {
        const buttons = document.querySelectorAll('.model-compare-add');
        const clearButton = document.getElementById('compare-clear');
        const table = document.getElementById('compare-table');
        if (!table) return;

        const render = () => {
            const headerCells = table.tHead.rows[0].cells;
            const rows = table.tBodies[0].rows;

            for (let index = 0; index < 3; index += 1) {
                const cell = headerCells[index + 1];
                const bike = this.compareSelection[index];
                cell.textContent = bike ? bike.name : 'Select a model';
                cell.classList.toggle('compare-empty', !bike);
            }

            const fields = ['price', 'engine', 'power', 'torque', 'mileage', 'weight', 'seat'];
            rows.forEach((row, rowIndex) => {
                for (let index = 0; index < 3; index += 1) {
                    const bike = this.compareSelection[index];
                    const cell = row.cells[index + 1];
                    if (!bike) {
                        cell.textContent = '—';
                    } else if (fields[rowIndex] === 'price') {
                        cell.textContent = `₹${Number(bike.price).toLocaleString('en-IN')}`;
                    } else {
                        cell.textContent = bike[fields[rowIndex]] || '—';
                    }
                }
            });
        };

        buttons.forEach(button => {
            button.addEventListener('click', () => {
                const card = button.closest('.model-showcase-card');
                const id = button.dataset.bikeId;
                const existingIndex = this.compareSelection.findIndex(bike => bike.id === id);

                if (existingIndex >= 0) {
                    this.compareSelection.splice(existingIndex, 1);
                    button.classList.remove('selected');
                    button.textContent = '+ Compare';
                } else if (this.compareSelection.length < 3) {
                    this.compareSelection.push({
                        id,
                        name: card.dataset.name,
                        price: card.dataset.price,
                        engine: `${card.dataset.engine} cc`,
                        power: card.dataset.power,
                        torque: card.dataset.torque,
                        mileage: card.dataset.mileage,
                        weight: card.dataset.weight,
                        seat: card.dataset.seat
                    });
                    button.classList.add('selected');
                    button.textContent = 'Added';
                } else {
                    window.alert('You can compare up to three motorcycles.');
                }
                render();
            });
        });

        clearButton?.addEventListener('click', () => {
            this.compareSelection = [];
            buttons.forEach(button => {
                button.classList.remove('selected');
                button.textContent = '+ Compare';
            });
            render();
        });
    },

    init360Viewer() {
        const modal = document.getElementById('models-360-modal');
        const stage = document.getElementById('models-360-stage');
        const image = document.getElementById('models-360-image');
        const title = document.getElementById('models-360-title');
        const status = document.getElementById('models-360-status');
        const closeButton = modal?.querySelector('.models-360-close');
        const leftButton = document.getElementById('models-360-left');
        const rightButton = document.getElementById('models-360-right');
        if (!modal || !stage || !image || !title || !status || !closeButton) return;

        let config = null;
        let frame = 1;
        let dragging = false;
        let dragStartX = 0;
        let dragStartFrame = 1;

        const frameUrl = frameNumber => {
            const number = String(frameNumber).padStart(config.framePad, '0');
            return `${config.prefix}${number}${config.suffix}`;
        };

        const loadFrame = nextFrame => {
            if (!config) return;
            frame = ((nextFrame - config.start) % config.count + config.count) % config.count + config.start;
            const url = frameUrl(frame);
            image.onload = () => {
                status.textContent = `Frame ${frame - config.start + 1} / ${config.count}`;
            };
            image.onerror = () => {
                console.error(`Unable to load 360 frame: ${url}`);
                status.textContent = 'Frame unavailable';
            };
            image.src = url;
        };

        const open = button => {
            config = {
                prefix: button.dataset.framePrefix,
                suffix: button.dataset.frameSuffix,
                start: Number(button.dataset.frameStart),
                pad: Number(button.dataset.framePad),
                count: Number(button.dataset.frameCount)
            };
            if (!config.prefix) {
                console.error('360 frame prefix is missing');
                return;
            }
            title.textContent = button.dataset.bikeName;
            image.alt = `${button.dataset.bikeName} 360 degree view`;
            frame = config.start;
            loadFrame(frame);
            modal.classList.add('open');
            modal.setAttribute('aria-hidden', 'false');
            document.body.style.overflow = 'hidden';
            closeButton.focus();
        };

        const close = () => {
            modal.classList.remove('open');
            modal.setAttribute('aria-hidden', 'true');
            document.body.style.overflow = '';
            image.src = '';
        };

        document.querySelectorAll('.model-360-btn').forEach(button => {
            button.addEventListener('click', () => open(button));
        });

        closeButton.addEventListener('click', close);
        modal.addEventListener('click', event => {
            if (event.target === modal) close();
        });
        document.addEventListener('keydown', event => {
            if (event.key === 'Escape' && modal.classList.contains('open')) close();
        });

        leftButton?.addEventListener('click', () => loadFrame(frame - 1));
        rightButton?.addEventListener('click', () => loadFrame(frame + 1));

        stage.addEventListener('pointerdown', event => {
            dragging = true;
            dragStartX = event.clientX;
            dragStartFrame = frame;
            stage.setPointerCapture(event.pointerId);
        });

        stage.addEventListener('pointermove', event => {
            if (!dragging || !config) return;
            const step = Math.round((event.clientX - dragStartX) / 14);
            loadFrame(dragStartFrame + step);
        });

        stage.addEventListener('pointerup', () => {
            dragging = false;
        });

        stage.addEventListener('pointercancel', () => {
            dragging = false;
        });
    },

    initReveal() {
        const cards = document.querySelectorAll('.model-showcase-card');
        if (!cards.length) return;

        cards.forEach((card, index) => {
            card.style.transitionDelay = `${Math.min(index * 70, 210)}ms`;
        });
    }
};

document.addEventListener('DOMContentLoaded', () => ModelsPage.init());
