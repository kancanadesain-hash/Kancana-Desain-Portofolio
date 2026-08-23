/* =====================================================================
   INTERACTIVE LANYARD ID CARD - VERLET PHYSICS 2D
   ===================================================================== */

const canvas = document.getElementById('lanyardCanvas');
const ctx = canvas.getContext('2d');
const hint = document.getElementById('hint');

// Preloader Profile Image (Untuk dicetak di dalam canvas card)
const profileImg = new Image();
profileImg.crossOrigin = "anonymous";
profileImg.src = "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=500&auto=format&fit=crop&q=80";

let width = 0, height = 0, dpr = 1;

// Parameter Fisika
const GRAVITY = 0.62;
const DAMPING = 0.985;
const CONSTRAINT_ITERATIONS = 10;
const ROPE_SEGMENTS = 7;

let CARD_W, CARD_H, SEG_LEN, ANCHOR_REST_Y;
let points = [];
let segLens = [];
let HOOK_INDEX, BOB_INDEX;
let introStartTime = null;
const INTRO_DURATION = 950;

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
    canvas.style.width = width + 'px';
    canvas.style.height = height + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const isMobile = window.innerWidth <= 768;
    CARD_H = isMobile ? Math.max(240, Math.min(300, height * 0.55)) : Math.max(340, Math.min(420, height * 0.65));
    CARD_W = CARD_H * 0.68;
    SEG_LEN = Math.max(16, Math.min(26, height * 0.04));
    ANCHOR_REST_Y = -30;
}

function anchorX() {
    return width / 2;
}

function anchorY() {
    if (introStartTime === null) return ANCHOR_REST_Y;
    const t = Math.min(1, (performance.now() - introStartTime) / INTRO_DURATION);
    const startY = -Math.max(260, height * 0.35);
    return startY + (ANCHOR_REST_Y - startY) * easeOutCubic(t);
}

function buildChain() {
    points = [];
    segLens = [];
    const startX = anchorX();
    const startY = -Math.max(260, height * 0.35);

    for (let i = 0; i < ROPE_SEGMENTS; i++) {
        const swingKick = -50 * (i / ROPE_SEGMENTS);
        const x = startX + swingKick;
        const y = startY + i * SEG_LEN;
        points.push({ x, y, oldx: x, oldy: y, pinned: i === 0 });
        if (i > 0) segLens.push(SEG_LEN);
    }
    HOOK_INDEX = ROPE_SEGMENTS - 1;

    const hook = points[HOOK_INDEX];
    const bobX = hook.x - 30;
    const bobY = hook.y + CARD_H * 0.6;
    points.push({ x: bobX, y: bobY, oldx: bobX, oldy: bobY, pinned: false });
    segLens.push(CARD_H * 0.6);
    BOB_INDEX = points.length - 1;

    introStartTime = performance.now();
}

function integrate() {
    for (let i = 0; i < points.length; i++) {
        const p = points[i];
        if (p.pinned || p === dragged) continue;
        const localDamping = DAMPING - i * 0.002;
        const vx = (p.x - p.oldx) * localDamping;
        const vy = (p.y - p.oldy) * localDamping;
        p.oldx = p.x;
        p.oldy = p.y;
        p.x += vx;
        p.y += vy + GRAVITY;
    }
}

function satisfyConstraints() {
    for (let iter = 0; iter < CONSTRAINT_ITERATIONS; iter++) {
        for (let i = 0; i < points.length - 1; i++) {
            const p1 = points[i];
            const p2 = points[i + 1];
            const restLen = segLens[i];
            let dx = p2.x - p1.x;
            let dy = p2.y - p1.y;
            let dist = Math.sqrt(dx * dx + dy * dy) || 0.0001;
            let diff = (dist - restLen) / dist;

            const p1Locked = p1.pinned || p1 === dragged;
            const p2Locked = p2.pinned || p2 === dragged;
            if (p1Locked && p2Locked) continue;

            let offX = dx * 0.5 * diff;
            let offY = dy * 0.5 * diff;

            if (!p1Locked) { p1.x += offX; p1.y += offY; }
            if (!p2Locked) { p2.x -= offX; p2.y -= offY; }
        }
        points[0].x = anchorX();
        points[0].y = anchorY();
    }
}

// DRAGGING LOGIC
let dragged = null;
let pointer = { x: 0, y: 0 };
let dragOffset = { x: 0, y: 0 };
let cardCorners = null;

function getPointer(e) {
    const rect = canvas.getBoundingClientRect();
    const cx = (e.touches ? e.touches[0].clientX : e.clientX) - rect.left;
    const cy = (e.touches ? e.touches[0].clientY : e.clientY) - rect.top;
    return { x: cx, y: cy };
}

function pointInPolygon(px, py, poly) {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
        const xi = poly[i].x, yi = poly[i].y;
        const xj = poly[j].x, yj = poly[j].y;
        const intersect = ((yi > py) !== (yj > py)) && (px < (xj - xi) * (py - yi) / (yj - yi) + xi);
        if (intersect) inside = !inside;
    }
    return inside;
}

function onPointerDown(e) {
    const p = getPointer(e);
    pointer = p;

    if (cardCorners && pointInPolygon(p.x, p.y, cardCorners)) {
        dragged = points[BOB_INDEX];
        dragOffset.x = p.x - dragged.x;
        dragOffset.y = p.y - dragged.y;
    } else {
        let best = null, bestDist = 40;
        for (let i = 1; i < points.length; i++) {
            const d = Math.hypot(points[i].x - p.x, points[i].y - p.y);
            if (d < bestDist) { bestDist = d; best = points[i]; }
        }
        dragged = best;
    }

    if (dragged) {
        canvas.classList.add('dragging');
        if (hint) hint.style.opacity = '0';
        e.preventDefault();
    }
}

function onPointerMove(e) {
    if (!dragged) return;
    pointer = getPointer(e);
    e.preventDefault();
}

function onPointerUp() {
    dragged = null;
    canvas.classList.remove('dragging');
}

canvas.addEventListener('mousedown', onPointerDown);
window.addEventListener('mousemove', onPointerMove);
window.addEventListener('mouseup', onPointerUp);
canvas.addEventListener('touchstart', onPointerDown, { passive: false });
window.addEventListener('touchmove', onPointerMove, { passive: false });
window.addEventListener('touchend', onPointerUp);

function applyDrag() {
    if (!dragged) return;
    dragged.oldx = dragged.x;
    dragged.oldy = dragged.y;
    dragged.x = pointer.x - dragOffset.x;
    dragged.y = pointer.y - dragOffset.y;
}

// RENDERING (LANYARD RIBBON, RING, CARD)
function drawLanyard() {
    const LAN_W = 34;
    ctx.save();
    ctx.beginPath();
    const leftSide = [], rightSide = [];

    for (let i = 0; i < HOOK_INDEX; i++) {
        const a = points[i], b = points[i + 1];
        const dx = b.x - a.x, dy = b.y - a.y;
        const len = Math.hypot(dx, dy) || 1;
        const nx = -dy / len * (LAN_W / 2);
        const ny = dx / len * (LAN_W / 2);
        leftSide.push({ x: a.x + nx, y: a.y + ny });
        rightSide.push({ x: a.x - nx, y: a.y - ny });
    }

    ctx.moveTo(leftSide[0].x, leftSide[0].y);
    for (let p of leftSide) ctx.lineTo(p.x, p.y);
    for (let i = rightSide.length - 1; i >= 0; i--) ctx.lineTo(rightSide[i].x, rightSide[i].y);
    ctx.closePath();

    ctx.fillStyle = "#1e222a";
    ctx.fill();
    ctx.strokeStyle = "#333b4d";
    ctx.lineWidth = 1;
    ctx.stroke();

    // Teks Lanyard Brand
    ctx.fillStyle = "#ffffff";
    ctx.font = "800 10px sans-serif";
    for (let i = 1; i < HOOK_INDEX; i += 2) {
        ctx.save();
        ctx.translate(points[i].x, points[i].y);
        ctx.fillText("KANCANA", -22, 3);
        ctx.restore();
    }
    ctx.restore();
}

function drawRing() {
    const hook = points[HOOK_INDEX];
    ctx.save();
    ctx.strokeStyle = "#a1a1aa";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(hook.x, hook.y + 4, 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
}

function drawCardFace() {
    const w = CARD_W, h = CARD_H;
    const r = 16;
    
    // Background Putih Kartu
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.roundRect(-w/2, 0, w, h, r);
    ctx.fill();

    // Lubang Gantungan Atas
    ctx.fillStyle = "#1a1a1a";
    ctx.beginPath();
    ctx.roundRect(-20, 10, 40, 6, 3);
    ctx.fill();

    // Foto Profil Kancana
    if (profileImg.complete) {
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(-w/2 + 14, 30, w - 28, h * 0.65, 10);
        ctx.clip();
        ctx.drawImage(profileImg, -w/2 + 14, 30, w - 28, h * 0.65);
        ctx.restore();
    }

    // Teks Footer Kartu
    ctx.fillStyle = "#000000";
    ctx.font = "800 18px 'Plus Jakarta Sans', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("Freelancer", 0, h - 25);
    ctx.font = "600 10px sans-serif";
    ctx.fillStyle = "#666";
    ctx.fillText("KANCANA STUDIO", 0, h - 12);
}

function drawCard() {
    const hook = points[HOOK_INDEX];
    const bob = points[BOB_INDEX];
    const dx = bob.x - hook.x;
    const dy = bob.y - hook.y;
    const angle = Math.atan2(dy, dx) - Math.PI / 2;

    ctx.save();
    ctx.translate(hook.x, hook.y + 12);
    ctx.rotate(angle);

    ctx.shadowColor = 'rgba(0,0,0,0.6)';
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 12;

    drawCardFace();
    ctx.restore();

    // Hit-testing corner polygon
    const w = CARD_W, h = CARD_H;
    const ox = hook.x, oy = hook.y + 12;
    const cos = Math.cos(angle), sin = Math.sin(angle);
    const corner = (lx, ly) => ({
        x: ox + lx * cos - ly * sin,
        y: oy + lx * sin + ly * cos
    });
    cardCorners = [
        corner(-w / 2, 0),
        corner(w / 2, 0),
        corner(w / 2, h),
        corner(-w / 2, h)
    ];
}

function render() {
    ctx.clearRect(0, 0, width, height);
    drawLanyard();
    drawRing();
    drawCard();
}

function tick() {
    applyDrag();
    integrate();
    satisfyConstraints();
    render();
    requestAnimationFrame(tick);
}

// Inisialisasi Lanyard
window.addEventListener('resize', () => { resize(); });
window.addEventListener('DOMContentLoaded', () => {
    resize();
    buildChain();
    requestAnimationFrame(tick);
});

// PRELOADER & TABS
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

const tabBtns = document.querySelectorAll('.tab-btn');
const galleryCards = document.querySelectorAll('.gallery-card');

tabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        tabBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        const filter = btn.getAttribute('data-filter');
        galleryCards.forEach(card => {
            if (filter === 'all' || card.getAttribute('data-category') === filter) {
                card.style.display = 'block';
            } else {
                card.style.display = 'none';
            }
        });
    });
});