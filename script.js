/* =====================================================================
   KANCANA DESAIN - ENGINE V5.0
   ===================================================================== */

// 1. PRELOADER
window.addEventListener('DOMContentLoaded', () => {
    let progress = 0;
    const progressVal = document.getElementById('load-val');
    const progressBar = document.getElementById('load-progress');
    const preloader = document.getElementById('preloader');

    const timer = setInterval(() => {
        progress += Math.floor(Math.random() * 20) + 5;
        if (progress > 100) progress = 100;
        if (progressVal) progressVal.innerText = `${progress}%`;
        if (progressBar) progressBar.style.width = `${progress}%`;

        if (progress === 100) {
            clearInterval(timer);
            setTimeout(() => {
                preloader.style.opacity = '0';
                setTimeout(() => preloader.style.display = 'none', 500);
            }, 200);
        }
    }, 30);
});

// NAVBAR MENU
const menuToggle = document.getElementById('menuToggle');
const navDropdown = document.getElementById('navDropdown');
if (menuToggle && navDropdown) {
    menuToggle.addEventListener('click', () => navDropdown.classList.toggle('show'));
    document.addEventListener('click', (e) => {
        if (!menuToggle.contains(e.target) && !navDropdown.contains(e.target)) {
            navDropdown.classList.remove('show');
        }
    });
}

// 1 & 2. LANYARD INTERAKTIF DENGAN KONTRAST TINGGI & AYUNAN HALUS
const canvas = document.getElementById('lanyardCanvas');
const ctx = canvas.getContext('2d');

const profileImg = new Image();
profileImg.crossOrigin = "anonymous";
profileImg.src = "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=500&auto=format&fit=crop&q=80";

let width = 0, height = 0, dpr = 1;
const GRAVITY = 0.5;
const DAMPING = 0.985;
const CONSTRAINT_ITERATIONS = 10;
const ROPE_SEGMENTS = 7;

let CARD_W, CARD_H, SEG_LEN, ANCHOR_REST_Y;
let points = [], segLens = [];
let HOOK_INDEX, BOB_INDEX;
let introStartTime = null;

function easeOutCubic(t) { return 1 - Math.pow(1 - t, 3); }

function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    const wrapper = document.querySelector(".hero-image-wrapper");
    if (!wrapper) return;
    const rect = wrapper.getBoundingClientRect();
    width = rect.width;
    height = rect.height;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    CARD_H = window.innerWidth <= 768 ? 250 : 330;
    CARD_W = CARD_H * 0.68;
    SEG_LEN = 20;
    ANCHOR_REST_Y = -30;
}

function anchorX() { return width / 2; }
function anchorY() {
    if (!introStartTime) return ANCHOR_REST_Y;
    const t = Math.min(1, (performance.now() - introStartTime) / 900);
    return -250 + (ANCHOR_REST_Y - (-250)) * easeOutCubic(t);
}

function buildChain() {
    points = [];
    segLens = [];
    const startX = anchorX();
    for (let i = 0; i < ROPE_SEGMENTS; i++) {
        points.push({ x: startX, y: -250 + i * SEG_LEN, oldx: startX, oldy: -250 + i * SEG_LEN, pinned: i === 0 });
        if (i > 0) segLens.push(SEG_LEN);
    }
    HOOK_INDEX = ROPE_SEGMENTS - 1;
    points.push({ x: startX, y: -250 + CARD_H * 0.6, oldx: startX, oldy: -250 + CARD_H * 0.6, pinned: false });
    segLens.push(CARD_H * 0.6);
    BOB_INDEX = points.length - 1;
    introStartTime = performance.now();
}

function integrate() {
    const time = performance.now() * 0.001; // Ayunan lambat
    for (let i = 0; i < points.length; i++) {
        const p = points[i];
        if (p.pinned || p === dragged) continue;
        const vx = (p.x - p.oldx) * DAMPING;
        const vy = (p.y - p.oldy) * DAMPING;
        p.oldx = p.x;
        p.oldy = p.y;
        p.x += vx;
        p.y += vy + GRAVITY;

        // Ayunan mikro sangat halus
        if (!dragged) {
            p.x += Math.sin(time + i * 0.3) * 0.15;
        }
    }
}

function satisfyConstraints() {
    for (let iter = 0; iter < CONSTRAINT_ITERATIONS; iter++) {
        for (let i = 0; i < points.length - 1; i++) {
            const p1 = points[i], p2 = points[i + 1];
            const dx = p2.x - p1.x, dy = p2.y - p1.y;
            const dist = Math.sqrt(dx * dx + dy * dy) || 0.001;
            const diff = (dist - segLens[i]) / dist;
            if (!p1.pinned && p1 !== dragged) { p1.x += dx * 0.5 * diff; p1.y += dy * 0.5 * diff; }
            if (!p2.pinned && p2 !== dragged) { p2.x -= dx * 0.5 * diff; p2.y -= dy * 0.5 * diff; }
        }
        points[0].x = anchorX();
        points[0].y = anchorY();
    }
}

// Drag Physics
let dragged = null, pointer = { x: 0, y: 0 }, dragOffset = { x: 0, y: 0 };
function getPointer(e) {
    const r = canvas.getBoundingClientRect();
    return { x: (e.touches ? e.touches[0].clientX : e.clientX) - r.left, y: (e.touches ? e.touches[0].clientY : e.clientY) - r.top };
}

function onDown(e) {
    pointer = getPointer(e);
    let best = null, bestDist = 80;
    for (let p of points) {
        const d = Math.hypot(p.x - pointer.x, p.y - pointer.y);
        if (d < bestDist) { bestDist = d; best = p; }
    }
    dragged = best || points[BOB_INDEX];
    dragOffset = { x: pointer.x - dragged.x, y: pointer.y - dragged.y };
    canvas.classList.add('dragging');
}

function onMove(e) {
    if (!dragged) return;
    pointer = getPointer(e);
    dragged.oldx = dragged.x;
    dragged.oldy = dragged.y;
    dragged.x = pointer.x - dragOffset.x;
    dragged.y = pointer.y - dragOffset.y;
}

function onUp() { dragged = null; canvas.classList.remove('dragging'); }

canvas.addEventListener('mousedown', onDown);
window.addEventListener('mousemove', onMove);
window.addEventListener('mouseup', onUp);
canvas.addEventListener('touchstart', onDown, { passive: false });
window.addEventListener('touchmove', onMove, { passive: false });
window.addEventListener('touchend', onUp);

function drawLanyard() {
    const LAN_W = 34;
    ctx.save();
    
    // Gradasi Tali Kontras
    ctx.beginPath();
    ctx.lineWidth = LAN_W;
    ctx.lineCap = "round";
    ctx.strokeStyle = "#252932";
    ctx.moveTo(points[0].x, points[0].y);
    for (let i = 1; i <= HOOK_INDEX; i++) ctx.lineTo(points[i].x, points[i].y);
    ctx.stroke();

    // Border Tali Perak
    ctx.lineWidth = 1;
    ctx.strokeStyle = "#4b5563";
    ctx.stroke();

    // Logo & Teks Kancana di Sepanjang Tali
    ctx.fillStyle = "#ffffff";
    ctx.font = "800 9px 'Plus Jakarta Sans', sans-serif";
    for (let i = 1; i < HOOK_INDEX; i += 2) {
        ctx.save();
        ctx.translate(points[i].x, points[i].y);
        
        // Ikon Pensil Kancana (Canvas Draw)
        ctx.beginPath();
        ctx.arc(-14, 0, 3, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.fillText("KANCANA", -6, 3);
        ctx.restore();
    }
    ctx.restore();

    // Ring Besi Metalik
    const hook = points[HOOK_INDEX];
    ctx.save();
    ctx.strokeStyle = "#d1d5db";
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(hook.x, hook.y + 3, 9, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
}

function drawCard() {
    const hook = points[HOOK_INDEX], bob = points[BOB_INDEX];
    const angle = Math.atan2(bob.y - hook.y, bob.x - hook.x) - Math.PI / 2;
    const w = CARD_W, h = CARD_H;

    ctx.save();
    ctx.translate(hook.x, hook.y + 12);
    ctx.rotate(angle);
    ctx.shadowColor = 'rgba(0,0,0,0.7)';
    ctx.shadowBlur = 20;

    // Card Surface
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.roundRect(-w/2, 0, w, h, 16);
    ctx.fill();

    // Lubang Clip
    ctx.fillStyle = "#111";
    ctx.beginPath();
    ctx.roundRect(-18, 8, 36, 6, 3);
    ctx.fill();

    // Foto
    if (profileImg.complete) {
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(-w/2 + 12, 26, w - 24, h * 0.65, 8);
        ctx.clip();
        ctx.drawImage(profileImg, -w/2 + 12, 26, w - 24, h * 0.65);
        ctx.restore();
    }

    ctx.fillStyle = "#000";
    ctx.font = "800 16px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("Freelancer", 0, h - 22);
    ctx.restore();
}

function tick() {
    integrate();
    satisfyConstraints();
    ctx.clearRect(0, 0, width, height);
    drawLanyard();
    drawCard();
    requestAnimationFrame(tick);
}

window.addEventListener('resize', resize);
window.addEventListener('DOMContentLoaded', () => { resize(); buildChain(); tick(); });

// 3. TYPEWRITER EFFECT
const paragraphs = [
    "Kancana Desain adalah studio kreatif yang didirikan dengan visi untuk menyediakan layanan design grafis berkualitas tinggi yang terjangkau untuk semua kalangan. Kami percaya bahwa setiap bisnis dan individu berhak mendapatkan design yang profesional dan menarik.",
    "Dengan tim designer yang berpengalaman dan passionate, kami telah membantu ratusan klien dari berbagai industri untuk mewujudkan ide kreatif mereka menjadi karya design yang memukau.",
    "Kami tidak hanya fokus pada hasil akhir, tetapi juga pada proses kolaborasi dengan klien untuk memastikan setiap project mencerminkan visi dan nilai yang ingin disampaikan."
];
let paraIdx = 0, charIdx = 0, isDeleting = false;
const typeTarget = document.getElementById("typewriterText");

function typeLoop() {
    const currentText = paragraphs[paraIdx];
    if (isDeleting) {
        typeTarget.innerText = currentText.substring(0, charIdx--);
    } else {
        typeTarget.innerText = currentText.substring(0, charIdx++);
    }
    let speed = isDeleting ? 15 : 30;
    if (!isDeleting && charIdx === currentText.length + 1) {
        speed = 2500;
        isDeleting = true;
    } else if (isDeleting && charIdx === 0) {
        isDeleting = false;
        paraIdx = (paraIdx + 1) % paragraphs.length;
        speed = 500;
    }
    setTimeout(typeLoop, speed);
}
typeLoop();

// 4 & 5. 3D CAROUSEL SLIDER ENGINE (PEEK & BLUR)
const slideItems = document.querySelectorAll('.carousel-slide-item');
const tabButtons = document.querySelectorAll('.tab-btn');
let currentSlide = 0;

function update3DCarousel(idx) {
    currentSlide = (idx + slideItems.length) % slideItems.length;
    const prevIdx = (currentSlide - 1 + slideItems.length) % slideItems.length;
    const nextIdx = (currentSlide + 1) % slideItems.length;

    slideItems.forEach((item, i) => {
        item.className = 'carousel-slide-item';
        if (i === currentSlide) {
            item.classList.add('active');
        } else if (i === prevIdx) {
            item.classList.add('prev-peek');
        } else if (i === nextIdx) {
            item.classList.add('next-peek');
        }
    });

    tabButtons.forEach((btn, i) => {
        btn.classList.toggle('active', i === currentSlide);
    });
}

document.getElementById('nextSlide').addEventListener('click', () => update3DCarousel(currentSlide + 1));
document.getElementById('prevSlide').addEventListener('click', () => update3DCarousel(currentSlide - 1));

tabButtons.forEach(btn => {
    btn.addEventListener('click', () => {
        update3DCarousel(parseInt(btn.getAttribute('data-index')));
    });
});

setInterval(() => {
    update3DCarousel(currentSlide + 1);
}, 4500);

update3DCarousel(0);

// 6. ORDER? FONT SHUFFLE
const fonts = ["'Plus Jakarta Sans', sans-serif", "'Playfair Display', serif", "'Space Mono', monospace", "'Caveat', cursive"];
const glitchText = document.getElementById('orderGlitch');
let fontIdx = 0;
setInterval(() => {
    fontIdx = (fontIdx + 1) % fonts.length;
    glitchText.style.fontFamily = fonts[fontIdx];
}, 1000);

// 7. VERTICAL TESTIMONIALS AUTO-SCROLL SEAMLESS
const testiBox = document.getElementById('testiBox');
const testiTrack = document.getElementById('testiTrack');
let scrollPos = 0;
let isHovered = false;

testiBox.addEventListener('mouseenter', () => isHovered = true);
testiBox.addEventListener('mouseleave', () => isHovered = false);
testiBox.addEventListener('touchstart', () => isHovered = true, {passive: true});
testiBox.addEventListener('touchend', () => isHovered = false);

function loopTestimonials() {
    if (!isHovered) {
        scrollPos += 0.8;
        // Reset saat mencapai setengah list (karena duplikat di HTML)
        if (scrollPos >= testiTrack.scrollHeight / 2) {
            scrollPos = 0;
        }
        testiBox.scrollTop = scrollPos;
    }
    requestAnimationFrame(loopTestimonials);
}
loopTestimonials();