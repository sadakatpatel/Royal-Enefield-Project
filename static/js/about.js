const AboutPage = {
    init() {
        this.initReveal();
        this.initGallery();
        this.initStats();
    },

    initReveal() {
        const items = document.querySelectorAll('.about-reveal');
        if (!items.length) return;

        if (!('IntersectionObserver' in window)) {
            items.forEach(item => item.classList.add('visible'));
            return;
        }

        const observer = new IntersectionObserver(entries => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('visible');
                    observer.unobserve(entry.target);
                }
            });
        }, { threshold: 0.12 });

        items.forEach(item => observer.observe(item));
    },

    initGallery() {
        const lightbox = document.getElementById('about-lightbox');
        const lightboxImage = lightbox?.querySelector('.about-lightbox-image');
        const closeButton = lightbox?.querySelector('.about-lightbox-close');
        if (!lightbox || !lightboxImage || !closeButton) return;

        const close = () => {
            lightbox.classList.remove('open');
            lightbox.setAttribute('aria-hidden', 'true');
            document.body.style.overflow = '';
            lightboxImage.src = '';
        };

        document.querySelectorAll('.about-gallery-item').forEach(item => {
            item.addEventListener('click', () => {
                lightboxImage.src = item.dataset.galleryImage;
                lightboxImage.alt = item.querySelector('img')?.alt || 'Royal Enfield gallery image';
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
    },

    initStats() {
        const stats = document.querySelectorAll('[data-about-count]');
        if (!stats.length) return;

        const animate = element => {
            const target = Number(element.dataset.aboutCount);
            const start = performance.now();
            const duration = 900;

            const tick = now => {
                const progress = Math.min((now - start) / duration, 1);
                element.textContent = Math.round(target * progress).toLocaleString();
                if (progress < 1) requestAnimationFrame(tick);
            };

            requestAnimationFrame(tick);
        };

        const observer = new IntersectionObserver(entries => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    animate(entry.target);
                    observer.unobserve(entry.target);
                }
            });
        }, { threshold: 0.5 });

        stats.forEach(stat => observer.observe(stat));
    }
};

document.addEventListener('DOMContentLoaded', () => AboutPage.init());
