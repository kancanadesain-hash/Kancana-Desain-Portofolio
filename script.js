/* =====================================================================
   KANCANA DESAIN - DATA ENGINE V8.0
   ===================================================================== */

/* ==========================================
   1. DATA PORTOFOLIO (TAMBAH / UBAH GAMBAR DISINI)
   ========================================== */
const portfolioData = {
    Produk: [
        "https://picsum.photos/500/600?random=61",
        "https://picsum.photos/500/600?random=62",
        "https://picsum.photos/500/600?random=63"
    ],
    Poster: [
        "https://picsum.photos/500/600?random=64",
        "https://picsum.photos/500/600?random=65",
        "https://picsum.photos/500/600?random=66",
        "https://picsum.photos/500/600?random=67"
    ],
    Banner: [
        "https://picsum.photos/500/600?random=68",
        "https://picsum.photos/500/600?random=69"
    ],
    Logo: [
        "https://picsum.photos/500/600?random=70",
        "https://picsum.photos/500/600?random=71"
    ],
    Undangan: [
        "https://picsum.photos/500/600?random=72"
    ]
};

// PRELOADER / INTRO PROGRESS (HALUS & TENANG)
window.addEventListener('DOMContentLoaded', () => {
    let progress = 0;
    const loadNum = document.getElementById('loading-number');
    const loadFill = document.getElementById('loading-fill');
    const intro = document.getElementById('intro');

    const timer = setInterval(() => {
        progress += Math.floor(Math.random() * 4) + 2; // Berjalan santai
        if (progress > 100) progress = 100;
        
        if (loadNum) loadNum.innerText = `${progress}%`;
        if (loadFill) loadFill.style.width = `${progress}%`;

        if (progress === 100) {
            clearInterval(timer);
            setTimeout(() => {
                if (intro) intro.classList.add('hide');
            }, 400);
        }
    }, 45);
});

// NAVBAR MOBILE MENU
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

// SMOOTH SCROLL REVEAL OBSERVER
const reveals = document.querySelectorAll('.reveal');
const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.classList.add('active-reveal');
        }
    });
}, { threshold: 0.12 });
reveals.forEach(el => revealObserver.observe(el));

// LANYARD CANVAS (KONTRAST & AYUNAN MIKRO HALUS)
const canvas = document.getElementById('lanyardCanvas');
const ctx = canvas.getContext('2d');

const profileImg = new Image();
profileImg.crossOrigin = "anonymous";
profileImg.src = "assets/gambar-profil.webp";

// --- TAMBAHKAN BARIS INI UNTUK LOGO TALI LANYARD ---
const lanyardLogo = new Image();
lanyardLogo.crossOrigin = "anonymous";
lanyardLogo.src = "assets/logo-lanyard.png"; // Ganti dengan nama file logo Kancana Anda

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
    const time = performance.now() * 0.0008;
    for (let i = 0; i < points.length; i++) {
        const p = points[i];
        if (p.pinned || p === dragged) continue;
        const vx = (p.x - p.oldx) * DAMPING;
        const vy = (p.y - p.oldy) * DAMPING;
        p.oldx = p.x;
        p.oldy = p.y;
        p.x += vx;
        p.y += vy + GRAVITY;

        if (!dragged) {
            p.x += Math.sin(time + i * 0.2) * 0.04; // Micro swing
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
    const LAN_W = 34;
    ctx.save();
    
    // 1. Gambar Pita Tali Gelap
    ctx.beginPath();
    ctx.lineWidth = LAN_W;
    ctx.lineCap = "round";
    ctx.strokeStyle = "#252932";
    ctx.moveTo(points[0].x, points[0].y);
    for (let i = 1; i <= HOOK_INDEX; i++) ctx.lineTo(points[i].x, points[i].y);
    ctx.stroke();

    // 2. Garis Tepi/Border Tali
    ctx.lineWidth = 1;
    ctx.strokeStyle = "#4b5563";
    ctx.stroke();

    // 3. CETAK LOGO KANCANA DI SEPANJANG TALI (Bukan Teks)
    const logoWidth = 26;  // Lebar logo di tali (bisa disesuaikan)
    const logoHeight = 22; // Tinggi logo di tali (bisa disesuaikan)

    for (let i = 1; i < HOOK_INDEX; i += 2) {
        ctx.save();
        ctx.translate(points[i].x, points[i].y);

        // Jika logo gambar sudah siap/termuat, gambar logo:
        if (lanyardLogo.complete && lanyardLogo.naturalWidth !== 0) {
            ctx.drawImage(
                lanyardLogo,
                -logoWidth / 2,
                -logoHeight / 2,
                logoWidth,
                logoHeight
            );
        } else {
            // Placeholder cadangan jika gambar belum dimuat
            ctx.fillStyle = "#ffffff";
            ctx.beginPath();
            ctx.arc(0, 0, 4, 0, Math.PI * 2);
            ctx.fill();
        }

        ctx.restore();
    }
    ctx.restore();

    // 4. Ring Besi Pengait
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

    // 1. Background Kartu Putih
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.roundRect(-w/2, 0, w, h, 16);
    ctx.fill();

    // 2. Lubang Clip
    ctx.fillStyle = "#111";
    ctx.beginPath();
    ctx.roundRect(-18, 8, 36, 6, 3);
    ctx.fill();

    // 3. Area Kotak Foto
    const targetX = -w/2 + 12;
    const targetY = 26;
    const targetW = w - 24;
    const targetH = h * 0.65;

    // Background placeholder foto
    ctx.fillStyle = "#1e222a";
    ctx.beginPath();
    ctx.roundRect(targetX, targetY, targetW, targetH, 8);
    ctx.fill();

    // 4. Render Foto dengan Logika OBJECT-FIT: COVER (Proporsional & Anti-Pipih)
    if (profileImg.complete && profileImg.naturalWidth > 0 && profileImg.naturalHeight > 0) {
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(targetX, targetY, targetW, targetH, 8);
        ctx.clip();

        const imgW = profileImg.naturalWidth;
        const imgH = profileImg.naturalHeight;
        const targetRatio = targetW / targetH;
        const imgRatio = imgW / imgH;

        let renderW, renderH, offsetX, offsetY;

        if (imgRatio > targetRatio) {
            renderH = targetH;
            renderW = targetH * imgRatio;
            offsetX = targetX - (renderW - targetW) / 2;
            offsetY = targetY;
        } else {
            renderW = targetW;
            renderH = targetW / imgRatio;
            offsetX = targetX;
            offsetY = targetY - (renderH - targetH) / 2;
        }

        ctx.drawImage(profileImg, offsetX, offsetY, renderW, renderH);
        ctx.restore();
    }

    // 5. Footer Teks Kartu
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

// TYPEWRITER EFFECT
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

/* ==========================================
   2. GENERATE PORTOFOLIO SLIDER DARI OBJECT DATA
   ========================================== */
const tabsContainer = document.getElementById("tabs");
const trackContainer = document.getElementById("track");
const allSlides = [];
let currentSlideIndex = 0;

// Flatten Semua Data Gambar
Object.keys(portfolioData).forEach(category => {
    portfolioData[category].forEach(src => {
        allSlides.push({ category, src });
    });
});

// Generate Tombol Tabs
Object.keys(portfolioData).forEach((category, i) => {
    const btn = document.createElement("button");
    btn.className = `tab-btn ${i === 0 ? 'active' : ''}`;
    btn.textContent = category;
    btn.onclick = () => {
        const targetIdx = allSlides.findIndex(item => item.category === category);
        if (targetIdx !== -1) {
            updateCarousel(targetIdx);
        }
    };
    tabsContainer.appendChild(btn);
});

// Generate Elemen Slide
allSlides.forEach(item => {
    const slide = document.createElement("div");
    slide.className = "carousel-slide-item";
    slide.innerHTML = `<img src="${item.src}" alt="${item.category}" loading="lazy">`;
    trackContainer.appendChild(slide);
});

const slideElements = Array.from(trackContainer.children);

function updateCarousel(idx) {
    currentSlideIndex = (idx + allSlides.length) % allSlides.length;
    const prevIdx = (currentSlideIndex - 1 + allSlides.length) % allSlides.length;
    const nextIdx = (currentSlideIndex + 1) % allSlides.length;

    slideElements.forEach((el, i) => {
        el.className = 'carousel-slide-item';
        if (i === currentSlideIndex) el.classList.add('active');
        else if (i === prevIdx) el.classList.add('prev-peek');
        else if (i === nextIdx) el.classList.add('next-peek');
    });

    // Update Tab Aktif Sesuai Kategori Gambar
    const activeCat = allSlides[currentSlideIndex].category;
    document.querySelectorAll(".tab-btn").forEach(btn => {
        btn.classList.toggle("active", btn.textContent === activeCat);
    });
}

document.getElementById('nextSlide').addEventListener('click', () => updateCarousel(currentSlideIndex + 1));
document.getElementById('prevSlide').addEventListener('click', () => updateCarousel(currentSlideIndex - 1));

setInterval(() => {
    updateCarousel(currentSlideIndex + 1);
}, 4500);

updateCarousel(0);

// ORDER? FONT SHUFFLE
const fonts = ["'Plus Jakarta Sans', sans-serif", "'Playfair Display', serif", "'Space Mono', monospace", "'Caveat', cursive"];
const glitchText = document.getElementById('orderGlitch');
let fontIdx = 0;
setInterval(() => {
    fontIdx = (fontIdx + 1) % fonts.length;
    glitchText.style.fontFamily = fonts[fontIdx];
}, 1000);