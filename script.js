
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
