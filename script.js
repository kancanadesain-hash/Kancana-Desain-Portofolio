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

// 2. CUSTOM CURSOR
const dot = document.getElementById('cursorDot');
const circle = document.getElementById('cursorCircle');

window.addEventListener('mousemove', (e) => {
    dot.style.left = `${e.clientX}px`;
    dot.style.top = `${e.clientY}px`;
    
    circle.animate({
        left: `${e.clientX}px`,
        top: `${e.clientY}px`
    }, { duration: 400, fill: "forwards" });
});

// 3. EFEK FISIKA ID CARD GANTUNG (BISA DITARIK DENGAN MOUSE)
const card = document.getElementById('idCard');
const wrapper = document.getElementById('idCardWrapper');

let isDragging = false;
let startX, startY;
let currentX = 0, currentY = 0;
let rotation = 0;

card.addEventListener('mousedown', (e) => {
    isDragging = true;
    startX = e.clientX - currentX;
    startY = e.clientY - currentY;
    wrapper.style.transition = 'none';
});

window.addEventListener('mousemove', (e) => {
    if (!isDragging) return;
    currentX = e.clientX - startX;
    currentY = Math.max(0, e.clientY - startY); // Tali hanya bisa tertarik ke bawah
    rotation = currentX * 0.08; // Efek miring saat ditarik
    
    wrapper.style.transform = `translate(${currentX}px, ${currentY}px) rotate(${rotation}deg)`;
});

window.addEventListener('mouseup', () => {
    if (!isDragging) return;
    isDragging = false;
    // Efek elastis berayun kembali ke titik awal
    wrapper.style.transition = 'transform 0.8s cubic-bezier(0.175, 0.885, 0.32, 1.275)';
    wrapper.style.transform = `translate(0px, 0px) rotate(0deg)`;
    currentX = 0;
    currentY = 0;
});

// 4. PORTFOLIO FILTER TABS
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