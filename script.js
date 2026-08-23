/* =====================================================================
   KANCANA DESAIN - CORE INTERACTIVE ENGINE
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

// 10. NAVBAR POPUP MENU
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

// 1. LANYARD INTERAKTIF DENGAN AYUNAN OTOMATIS
const canvas = document.getElementById('lanyardCanvas');
const ctx = canvas.getContext('2d');

const profileImg = new Image();
profileImg.crossOrigin = "anonymous";
profileImg.src = "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=500&auto=format&fit=crop&q=80";

let width = 0, height = 0, dpr = 1;
const GRAVITY = 0.6;
const DAMPING = 0.985;
const CONSTRAINT_ITERATIONS = 10;
const ROPE_SEGMENTS = 7;

let CARD_W, CARD_H, SEG_LEN, ANCHOR_REST_Y;
let points = [];
let segLens = [];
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

    CARD_H = window.innerWidth <= 768 ? 260 : 340;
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
    const time = performance.now() * 0.002;
    for (let i = 0; i < points.length; i++) {
        const p = points[i];
        if (p.pinned || p === dragged) continue;
        const vx = (p.x - p.oldx) * DAMPING;
        const vy = (p.y - p.oldy) * DAMPING;
        p.oldx = p.x;
        p.oldy = p.y;
        p.x += vx;
        p.y += vy + GRAVITY;

        // Efek Melayang Halus saat tidak ditarik
        if (!dragged) {
            p.x += Math.sin(time + i * 0.5) * 0.35;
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

// Dragging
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
    ctx.save();
    ctx.beginPath();
    ctx.lineWidth = 32;
    ctx.lineCap = "round";
    ctx.strokeStyle = "#161920";
    ctx.moveTo(points[0].x, points[0].y);
    for (let i = 1; i <= HOOK_INDEX; i++) ctx.lineTo(points[i].x, points[i].y);
    ctx.stroke();

    ctx.fillStyle = "#fff";
    ctx.font = "800 10px sans-serif";
    for (let i = 1; i < HOOK_INDEX; i += 2) {
        ctx.save();
        ctx.translate(points[i].x, points[i].y);
        ctx.fillText("KANCANA", -22, 3);
        ctx.restore();
    }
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

    // Background Putih
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.roundRect(-w/2, 0, w, h, 16);
    ctx.fill();

    // Foto
    if (profileImg.complete) {
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(-w/2 + 12, 28, w - 24, h * 0.65, 8);
        ctx.clip();
        ctx.drawImage(profileImg, -w/2 + 12, 28, w - 24, h * 0.65);
        ctx.restore();
    }

    ctx.fillStyle = "#000";
    ctx.font = "800 16px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("Freelancer", 0, h - 25);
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

// 3. TYPEWRITER EFFECT (3 PARAGRAF BERGANTIAN)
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
        speed = 2500; // Jeda membaca
        isDeleting = true;
    } else if (isDeleting && charIdx === 0) {
        isDeleting = false;
        paraIdx = (paraIdx + 1) % paragraphs.length;
        speed = 500;
    }

    setTimeout(typeLoop, speed);
}
typeLoop();

// 4. PORTFOLIO CAROUSEL & TABS SYNC
const cards = document.querySelectorAll('.carousel-card');
const tabButtons = document.querySelectorAll('.tab-btn');
let currentSlide = 0;

function showSlide(idx) {
    cards.forEach((c, i) => c.classList.toggle('active', i === idx));
    tabButtons.forEach((b, i) => b.classList.toggle('active', i === idx));
    currentSlide = idx;
}

document.getElementById('nextSlide').addEventListener('click', () => {
    showSlide((currentSlide + 1) % cards.length);
});
document.getElementById('prevSlide').addEventListener('click', () => {
    showSlide((currentSlide - 1 + cards.length) % cards.length);
});

tabButtons.forEach(btn => {
    btn.addEventListener('click', () => {
        showSlide(parseInt(btn.getAttribute('data-index')));
    });
});

// Auto-Scroll Galeri
setInterval(() => {
    showSlide((currentSlide + 1) % cards.length);
}, 4500);

// 6. ORDER? FONT SHUFFLE EFFECT
const fonts = ["'Plus Jakarta Sans', sans-serif", "'Playfair Display', serif", "'Space Mono', monospace", "'Caveat', cursive"];
const glitchText = document.getElementById('orderGlitch');
let fontIdx = 0;

setInterval(() => {
    fontIdx = (fontIdx + 1) % fonts.length;
    glitchText.style.fontFamily = fonts[fontIdx];
}, 1000);

// 7. VERTICAL AUTO-SCROLL TESTIMONIALS (STOP ON HOVER)
const testiBox = document.getElementById('testiBox');
const testiTrack = document.getElementById('testiTrack');
let testiScrollPos = 0;
let isHoveredTesti = false;

testiBox.addEventListener('mouseenter', () => isHoveredTesti = true);
testiBox.addEventListener('mouseleave', () => isHoveredTesti = false);

function scrollTestimonials() {
    if (!isHoveredTesti) {
        testiScrollPos += 0.8;
        if (testiScrollPos >= testiTrack.scrollHeight - testiBox.clientHeight) {
            testiScrollPos = 0;
        }
        testiBox.scrollTop = testiScrollPos;
    }
    requestAnimationFrame(scrollTestimonials);
}
scrollTestimonials();