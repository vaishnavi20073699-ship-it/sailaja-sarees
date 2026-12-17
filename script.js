
// Replace this with your shop's WhatsApp number.
// Include country code without + or spaces.
const WHATSAPP_NUMBER = "91XXXXXXXXXX";

// Sample Saree Products

const products = [
    {
        id: 1,
        name: "Royal Kanjivaram Silk",
        category: "Silk",
        price: 2499,
        image: "images/saree1.jpg",
        tag: "BESTSELLER",
        description: "A beautiful traditional silk saree with an elegant golden border."
    },
    {
        id: 2,
        name: "Banarasi Royal Elegance",
        category: "Silk",
        price: 3299,
        image: "images/saree2.jpg",
        tag: "PREMIUM",
        description: "A luxurious Banarasi-style saree for festivals and special occasions."
    },
    {
        id: 3,
        name: "Elegant Designer Saree",
        category: "Designer",
        price: 1899,
        image: "images/saree3.jpg",
        tag: "NEW ARRIVAL",
        description: "A graceful designer saree with a modern and sophisticated look."
    },
    {
        id: 4,
        name: "Traditional Cotton Saree",
        category: "Cotton",
        price: 999,
        image: "images/saree4.jpg",
        tag: "EVERYDAY EDIT",
        description: "A comfortable and elegant cotton saree for everyday wear."
    },
    {
        id: 5,
        name: "Royal Bridal Pattu",
        category: "Wedding",
        price: 4999,
        image: "images/saree5.jpg",
        tag: "BRIDAL EDIT",
        description: "A royal wedding saree designed for unforgettable celebrations."
    },
    {
        id: 6,
        name: "Luxury Organza Saree",
        category: "Designer",
        price: 2199,
        image: "images/saree6.jpg",
        tag: "TRENDING",
        description: "A lightweight organza-style saree with a graceful contemporary finish."
    }
];

// Shopping Cart

let cart = [];

try {
    const saved = JSON.parse(
        localStorage.getItem("sailajaCart") || "[]"
    );

    if (Array.isArray(saved)) {
        cart = saved.filter(item =>
            products.some(p => p.id === item.id) &&
            Number.isInteger(item.quantity) &&
            item.quantity > 0
        );
    }
} catch (error) {
    cart = [];
}

let selectedCategory = "All";
let searchText = "";
let toastTimer;

const money = amount =>
    "₹" + amount.toLocaleString("en-IN");

// Display Products

function displayProducts() {

    const filteredProducts = products.filter(product => {

        const categoryMatch =
            selectedCategory === "All" ||
            product.category === selectedCategory;

        const searchMatch =
            product.name.toLowerCase().includes(searchText) ||
            product.category.toLowerCase().includes(searchText);

        return categoryMatch && searchMatch;
    });

    const grid = document.getElementById("product-grid");

    if (filteredProducts.length === 0) {
        grid.innerHTML = "<p>No sarees found.</p>";
        return;
    }

    grid.innerHTML = filteredProducts.map(product => `
        <article class="product-card">

            <div class="product-image">

                <img src="${product.image}"
                     alt="${product.name}"
                     loading="lazy"
                     onclick="openProduct(${product.id})">

                <span class="product-tag">
                    ${product.tag}
                </span>

                <button class="quick-view"
                        onclick="openProduct(${product.id})">
                    Quick View
                </button>

            </div>

            <div class="product-info">

                <span class="product-category">
                    ${product.category.toUpperCase()}
                </span>

                <h3>${product.name}</h3>

                <p class="price">
                    ${money(product.price)}
                </p>

                <button class="add-btn"
                        onclick="addToCart(${product.id})">
                    <i class="fa-solid fa-bag-shopping"></i>
                    Add to Bag
                </button>

            </div>

        </article>
    `).join("");
}

// Category Filters

document.querySelectorAll(".filter").forEach(button => {

    button.addEventListener("click", () => {

        document.querySelectorAll(".filter").forEach(btn => {
            btn.classList.remove("active");
        });

        button.classList.add("active");

        selectedCategory = button.dataset.category;

        displayProducts();
    });
});

// Search Products

document.getElementById("search").addEventListener("input", event => {

    searchText = event.target.value.toLowerCase().trim();

    displayProducts();
});

// Add to Cart

function addToCart(id) {

    const product = products.find(p => p.id === id);

    if (!product) return;

    const existing = cart.find(item => item.id === id);

    if (existing) {
        existing.quantity++;
    } else {
        cart.push({
            id: id,
            quantity: 1
        });
    }

    updateCart();

    showToast(product.name + " added to your bag!");
}

// Update Cart

function updateCart() {

    localStorage.setItem("sailajaCart", JSON.stringify(cart));

    const count = cart.reduce(
        (sum, item) => sum + item.quantity, 0
    );

    document.getElementById("cart-count").textContent = count;

    const cartItems = document.getElementById("cart-items");

    let total = 0;

    if (cart.length === 0) {

        cartItems.innerHTML = `
            <p style="text-align:center;padding:40px 0;">
                Your shopping bag is empty.
            </p>
        `;

    } else {

        cartItems.innerHTML = cart.map(item => {

            const product = products.find(p => p.id === item.id);

            total += product.price * item.quantity;

            return `
                <div class="cart-item">

                    <img src="${product.image}"
                         alt="${product.name}">

                    <div>

                        <h4>${product.name}</h4>

                        <p>${money(product.price * item.quantity)}</p>

                        <div class="quantity">

                            <button onclick="changeQuantity(${item.id}, -1)">
                                −
                            </button>

                            <span>${item.quantity}</span>

                            <button onclick="changeQuantity(${item.id}, 1)">
                                +
                            </button>

                        </div>

                        <button class="remove-btn"
                                onclick="removeItem(${item.id})">
                            Remove
                        </button>

                    </div>

                </div>
            `;
        }).join("");
    }

    document.getElementById("cart-total").textContent = money(total);
}

// Change Quantity

function changeQuantity(id, change) {

    const item = cart.find(item => item.id === id);

    if (!item) return;

    item.quantity += change;

    if (item.quantity <= 0) {
        cart = cart.filter(item => item.id !== id);
    }

    updateCart();
}

// Remove Product

function removeItem(id) {

    cart = cart.filter(item => item.id !== id);

    updateCart();
}

// Open and Close Cart

function toggleCart() {

    const panel = document.getElementById("cart-panel");
    const overlay = document.getElementById("cart-overlay");

    const isOpen = panel.classList.toggle("open");

    overlay.classList.toggle("open", isOpen);

    document.body.style.overflow = isOpen ? "hidden" : "";
}

// Product Quick View

function openProduct(id) {

    const product = products.find(p => p.id === id);

    if (!product) return;

    document.getElementById("modal-content").innerHTML = `
        <div class="modal-product">

            <img src="${product.image}" alt="${product.name}">

            <div>

                <span class="product-category">
                    ${product.category}
                </span>

                <h2>${product.name}</h2>

                <h3>${money(product.price)}</h3>

                <p>${product.description}</p>

                <button class="gold-btn"
                        onclick="addToCart(${product.id}); closeProduct();">
                    Add to Shopping Bag
                </button>

                <button class="add-btn"
                        onclick="buyNow(${product.id})">
                    Buy Now on WhatsApp
                </button>

            </div>

        </div>
    `;

    document.getElementById("product-modal").showModal();
}

function closeProduct() {

    document.getElementById("product-modal").close();
}

// WhatsApp Function

function openWhatsApp(message) {

    if (!/^\d{10,15}$/.test(WHATSAPP_NUMBER)) {

        showToast("Please configure the shop WhatsApp number.");

        return;
    }

    const url =
        `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;

    window.open(url, "_blank", "noopener,noreferrer");
}

// Buy Now

function buyNow(id) {

    const product = products.find(p => p.id === id);

    if (!product) return;

    const message =
        `Hello Sailaja Saree Collection!\n\n` +
        `I am interested in ordering:\n` +
        `${product.name}\n` +
        `Price: ${money(product.price)}\n\n` +
        `Please confirm availability.`;

    openWhatsApp(message);
}

// Cart Checkout

function checkout() {

    if (cart.length === 0) {

        showToast("Your shopping bag is empty.");

        return;
    }

    let message = "Hello Sailaja Saree Collection!\n\n";

    message += "I would like to order these sarees:\n\n";

    let total = 0;

    cart.forEach((item, index) => {

        const product = products.find(p => p.id === item.id);

        const subtotal = product.price * item.quantity;

        total += subtotal;

        message +=
            `${index + 1}. ${product.name}\n` +
            `Quantity: ${item.quantity}\n` +
            `Price: ${money(subtotal)}\n\n`;
    });

    message += `Total: ${money(total)}\n\n`;

    message += "Please confirm availability and delivery charges.";

    openWhatsApp(message);
}

function contactWhatsApp() {

    openWhatsApp(
        "Hello Sailaja Saree Collection! I would like to know more about your sarees."
    );
}

// Toast Notification

function showToast(message) {

    const toast = document.getElementById("toast");

    toast.textContent = message;

    toast.classList.add("show");

    clearTimeout(toastTimer);

    toastTimer = setTimeout(() => {

        toast.classList.remove("show");

    }, 3000);
}

// Mobile Navigation

function toggleMenu() {

    document.getElementById("navbar").classList.toggle("open");
}

document.querySelectorAll("nav a").forEach(link => {

    link.addEventListener("click", () => {

        document.getElementById("navbar").classList.remove("open");
    });
});

// Sticky Header

function updateHeader() {

    document.querySelector("header").classList.toggle(
        "scrolled",
        window.scrollY > 50
    );
}

window.addEventListener("scroll", updateHeader);

updateHeader();

// Initial Display

displayProducts();
updateCart();

// GSAP Animations

const reducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
).matches;

function startAnimations() {

    const loader = document.querySelector(".loader");

    if (reducedMotion || typeof gsap === "undefined") {

        loader.style.display = "none";

        return;
    }

    // Luxury Loader Animation

    const intro = gsap.timeline();

    intro.from(".loader-content", {
        opacity: 0,
        y: 30,
        duration: 0.7
    });

    intro.to(".loader", {
        yPercent: -100,
        duration: 0.9,
        delay: 0.5,
        ease: "power4.inOut"
    });

    intro.set(".loader", {
        display: "none"
    });

    intro.from(".hero-content > *", {
        opacity: 0,
        y: 60,
        duration: 1,
        stagger: 0.2,
        ease: "power3.out"
    }, "-=0.3");

    intro.from("header", {
        opacity: 0,
        y: -30,
        duration: 0.7
    }, "-=0.8");

    if (typeof ScrollTrigger === "undefined") return;

    gsap.registerPlugin(ScrollTrigger);

    // Expanding Scroll-Scrubbed Hero

    gsap.fromTo(".hero-image", {
        scale: 0.86,
        borderRadius: "35px"
    }, {
        scale: 1,
        borderRadius: "0px",
        ease: "none",
        scrollTrigger: {
            trigger: ".hero",
            start: "top top",
            end: "+=350",
            scrub: 1,
            pin: true
        }
    });

    // Section Heading Reveal

    gsap.utils.toArray(".section-heading, .about-content, .contact h2")
        .forEach(element => {

            gsap.from(element, {
                opacity: 0,
                y: 60,
                duration: 1,
                ease: "power3.out",
                scrollTrigger: {
                    trigger: element,
                    start: "top 85%",
                    once: true
                }
            });
        });

    // Product Collection Reveal

    gsap.from(".product-grid", {
        opacity: 0,
        y: 70,
        duration: 1.2,
        scrollTrigger: {
            trigger: ".product-grid",
            start: "top 90%",
            once: true
        }
    });

    // About Image Animation

    gsap.from(".about-image", {
        opacity: 0,
        scale: 0.92,
        duration: 1.2,
        scrollTrigger: {
            trigger: ".about",
            start: "top 80%",
            once: true
        }
    });
}

startAnimations();

// =================================
// PREMIUM 3D INTERACTIVE EFFECTS
// =================================

const luxuryMotion = window.matchMedia(
    "(hover: hover) and (pointer: fine) and " +
    "(prefers-reduced-motion: no-preference)"
);

if (luxuryMotion.matches && typeof gsap !== "undefined") {

    // 3D Product Card Tilt

    const luxuryGrid = document.querySelector(".product-grid");

    luxuryGrid.addEventListener("pointermove", (event) => {

        const card = event.target.closest(".product-card");

        if (!card) return;
        if (card.querySelector(".magnifying")) {

    gsap.to(card, {
        rotateX: 0,
        rotateY: 0,
        y: 0,
        scale: 1,
        duration: 0.2,
        overwrite: "auto"
    });

    return;
}

        const rect = card.getBoundingClientRect();

        const x = event.clientX - rect.left;
        const y = event.clientY - rect.top;

        const centerX = rect.width / 2;
        const centerY = rect.height / 2;

        const rotateX = -(y - centerY) / centerY * 6;
        const rotateY = (x - centerX) / centerX * 6;

        gsap.to(card, {
            rotateX: rotateX,
            rotateY: rotateY,
            y: -5,
            scale: 1.015,
            transformPerspective: 1200,
            duration: 0.45,
            ease: "power2.out",
            overwrite: "auto"
        });

        card.style.setProperty(
            "--light-x",
            `${x / rect.width * 100}%`
        );

        card.style.setProperty(
            "--light-y",
            `${y / rect.height * 100}%`
        );

    });

    luxuryGrid.addEventListener("pointerout", (event) => {

        const card = event.target.closest(".product-card");

        if (!card) return;

        if (card.contains(event.relatedTarget)) return;

        gsap.to(card, {
            rotateX: 0,
            rotateY: 0,
            scale: 1,
            y: 0,
            duration: 0.7,
            ease: "power3.out",
            overwrite: "auto"
        });

    });


    // Cinematic Hero Mouse Parallax

    const luxuryHero = document.querySelector(".hero");

    const luxuryHeroImage = document.querySelector(
        ".hero-image img"
    );

    const luxuryHeroContent = document.querySelector(
        ".hero-content"
    );

    luxuryHero.addEventListener("pointermove", (event) => {

        const rect = luxuryHero.getBoundingClientRect();

        const x = (event.clientX - rect.left) / rect.width - 0.5;
        const y = (event.clientY - rect.top) / rect.height - 0.5;

        gsap.to(luxuryHeroImage, {
            x: x * 22,
            y: y * 18,
            duration: 1.2,
            ease: "power3.out",
            overwrite: "auto"
        });

        gsap.to(luxuryHeroContent, {
            x: x * -12,
            y: y * -8,
            duration: 1.2,
            ease: "power3.out",
            overwrite: "auto"
        });

    });

    luxuryHero.addEventListener("pointerleave", () => {

        gsap.to(
            [luxuryHeroImage, luxuryHeroContent],
            {
                x: 0,
                y: 0,
                duration: 1,
                ease: "power3.out",
                overwrite: "auto"
            }
        );

    });


    // Magnetic Luxury Buttons

    document.querySelectorAll(".gold-btn").forEach(button => {

        button.addEventListener("pointermove", event => {

            const rect = button.getBoundingClientRect();

            const x = event.clientX - rect.left - rect.width / 2;

            const y = event.clientY - rect.top - rect.height / 2;

            gsap.to(button, {
                x: x * 0.12,
                y: y * 0.2,
                duration: 0.4,
                ease: "power2.out",
                overwrite: "auto"
            });

        });

        button.addEventListener("pointerleave", () => {

            gsap.to(button, {
                x: 0,
                y: 0,
                duration: 0.6,
                ease: "power3.out",
                overwrite: "auto"
            });

        });

    });

}

// ==================================
// LUXURY 3D SAREE CAROUSEL
// ==================================

const royalStage = document.getElementById("royal-stage");

if (royalStage && products.length > 0) {

    let royalIndex = 0;
    let dragStartX = 0;
    let dragging = false;
    let suppressClick = false;

    const royalProducts = products;

    // Create Saree Cards

    royalStage.innerHTML = royalProducts.map((product, index) => `
        <button
            class="royal-card"
            data-index="${index}"
            aria-label="Explore ${product.name}">

            <img
                src="${product.image}"
                alt="${product.name}"
                loading="lazy"
                draggable="false">

        </button>
    `).join("");

    const royalCards = royalStage.querySelectorAll(".royal-card");

    // Update 3D Carousel

    function updateRoyalCarousel() {

        const mobile = window.innerWidth <= 768;

        const spacing = mobile ? 105 : 220;

        const total = royalProducts.length;

        royalCards.forEach((card, index) => {

            let offset = index - royalIndex;

            if (offset > total / 2) {
                offset -= total;
            }

            if (offset < -total / 2) {
                offset += total;
            }

            const distance = Math.abs(offset);

            const translateX = offset * spacing;

            const translateZ = -distance * 130;

            const rotateY = offset * -32;

            const scale = Math.max(
                0.5,
                1 - distance * 0.12
            );

            card.style.transform = `
                translateX(calc(-50% + ${translateX}px))
                translateZ(${translateZ}px)
                rotateY(${rotateY}deg)
                scale(${scale})
            `;

            card.style.zIndex = 10 - distance;

            card.style.opacity =
                distance > 2 ? 0 : 1 - distance * 0.22;

            card.style.filter =
                `brightness(${1 - Math.min(distance, 3) * 0.12})`;

            card.style.pointerEvents =
                distance > 2 ? "none" : "auto";

            card.tabIndex = distance > 2 ? -1 : 0;

            card.classList.toggle(
                "active",
                offset === 0
            );

        });

        // Update Selected Product Details

        const product = royalProducts[royalIndex];

        document.getElementById("royal-name").textContent =
            product.name;

        document.getElementById("royal-category").textContent =
            product.category;

        document.getElementById("royal-price").textContent =
            money(product.price);

        document.getElementById("royal-counter").textContent =
            String(royalIndex + 1).padStart(2, "0") +
            " / " +
            String(total).padStart(2, "0");

    }

    // Rotate Carousel

    function moveRoyalCarousel(direction) {

        royalIndex = (
            royalIndex +
            direction +
            royalProducts.length
        ) % royalProducts.length;

        updateRoyalCarousel();

    }

    // Previous Button

    document.getElementById("royal-prev")
        .addEventListener("click", () => {

            moveRoyalCarousel(-1);

        });

    // Next Button

    document.getElementById("royal-next")
        .addEventListener("click", () => {

            moveRoyalCarousel(1);

        });

    // Click on Saree Card

    royalCards.forEach((card, index) => {

        card.addEventListener("click", () => {

            if (suppressClick) return;

            if (index === royalIndex) {

                openProduct(royalProducts[index].id);

            } else {

                royalIndex = index;

                updateRoyalCarousel();

            }

        });

    });

    // Explore Button

    document.getElementById("royal-explore")
        .addEventListener("click", () => {

            openProduct(
                royalProducts[royalIndex].id
            );

        });

    // Mouse Drag and Mobile Swipe

    royalStage.addEventListener("pointerdown", event => {

        if (event.button !== 0) return;

        dragStartX = event.clientX;

        dragging = true;

        suppressClick = false;

    });

    window.addEventListener("pointerup", event => {

        if (!dragging) return;

        const difference = event.clientX - dragStartX;

        if (Math.abs(difference) > 45) {

            suppressClick = true;

            moveRoyalCarousel(
                difference < 0 ? 1 : -1
            );

            setTimeout(() => {
                suppressClick = false;
            }, 100);

        }

        dragging = false;

    });

    window.addEventListener("pointercancel", () => {
        dragging = false;
    });

    // Keyboard Navigation

    royalStage.addEventListener("keydown", event => {

        if (event.key === "ArrowLeft") {
            event.preventDefault();
            moveRoyalCarousel(-1);
        }

        if (event.key === "ArrowRight") {
            event.preventDefault();
            moveRoyalCarousel(1);
        }

    });

    // Responsive Carousel

    window.addEventListener(
        "resize",
        updateRoyalCarousel
    );

    // Initialize

    updateRoyalCarousel();

}

// ==================================
// LUXURY EDITORIAL ANIMATIONS
// ==================================

(() => {

    const editorial = document.querySelector(".editorial");

    if (!editorial) return;

    const reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
    ).matches;

    if (
        reducedMotion ||
        typeof gsap === "undefined" ||
        typeof ScrollTrigger === "undefined"
    ) return;

    gsap.registerPlugin(ScrollTrigger);

    // Cinematic Image Reveal

    gsap.from(".editorial-main-image", {

        clipPath: "inset(100% 0 0 0)",
        duration: 1.6,
        ease: "power4.out",

        scrollTrigger: {
            trigger: editorial,
            start: "top 75%",
            once: true
        }

    });

    // Secondary Image Entrance

    gsap.from(".editorial-small-image", {

        opacity: 0,
        y: 70,
        duration: 1.4,
        delay: 0.3,
        ease: "power3.out",

        scrollTrigger: {
            trigger: editorial,
            start: "top 70%",
            once: true
        }

    });

    // Elegant Text Reveal

    gsap.from(".editorial-content > *", {

        opacity: 0,
        y: 40,
        duration: 1.2,
        stagger: 0.15,
        ease: "power3.out",

        scrollTrigger: {
            trigger: ".editorial-content",
            start: "top 85%",
            once: true
        }

    });

    // Floating Brand Seal

    gsap.fromTo(".editorial-stamp",

        { rotation: -15, y: -20 },

        {
            rotation: 15,
            y: 20,
            ease: "none",

            scrollTrigger: {
                trigger: editorial,
                start: "top bottom",
                end: "bottom top",
                scrub: 1.5
            }
        }

    );

    // Photography Parallax

    gsap.fromTo(".editorial-main-image img",

        { yPercent: -3, scale: 1.12 },

        {
            yPercent: 3,
            scale: 1.12,
            ease: "none",

            scrollTrigger: {
                trigger: editorial,
                start: "top bottom",
                end: "bottom top",
                scrub: 1
            }
        }

    );

})();

// =================================
// LUXURY NAVIGATION SCROLL EFFECT
// =================================

(() => {

    const navbar = document.querySelector(
        "#navbar, .navbar, .site-header, header"
    );

    if (!navbar) return;

    navbar.classList.add("luxury-navbar");

    function updateLuxuryNavbar() {

        navbar.classList.toggle(
            "nav-scrolled",
            window.scrollY > 50
        );

    }

    window.addEventListener(
        "scroll",
        updateLuxuryNavbar,
        { passive: true }
    );

    updateLuxuryNavbar();

})();

// =================================
// INTERACTIVE SAREE MAGNIFIER
// =================================

(() => {

    const zoomLevel = 2.5;

    const desktop = window.matchMedia(
        "(hover: hover) and (pointer: fine)"
    );

    function enableMagnifier(container) {

        if (container.dataset.magnifierReady) return;

        const image = container.querySelector("img");

        if (!image) return;

        container.dataset.magnifierReady = "true";

        container.classList.add("saree-magnifiable");

        const lens = document.createElement("div");

        lens.className = "saree-magnifier";

        lens.setAttribute("aria-hidden", "true");

        container.appendChild(lens);

        // Move Magnifying Glass

        container.addEventListener("pointermove", event => {

            if (!desktop.matches) return;

            if (!image.complete || !image.naturalWidth) return;

            // Keep product buttons accessible

            if (event.target.closest("button, a")) {
                hideMagnifier();
                return;
            }

            container.classList.add("magnifying");

            const rect = image.getBoundingClientRect();

            const parentRect =
                container.getBoundingClientRect();

            const x = event.clientX - rect.left;

            const y = event.clientY - rect.top;

            if (
                x < 0 || y < 0 ||
                x > rect.width || y > rect.height
            ) {
                hideMagnifier();
                return;
            }

            const radius = 70;

            const imageScale = Math.max(
                rect.width / image.naturalWidth,
                rect.height / image.naturalHeight
            );

            const imageWidth =
                image.naturalWidth * imageScale;

            const imageHeight =
                image.naturalHeight * imageScale;

            const cropX = (imageWidth - rect.width) / 2;

            const cropY = (imageHeight - rect.height) / 2;

            lens.style.backgroundImage =
                `url("${image.currentSrc || image.src}")`;

            lens.style.backgroundSize =
                `${imageWidth * zoomLevel}px
                 ${imageHeight * zoomLevel}px`;

            lens.style.left =
                event.clientX - parentRect.left - radius + "px";

            lens.style.top =
                event.clientY - parentRect.top - radius + "px";

            lens.style.backgroundPosition =
                `${radius - (x + cropX) * zoomLevel}px
                 ${radius - (y + cropY) * zoomLevel}px`;

            lens.classList.add("visible");

        });

        // Hide Magnifying Glass

        function hideMagnifier() {

            lens.classList.remove("visible");

            container.classList.remove("magnifying");

        }

        container.addEventListener(
            "pointerleave",
            hideMagnifier
        );

    }

    // Apply to Existing Product Images

    function initializeMagnifiers() {

        document.querySelectorAll(
            ".product-image"
        ).forEach(enableMagnifier);

    }

    initializeMagnifiers();

    // Support Search and Product Filters

    const grid = document.querySelector(".product-grid");

    if (grid) {

        const observer = new MutationObserver(
            initializeMagnifiers
        );

        observer.observe(grid, {
            childList: true,
            subtree: true
        });

    }

})();

// ==================================
// LUXURY CART ICON ANIMATION
// ==================================

(() => {

    document.addEventListener("click", event => {

        const addButton = event.target.closest(
            ".add-to-cart, .add-cart, .add-btn, [data-add-to-cart]"
        );

        if (!addButton) return;

        const cartIcon = document.querySelector(
            "#cartBtn, #cartButton, .cart-btn, .cart-icon"
        );

        if (!cartIcon) return;

        cartIcon.classList.remove("cart-icon-pulse");

        void cartIcon.offsetWidth;

        cartIcon.classList.add("cart-icon-pulse");

        setTimeout(() => {

            cartIcon.classList.remove("cart-icon-pulse");

        }, 500);

    });

})();

// =================================
// ADVANCED COLLECTION FILTERS
// =================================






