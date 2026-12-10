let heroScene, heroCamera, heroRenderer, heroModel, heroAnimationId;
let modalScene, modalCamera, modalRenderer, modalModel, modalAnimationId;
let detailScene, detailCamera, detailRenderer, detailModel, detailAnimationId;

const bikeModels = {
    'classic350': {
        path: '/static/models/classic350.glb',
        position: { x: 0, y: -0.5, z: 0 },
        scale: 1.5,
        rotation: { x: 0, y: Math.PI / 6, z: 0 }
    },
    'bullet350': {
        path: '/static/models/bullet350.glb',
        position: { x: 0, y: -0.5, z: 0 },
        scale: 1.5,
        rotation: { x: 0, y: Math.PI / 6, z: 0 }
    },
    'hunter350': {
        path: '/static/models/hunter350.glb',
        position: { x: 0, y: -0.5, z: 0 },
        scale: 1.5,
        rotation: { x: 0, y: Math.PI / 6, z: 0 }
    }
};

async function loadGLTFModel(path) {
    return new Promise((resolve, reject) => {
        if (typeof THREE === 'undefined') {
            reject(new Error('Three.js not loaded'));
            return;
        }

        const loader = new THREE.GLTFLoader();
        loader.load(
            path,
            (gltf) => resolve(gltf),
            (xhr) => console.log(`${path} ${(xhr.loaded / xhr.total * 100)}% loaded`),
            (error) => reject(error)
        );
    });
}

function createScene(canvas, width, height) {
    const scene = new THREE.Scene();
    
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
    camera.position.set(0, 1, 3);
    
    const renderer = new THREE.WebGLRenderer({
        canvas: canvas,
        antialias: true,
        alpha: true
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    scene.add(ambientLight);

    const mainLight = new THREE.DirectionalLight(0xffffff, 1);
    mainLight.position.set(5, 10, 7);
    mainLight.castShadow = true;
    mainLight.shadow.mapSize.width = 2048;
    mainLight.shadow.mapSize.height = 2048;
    mainLight.shadow.camera.near = 0.5;
    mainLight.shadow.camera.far = 50;
    mainLight.shadow.camera.left = -10;
    mainLight.shadow.camera.right = 10;
    mainLight.shadow.camera.top = 10;
    mainLight.shadow.camera.bottom = -10;
    scene.add(mainLight);

    const fillLight = new THREE.DirectionalLight(0xffd700, 0.3);
    fillLight.position.set(-5, 5, -5);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xffffff, 0.4);
    rimLight.position.set(0, -5, -10);
    scene.add(rimLight);

    const groundGeometry = new THREE.PlaneGeometry(20, 20);
    const groundMaterial = new THREE.ShadowMaterial({ opacity: 0.15 });
    const ground = new THREE.Mesh(groundGeometry, groundMaterial);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -1;
    ground.receiveShadow = true;
    scene.add(ground);

    return { scene, camera, renderer };
}

function setupModel(model, config) {
    model.scene.traverse((child) => {
        if (child.isMesh) {
            child.castShadow = true;
            child.receiveShadow = true;
            
            if (child.material) {
                const materials = Array.isArray(child.material) ? child.material : [child.material];
                materials.forEach(mat => {
                    if (mat.isMeshStandardMaterial || mat.isMeshPhysicalMaterial) {
                        mat.metalness = Math.min(mat.metalness || 0, 0.7);
                        mat.roughness = Math.max(mat.roughness || 0.5, 0.3);
                        mat.envMapIntensity = mat.envMapIntensity || 1;
                    }
                });
            }
        }
    });

    model.scene.position.set(config.position.x, config.position.y, config.position.z);
    model.scene.scale.setScalar(config.scale);
    model.scene.rotation.set(config.rotation.x, config.rotation.y, config.rotation.z);

    const box = new THREE.Box3().setFromObject(model.scene);
    const center = box.getCenter(new THREE.Vector3());
    model.scene.position.sub(center);

    return model.scene;
}

async function initHero3D() {
    const canvas = document.getElementById('hero-3d-canvas');
    if (!canvas) return;

    const container = canvas.parentElement;
    const width = 500;
    const height = 500;

    try {
        const { scene, camera, renderer } = createScene(canvas, width, height);
        heroScene = scene;
        heroCamera = camera;
        heroRenderer = renderer;

        const gltf = await loadGLTFModel('/static/models/classic350.glb');
        heroModel = setupModel(gltf, bikeModels.classic350);
        heroScene.add(heroModel);

        animateHero();
    } catch (error) {
        console.error('Hero 3D init error:', error);
        canvas.style.display = 'none';
    }
}

function animateHero() {
    if (!heroScene || !heroRenderer || !heroCamera) return;

    heroAnimationId = requestAnimationFrame(animateHero);

    if (heroModel) {
        heroModel.rotation.y += 0.002;
    }

    heroRenderer.render(heroScene, heroCamera);
}

async function initModal3D(modelUrl, bikeName) {
    const canvas = document.getElementById('modal-3d-canvas');
    const title = document.getElementById('modal-title');
    const modal = document.getElementById('model-3d-modal');

    if (!canvas || !modal) return;

    title.textContent = bikeName;
    modal.hidden = false;
    document.body.style.overflow = 'hidden';

    const container = canvas.parentElement;
    const width = container.clientWidth;
    const height = container.clientHeight;

    try {
        if (modalRenderer) {
            modalRenderer.dispose();
        }

        const { scene, camera, renderer } = createScene(canvas, width, height);
        modalScene = scene;
        modalCamera = camera;
        modalRenderer = renderer;

        const modelKey = Object.keys(bikeModels).find(key => modelUrl.includes(key));
        const config = modelKey ? bikeModels[modelKey] : bikeModels.classic350;

        const gltf = await loadGLTFModel(config.path);
        modalModel = setupModel(gltf, config);
        modalScene.add(modalModel);

        animateModal();

        setupModalControls();
    } catch (error) {
        console.error('Modal 3D init error:', error);
    }
}

function animateModal() {
    if (!modalScene || !modalRenderer || !modalCamera) return;

    modalAnimationId = requestAnimationFrame(animateModal);

    if (modalModel) {
        modalModel.rotation.y += 0.005;
    }

    modalRenderer.render(modalScene, modalCamera);
}

function setupModalControls() {
    const rotateLeft = document.getElementById('rotate-left');
    const rotateRight = document.getElementById('rotate-right');
    const resetView = document.getElementById('reset-view');
    const modal = document.getElementById('model-3d-modal');
    const closeBtn = modal?.querySelector('.modal-close');
    const overlay = modal?.querySelector('.modal-overlay');

    const cleanup = () => {
        if (modalAnimationId) cancelAnimationFrame(modalAnimationId);
        if (modalRenderer) {
            modalRenderer.dispose();
            modalRenderer = null;
        }
        modalScene = null;
        modalCamera = null;
        modalModel = null;
        modal.hidden = true;
        document.body.style.overflow = '';
        
        rotateLeft?.removeEventListener('click', rotateLeftHandler);
        rotateRight?.removeEventListener('click', rotateRightHandler);
        resetView?.removeEventListener('click', resetViewHandler);
        closeBtn?.removeEventListener('click', closeHandler);
        overlay?.removeEventListener('click', closeHandler);
    };

    const rotateLeftHandler = () => {
        if (modalModel) modalModel.rotation.y -= Math.PI / 6;
    };

    const rotateRightHandler = () => {
        if (modalModel) modalModel.rotation.y += Math.PI / 6;
    };

    const resetViewHandler = () => {
        if (modalModel) {
            modalModel.rotation.y = bikeModels.classic350.rotation.y;
        }
    };

    const closeHandler = cleanup;

    rotateLeft?.addEventListener('click', rotateLeftHandler);
    rotateRight?.addEventListener('click', rotateRightHandler);
    resetView?.addEventListener('click', resetViewHandler);
    closeBtn?.addEventListener('click', closeHandler);
    overlay?.addEventListener('click', closeHandler);

    modal?.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') cleanup();
    });
}

async function initBikeDetail3D(modelUrl, bikeName) {
    const canvas = document.getElementById('bike-detail-3d-canvas');
    if (!canvas) return;

    const container = canvas.parentElement;
    const width = container.clientWidth;
    const height = container.clientHeight;

    try {
        if (detailRenderer) {
            detailRenderer.dispose();
        }

        const { scene, camera, renderer } = createScene(canvas, width, height);
        detailScene = scene;
        detailCamera = camera;
        detailRenderer = renderer;

        const modelKey = Object.keys(bikeModels).find(key => modelUrl.includes(key));
        const config = modelKey ? bikeModels[modelKey] : bikeModels.classic350;

        const gltf = await loadGLTFModel(config.path);
        detailModel = setupModel(gltf, config);
        detailScene.add(detailModel);

        animateDetail();
        setupDetailControls();
    } catch (error) {
        console.error('Detail 3D init error:', error);
    }
}

function animateDetail() {
    if (!detailScene || !detailRenderer || !detailCamera) return;

    detailAnimationId = requestAnimationFrame(animateDetail);

    if (detailModel) {
        detailModel.rotation.y += 0.003;
    }

    detailRenderer.render(detailScene, detailCamera);
}

function setupDetailControls() {
    const rotateLeft = document.getElementById('detail-rotate-left');
    const rotateRight = document.getElementById('detail-rotate-right');
    const resetView = document.getElementById('detail-reset-view');

    rotateLeft?.addEventListener('click', () => {
        if (detailModel) detailModel.rotation.y -= Math.PI / 6;
    });

    rotateRight?.addEventListener('click', () => {
        if (detailModel) detailModel.rotation.y += Math.PI / 6;
    });

    resetView?.addEventListener('click', () => {
        if (detailModel) {
            detailModel.rotation.y = bikeModels.classic350.rotation.y;
        }
    });
}

function initBikeCards3D() {
    document.querySelectorAll('.view-3d-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const modelUrl = btn.dataset.modelUrl;
            const bikeName = btn.dataset.bikeName;
            initModal3D(modelUrl, bikeName);
        });
    });
}

function initColorSelector() {
    const colorOptions = document.querySelectorAll('.color-option');
    colorOptions.forEach(option => {
        option.addEventListener('click', () => {
            colorOptions.forEach(o => o.classList.remove('active'));
            option.classList.add('active');
            
            const colorName = option.dataset.color;
            console.log('Selected color:', colorName);
        });
    });
}

function loadRelatedBikes(currentBikeId) {
    const grid = document.getElementById('related-grid');
    if (!grid) return;

    fetch('/api/bikes')
        .then(res => res.json())
        .then(bikes => {
            const related = bikes.filter(b => b.id !== currentBikeId).slice(0, 3);
            grid.innerHTML = related.map(bike => `
                <article class="bike-card animate-on-scroll">
                    <div class="bike-card-image">
                        <img src="${bike.image_url}" alt="${bike.name}" loading="lazy">
                        <div class="bike-card-overlay">
                            <a href="/bike/${bike.id}" class="btn btn-primary">View Details</a>
                            <button class="btn btn-secondary view-3d-btn" 
                                    data-model-url="${bike.model_3d_url}" 
                                    data-bike-name="${bike.name}"
                                    aria-label="View ${bike.name} in 3D">
                                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                    <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"></path>
                                    <polyline points="3.27 6.96 12 12.01 20.73 6.96"></polyline>
                                    <line x1="12" y1="22.08" x2="12" y2="12"></line>
                                </svg>
                                3D View
                            </button>
                        </div>
                    </div>
                    <div class="bike-card-content">
                        <h3 class="bike-card-title">${bike.name}</h3>
                        <p class="bike-card-model">${bike.model}</p>
                        <div class="bike-card-price">
                            <span class="price">₹${bike.price.toLocaleString()}</span>
                            <span class="price-label">Ex-showroom</span>
                        </div>
                    </div>
                </article>
            `).join('');

            initBikeCards3D();
            
            const observer = new IntersectionObserver((entries) => {
                entries.forEach(entry => {
                    if (entry.isIntersecting) {
                        entry.target.classList.add('visible');
                        observer.unobserve(entry.target);
                    }
                });
            }, { threshold: 0.1 });

            grid.querySelectorAll('.animate-on-scroll').forEach(el => observer.observe(el));
        })
        .catch(err => console.error('Failed to load related bikes:', err));
}

function initModelFilters() {
    const filterBtns = document.querySelectorAll('.filter-btn[data-filter]');
    const modelCards = document.querySelectorAll('.model-card[data-category]');

    filterBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            filterBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');

            const filter = btn.dataset.filter;
            modelCards.forEach(card => {
                if (filter === 'all' || card.dataset.category.includes(filter)) {
                    card.style.display = 'block';
                    requestAnimationFrame(() => card.style.opacity = '1');
                } else {
                    card.style.opacity = '0';
                    setTimeout(() => card.style.display = 'none', 300);
                }
            });
        });
    });
}

window.initHero3D = initHero3D;
window.initModal3D = initModal3D;
window.initBikeDetail3D = initBikeDetail3D;
window.initBikeCards3D = initBikeCards3D;
window.initColorSelector = initColorSelector;
window.loadRelatedBikes = loadRelatedBikes;
window.initModelFilters = initModelFilters;