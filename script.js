// ==============================
// WHATSAPP NUMBER
// ==============================

const WHATSAPP_NUMBER = "919121213984";


// ==============================
// PRODUCT DATA
// ==============================

const sareeModels = [

    {
        id: 1,
        name: "Royal Kanjivaram Silk",
        category: "Silk",
        price: 2499,
        image: "images/saree1.jpg",
        tag: "BESTSELLER",
        colour: "Original",
        description: "A beautiful traditional silk saree with an elegant golden border."
    },

    {
        id: 2,
        name: "Banarasi Royal Elegance",
        category: "Silk",
        price: 3299,
        image: "images/saree2.jpg",
        tag: "PREMIUM",
        colour: "Original",
        description: "A luxurious Banarasi-style saree for festivals and special occasions."
    },

    {
        id: 3,
        name: "Elegant Designer Saree",
        category: "Designer",
        price: 1899,
        image: "images/saree3.jpg",
        tag: "NEW ARRIVAL",
        colour: "Original",
        description: "A graceful designer saree with a modern and sophisticated look."
    },

    {
        id: 4,
        name: "Traditional Cotton Saree",
        category: "Cotton",
        price: 999,
        image: "images/saree4.jpg",
        tag: "EVERYDAY EDIT",
        colour: "Original",
        description: "A comfortable and elegant cotton saree for everyday wear."
    },

    {
        id: 5,
        name: "Royal Bridal Pattu",
        category: "Wedding",
        price: 4999,
        image: "images/saree5.jpg",
        tag: "BRIDAL EDIT",
        colour: "Original",
        description: "A royal wedding saree designed for unforgettable celebrations."
    },

    {
        id: 6,
        name: "Luxury Organza Saree",
        category: "Designer",
        price: 2199,
        image: "images/saree6.jpg",
        tag: "TRENDING",
        colour: "Original",
        description: "A lightweight organza-style saree with a graceful contemporary finish."
    }

];


// ==============================
// ADDITIONAL COLOUR VARIANTS
// ==============================

const extraVariants = [

    // Add new colours here later.

];


// ==============================
// RETIRED IDENTIFICATION NUMBERS
// ==============================

// Keep permanently deleted product IDs here.
// Never assign these numbers to new sarees.

const retiredProductIds = [];

const retiredSareeCodes = [];


// ==============================
// GENERATE PERMANENT SAREE ID
// ==============================

function generateSareeCode(modelId, variantNo) {

    return "SL-" +
        String(modelId).padStart(3, "0") +
        "-" +
        String(variantNo).padStart(2, "0");

}


// ==============================
// CREATE PRODUCT LIST
// ==============================

const products = sareeModels.map(model => ({

    ...model,

    modelId: model.id,

    variantNo: 1,

    sareeCode: generateSareeCode(
        model.id,
        1
    )

}));


// ==============================
// CREATE ADDITIONAL VARIANTS
// ==============================

extraVariants.forEach(variant => {

    const model = sareeModels.find(
        item => item.id === variant.modelId
    );

    if (!model) {

        throw new Error(
            "Invalid saree model: " +
            variant.modelId
        );

    }

    products.push({

        ...model,

        ...variant,

        sareeCode: generateSareeCode(
            variant.modelId,
            variant.variantNo
        )

    });

});


// ==============================
// VALIDATE UNIQUE PRODUCT IDS
// ==============================

function validateProductIds() {

    const usedIds = new Set(
        retiredProductIds
    );

    const usedCodes = new Set(
        retiredSareeCodes
    );

    products.forEach(product => {

        if (
            !Number.isSafeInteger(product.id) ||
            product.id < 1 ||
            !Number.isSafeInteger(product.modelId) ||
            product.modelId < 1 ||
            !Number.isSafeInteger(product.variantNo) ||
            product.variantNo < 1
        ) {

            throw new Error(
                "Invalid product ID"
            );

        }

        if (usedIds.has(product.id)) {

            throw new Error(
                "Duplicate or retired Product ID: " +
                product.id
            );

        }

        if (usedCodes.has(product.sareeCode)) {

            throw new Error(
                "Duplicate or retired Saree ID: " +
                product.sareeCode
            );

        }

        usedIds.add(product.id);

        usedCodes.add(product.sareeCode);

    });

}

validateProductIds();


// ==============================
// FIND PRODUCT
// ==============================

function getProduct(id) {

    return products.find(
        product => product.id === Number(id)
    );

}


// ==============================
// GET SAREE CODE
// ==============================

function sareeCode(id) {

    const product = getProduct(id);

    return product
        ? product.sareeCode
        : "";

}


// ==============================
// GET MODEL CODE
// ==============================

function getModelCode(modelId) {

    return "SL-" +
        String(modelId).padStart(3, "0");

}


// ==============================
// GET COLOURS OF SAME MODEL
// ==============================

function getProductVariants(modelId) {

    return products.filter(
        product => product.modelId === modelId
    );

}


// ==============================
// SELECTED COLOURS
// ==============================

const selectedVariants = new Map();

function selectVariant(modelId, productId) {

    const product = getProduct(productId);

    if (
        !product ||
        product.modelId !== modelId
    ) return;

    selectedVariants.set(
        modelId,
        productId
    );

    displayProducts();

}


// ==============================
// SAFE LOCAL STORAGE
// ==============================

function readStorage(key, fallback) {

    try {

        return JSON.parse(
            localStorage.getItem(key)
        ) ?? fallback;

    } catch {

        return fallback;

    }

}


function saveStorage(key, value) {

    try {

        localStorage.setItem(
            key,
            JSON.stringify(value)
        );

    } catch (error) {

        console.warn(
            "Storage unavailable",
            error
        );

    }

}


// ==============================
// SHOPPING BAG STORAGE
// ==============================

let cart = readStorage(
    "sailajaCart",
    []
);

if (!Array.isArray(cart)) {

    cart = [];

}

cart = cart.filter(item =>

    item &&
    getProduct(item.id) &&
    Number.isInteger(item.quantity) &&
    item.quantity > 0

).map(item => ({

    id: Number(item.id),

    quantity: item.quantity

}));


// ==============================
// WISHLIST STORAGE
// ==============================

let wishlist = readStorage(
    "sailajaWishlist",
    []
);

if (!Array.isArray(wishlist)) {

    wishlist = [];

}

wishlist = [...new Set(

    wishlist.map(Number).filter(id =>
        getProduct(id)
    )

)];


// ==============================
// WEBSITE VARIABLES
// ==============================

let selectedCategory = "All";

let searchText = "";

let selectedPrice = "all";

let selectedSort = "default";

let wishlistOnly = false;

let toastTimer;

let backButton = null;


// ==============================
// CURRENCY FORMAT
// ==============================

const money = amount =>

    "₹" + Number(amount).toLocaleString("en-IN");


// ==============================
// MOTION SETTINGS
// ==============================

const reducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
).matches;

const desktopMotion = window.matchMedia(
    "(hover: hover) and (pointer: fine)"
);


// ==============================
// ADVANCED FILTER CONTROLS
// ==============================

function createCollectionControls() {

    const grid = document.getElementById(
        "product-grid"
    );

    if (!grid) return;

    if (document.getElementById(
        "advanced-controls"
    )) return;


    const controls = document.createElement(
        "div"
    );

    controls.id = "advanced-controls";

    controls.className = "collection-tools";


    controls.innerHTML = `

        <div class="advanced-filters">


            <select
                id="price-filter"
                aria-label="Filter by price">

                <option value="all">

                    All Prices

                </option>

                <option value="under1500">

                    Under ₹1,500

                </option>

                <option value="1500to3000">

                    ₹1,500 - ₹3,000

                </option>

                <option value="above3000">

                    Above ₹3,000

                </option>

            </select>


            <select
                id="sort-filter"
                aria-label="Sort products">

                <option value="default">

                    Featured

                </option>

                <option value="low">

                    Price: Low to High

                </option>

                <option value="high">

                    Price: High to Low

                </option>

                <option value="name">

                    Name: A to Z

                </option>

            </select>


            <button
                id="reset-filters"
                class="collection-reset">

                Reset Filters

            </button>


        </div>


        <p
            id="collection-count"
            class="collection-count"
            aria-live="polite">

        </p>

    `;


    grid.before(controls);


    document.getElementById("price-filter")
        .addEventListener("change", event => {

            selectedPrice = event.target.value;

            displayProducts();

        });


    document.getElementById("sort-filter")
        .addEventListener("change", event => {

            selectedSort = event.target.value;

            displayProducts();

        });


    document.getElementById("reset-filters")
        .addEventListener(
            "click",
            resetFilters
        );

}


// ==============================
// RESET FILTERS
// ==============================

function resetFilters() {

    selectedCategory = "All";

    searchText = "";

    selectedPrice = "all";

    selectedSort = "default";

    wishlistOnly = false;


    const search = document.getElementById(
        "search"
    );

    const price = document.getElementById(
        "price-filter"
    );

    const sort = document.getElementById(
        "sort-filter"
    );


    if (search) search.value = "";

    if (price) price.value = "all";

    if (sort) sort.value = "default";


    document.querySelectorAll(".filter")
        .forEach(button => {

            button.classList.toggle(

                "active",

                button.dataset.category === "All"

            );

        });


    displayProducts();

}


// ==============================
// INITIALIZE CATEGORY AND SEARCH
// ==============================

function initializeFilters() {

    document.querySelectorAll(".filter")
        .forEach(button => {

            button.addEventListener("click", () => {

                document.querySelectorAll(".filter")
                    .forEach(btn => {

                        btn.classList.remove(
                            "active"
                        );

                    });


                button.classList.add("active");

                selectedCategory =
                    button.dataset.category;

                displayProducts();

            });

        });


    const search = document.getElementById(
        "search"
    );


    if (search) {

        search.placeholder =
            "Search saree name or ID...";


        search.addEventListener(
            "input",
            event => {

                searchText = event.target.value
                    .toLowerCase()
                    .trim();

                displayProducts();

            }
        );

    }

}


// ==============================
// NAVBAR WISHLIST COUNT
// ==============================

function updateWishlistCount() {

    const count = document.getElementById(
        "wishlist-count"
    );

    if (count) {

        count.textContent = wishlist.length;

    }

}


// ==============================
// OPEN OR CLOSE WISHLIST
// ==============================

function openWishlist() {

    const wasOpen = wishlistOnly;

    resetFilters();

    wishlistOnly = !wasOpen;

    displayProducts();


    document.getElementById("collections")
        ?.scrollIntoView({

            behavior: "smooth"

        });

}


// ==============================
// BACK TO COLLECTION BUTTON
// ==============================

function initializeWishlistNavigation() {

    const controls = document.querySelector(
        ".collection-controls"
    );

    if (!controls) return;


    backButton = document.createElement(
        "button"
    );

    backButton.id = "back-to-collection";

    backButton.type = "button";

    backButton.style.display = "none";


    backButton.innerHTML = `

        <i class="fa-solid fa-arrow-left"></i>

        Back to Collection

    `;


    backButton.addEventListener(
        "click",
        () => {

            resetFilters();

            document.getElementById("collections")
                ?.scrollIntoView({

                    behavior: "smooth"

                });

        }
    );


    controls.before(backButton);

    updateWishlistCount();

}


// ==============================
// UPDATE WISHLIST NAVIGATION
// ==============================

function updateWishlistNavigation() {

    updateWishlistCount();


    if (backButton) {

        backButton.style.display =

            wishlistOnly
                ? "inline-flex"
                : "none";

    }


    document.querySelector(".nav-wishlist")
        ?.classList.toggle(

            "active",

            wishlistOnly

        );

}


// ==============================
// ADD OR REMOVE WISHLIST PRODUCT
// ==============================

function toggleWishlist(id) {

    const product = getProduct(id);

    if (!product) return;


    if (wishlist.includes(product.id)) {

        wishlist = wishlist.filter(

            item => item !== product.id

        );

        showToast(
            "Removed from your wishlist"
        );

    } else {

        wishlist.push(product.id);

        showToast(
            "Added to your wishlist!"
        );

    }


    saveStorage(
        "sailajaWishlist",
        wishlist
    );


    updateWishlistCount();

    displayProducts();

}


// ==============================
// END OF PART 1
// ==============================
// ==============================
// COLOUR SELECTION BUTTONS
// ==============================

function colourOptions(product, variants, modal = false) {

    if (variants.length <= 1) return "";

    return `

        <div class="variant-options">

            <span>Choose Colour:</span>

            ${variants.map(variant => `

                <button
                    type="button"

                    class="variant-choice ${
                        variant.id === product.id
                            ? "active"
                            : ""
                    }"

                    onclick="${
                        modal
                            ? `selectModalVariant(${variant.id})`
                            : `selectVariant(${variant.modelId}, ${variant.id})`
                    }"

                    aria-pressed="${
                        variant.id === product.id
                    }">

                    ${variant.colour}

                </button>

            `).join("")}

        </div>

    `;

}


// ==============================
// DISPLAY PRODUCTS
// ==============================

function displayProducts() {

    const grid = document.getElementById(
        "product-grid"
    );

    if (!grid) return;


    const query = searchText
        .trim()
        .toLowerCase();


    // Filter Products

    let filteredProducts = products.filter(product => {

        const categoryMatch =

            selectedCategory === "All" ||

            product.category === selectedCategory;


        const searchMatch = [

            product.name,
            product.category,
            product.description,
            product.colour,
            product.sareeCode,
            getModelCode(product.modelId)

        ].some(value =>

            String(value || "")
                .toLowerCase()
                .includes(query)

        );


        let priceMatch = true;


        if (selectedPrice === "under1500") {

            priceMatch = product.price < 1500;

        }


        if (selectedPrice === "1500to3000") {

            priceMatch =

                product.price >= 1500 &&

                product.price <= 3000;

        }


        if (selectedPrice === "above3000") {

            priceMatch = product.price > 3000;

        }


        const wishlistMatch =

            !wishlistOnly ||

            wishlist.includes(product.id);


        return categoryMatch &&
               searchMatch &&
               priceMatch &&
               wishlistMatch;

    });


    // ==============================
    // GROUP PRODUCTS BY MODEL
    // ==============================

    const matchingVariants = [...filteredProducts];


    if (!wishlistOnly) {

        const groups = new Map();


        matchingVariants.forEach(product => {

            if (!groups.has(product.modelId)) {

                groups.set(
                    product.modelId,
                    []
                );

            }


            groups.get(product.modelId)
                .push(product);

        });


        filteredProducts = [...groups.values()]
            .map(group => {

                const selectedId =
                    selectedVariants.get(
                        group[0].modelId
                    );


                return group.find(

                    product =>
                        product.id === selectedId

                ) || group[0];

            });

    }


    // ==============================
    // SORT PRODUCTS
    // ==============================

    if (selectedSort === "low") {

        filteredProducts.sort(
            (a, b) => a.price - b.price
        );

    }


    if (selectedSort === "high") {

        filteredProducts.sort(
            (a, b) => b.price - a.price
        );

    }


    if (selectedSort === "name") {

        filteredProducts.sort(
            (a, b) => a.name.localeCompare(b.name)
        );

    }


    // ==============================
    // COLLECTION COUNT
    // ==============================

    const count = document.getElementById(
        "collection-count"
    );


    if (count) {

        const totalModels = new Set(

            products.map(
                product => product.modelId
            )

        ).size;


        count.textContent = wishlistOnly

            ? `Showing ${filteredProducts.length} saved sarees`

            : `Showing ${filteredProducts.length} of ${totalModels} models`;

    }


    updateWishlistNavigation();


    // ==============================
    // EMPTY COLLECTION
    // ==============================

    if (!filteredProducts.length) {

        grid.innerHTML = `

            <div class="collection-empty">

                <span>
                    ${wishlistOnly ? "♡" : "✦"}
                </span>

                <h3>

                    ${
                        wishlistOnly
                            ? "Your Wishlist is Empty"
                            : "No Sarees Found"
                    }

                </h3>

                <p>

                    ${
                        wishlistOnly

                            ? "Save your favourite sarees here."

                            : "Try searching another saree name, colour or ID."
                    }

                </p>

                <button
                    class="gold-btn"
                    onclick="resetFilters()">

                    Explore All Sarees

                </button>

            </div>

        `;

        return;

    }


    // ==============================
    // PRODUCT CARDS
    // ==============================

    grid.innerHTML = filteredProducts.map(product => {

        const saved = wishlist.includes(
            product.id
        );


        const variants = matchingVariants.filter(

            item => item.modelId === product.modelId

        );


        return `

            <article
                class="product-card"
                data-id="${product.id}">


                <div class="product-image">


                    <img
                        src="${product.image}"
                        alt="${product.name} - ${product.colour}"
                        loading="lazy"
                        onclick="openProduct(${product.id})">


                    <span class="product-tag">

                        ${product.tag}

                    </span>


                    <button

                        type="button"

                        class="wishlist-heart ${
                            saved ? "saved" : ""
                        }"

                        onclick="toggleWishlist(${product.id})"

                        aria-label="Add or remove wishlist"

                        aria-pressed="${saved}">

                        ${saved ? "♥" : "♡"}

                    </button>


                    <button
                        class="quick-view"
                        onclick="openProduct(${product.id})">

                        Quick View

                    </button>


                </div>


                <div class="product-info">


                    <span class="product-category">

                        ${product.category.toUpperCase()}

                    </span>


                    <h3>

                        ${product.name}

                    </h3>


                    <p class="saree-code">

                        Saree ID: ${product.sareeCode}

                    </p>


                    <p class="variant-label">

                        Colour: ${product.colour}

                    </p>


                    ${

                        wishlistOnly

                            ? ""

                            : colourOptions(
                                product,
                                variants
                            )

                    }


                    <p class="price">

                        ${money(product.price)}

                    </p>


                    <button
                        class="add-btn"
                        onclick="addToCart(${product.id})">

                        <i class="fa-solid fa-bag-shopping"></i>

                        Add to Bag

                    </button>


                </div>


            </article>

        `;

    }).join("");


    // Preserve Fabric Magnification

    if (typeof enableProductMagnifiers === "function") {

        enableProductMagnifiers();

    }

}


// ==============================
// ADD TO SHOPPING BAG
// ==============================

function addToCart(id, quantity = 1) {

    const product = getProduct(id);

    if (!product) return;


    quantity = Number(quantity);


    if (

        !Number.isInteger(quantity) ||

        quantity < 1

    ) return;


    const existing = cart.find(

        item => item.id === product.id

    );


    if (existing) {

        existing.quantity += quantity;

    } else {

        cart.push({

            id: product.id,

            quantity: quantity

        });

    }


    updateCart();


    showToast(

        product.name +

        " (" + product.colour + ")" +

        " added to your bag!"

    );


    // Shopping Bag Animation

    const cartIcon = document.getElementById(
        "cart-count"
    )?.closest("button");


    if (

        cartIcon &&

        typeof gsap !== "undefined" &&

        !reducedMotion

    ) {

        gsap.fromTo(

            cartIcon,

            {
                scale: 1
            },

            {
                scale: 1.2,

                duration: 0.2,

                repeat: 1,

                yoyo: true,

                overwrite: "auto"
            }

        );

    }

}


// ==============================
// UPDATE SHOPPING BAG
// ==============================

function updateCart() {

    saveStorage(
        "sailajaCart",
        cart
    );


    const count = cart.reduce(

        (sum, item) =>
            sum + item.quantity,

        0

    );


    const cartCount = document.getElementById(
        "cart-count"
    );


    if (cartCount) {

        cartCount.textContent = count;

    }


    const cartItems = document.getElementById(
        "cart-items"
    );


    if (!cartItems) return;


    let total = 0;


    // Empty Shopping Bag

    if (!cart.length) {

        cartItems.innerHTML = `

            <div class="empty-cart">

                <i class="fa-solid fa-bag-shopping"></i>

                <h3>Your Bag is Empty</h3>

                <p>

                    Discover something beautiful
                    in our collection.

                </p>

                <button
                    class="gold-btn"
                    onclick="continueShopping()">

                    Continue Shopping

                </button>

            </div>

        `;

    } else {


        // Display Shopping Bag Items

        cartItems.innerHTML = cart.map(item => {

            const product = getProduct(
                item.id
            );


            if (!product) return "";


            const subtotal =

                product.price * item.quantity;


            total += subtotal;


            return `

                <div class="cart-item">


                    <img
                        src="${product.image}"
                        alt="${product.name} - ${product.colour}">


                    <div class="cart-item-details">


                        <h4>

                            ${product.name}

                        </h4>


                        <p class="saree-code">

                            Saree ID: ${product.sareeCode}

                        </p>


                        <p class="variant-label">

                            Colour: ${product.colour}

                        </p>


                        <p>

                            ${money(subtotal)}

                        </p>


                        <div class="quantity">


                            <button

                                aria-label="Decrease quantity"

                                onclick="changeQuantity(${item.id}, -1)">

                                −

                            </button>


                            <span>

                                ${item.quantity}

                            </span>


                            <button

                                aria-label="Increase quantity"

                                onclick="changeQuantity(${item.id}, 1)">

                                +

                            </button>


                        </div>


                        <button
                            class="remove-btn"
                            onclick="removeItem(${item.id})">

                            <i class="fa-solid fa-trash"></i>

                            Remove

                        </button>


                    </div>


                </div>

            `;

        }).join("");


        cartItems.insertAdjacentHTML(

            "beforeend",

            `

                <button
                    class="continue-shopping-btn"
                    onclick="continueShopping()">

                    <i class="fa-solid fa-arrow-left"></i>

                    Continue Shopping

                </button>

            `

        );

    }


    const totalElement = document.getElementById(
        "cart-total"
    );


    if (totalElement) {

        totalElement.textContent = money(total);

    }

}


// ==============================
// CHANGE SHOPPING BAG QUANTITY
// ==============================

function changeQuantity(id, change) {

    const item = cart.find(

        item => item.id === Number(id)

    );


    if (!item) return;


    item.quantity += change;


    if (item.quantity <= 0) {

        cart = cart.filter(

            item => item.id !== Number(id)

        );

    }


    updateCart();

}


// ==============================
// REMOVE SHOPPING BAG ITEM
// ==============================

function removeItem(id) {

    cart = cart.filter(

        item => item.id !== Number(id)

    );


    updateCart();


    showToast(
        "Item removed from your bag"
    );

}


// ==============================
// OPEN AND CLOSE SHOPPING BAG
// ==============================

function toggleCart() {

    const panel = document.getElementById(
        "cart-panel"
    );


    const overlay = document.getElementById(
        "cart-overlay"
    );


    if (!panel || !overlay) return;


    const isOpen = panel.classList.toggle(
        "open"
    );


    overlay.classList.toggle(

        "open",

        isOpen

    );


    document.body.style.overflow =

        isOpen ? "hidden" : "";

}


// ==============================
// CONTINUE SHOPPING
// ==============================

function continueShopping() {

    const panel = document.getElementById(
        "cart-panel"
    );


    if (panel?.classList.contains("open")) {

        toggleCart();

    }


    resetFilters();


    document.getElementById("collections")
        ?.scrollIntoView({

            behavior: "smooth"

        });

}


// ==============================
// PRODUCT QUICK VIEW
// ==============================

function openProduct(id, quantity = 1) {

    const product = getProduct(id);


    if (!product) return;


    const variants = getProductVariants(
        product.modelId
    );


    const modalContent = document.getElementById(
        "modal-content"
    );


    if (!modalContent) return;


    modalContent.innerHTML = `

        <div class="modal-product">


            <div class="modal-image">

                <img

                    src="${product.image}"

                    alt="${product.name} - ${product.colour}">

            </div>


            <div class="modal-details">


                <span class="product-category">

                    ${product.category.toUpperCase()}

                </span>


                <h2>

                    ${product.name}

                </h2>


                <p class="saree-code">

                    Saree ID: ${product.sareeCode}

                </p>


                <h3 class="modal-price">

                    ${money(product.price)}

                </h3>


                <p>

                    ${product.description}

                </p>


                <p class="variant-label">

                    Selected Colour: ${product.colour}

                </p>


                ${colourOptions(
                    product,
                    variants,
                    true
                )}


                <div class="product-specifications">


                    <div>

                        <span>Model ID</span>

                        <strong>

                            ${getModelCode(product.modelId)}

                        </strong>

                    </div>


                    <div>

                        <span>Saree ID</span>

                        <strong>

                            ${product.sareeCode}

                        </strong>

                    </div>


                    <div>

                        <span>Collection</span>

                        <strong>

                            ${product.category}

                        </strong>

                    </div>


                    <div>

                        <span>Colour</span>

                        <strong>

                            ${product.colour}

                        </strong>

                    </div>


                    <div>

                        <span>Saree Length</span>

                        <strong>

                            Enquire with shop

                        </strong>

                    </div>


                    <div>

                        <span>Blouse Details</span>

                        <strong>

                            Enquire with shop

                        </strong>

                    </div>


                    <div>

                        <span>Availability</span>

                        <strong>

                            Confirm on WhatsApp

                        </strong>

                    </div>


                </div>


                <div class="modal-quantity">


                    <span>Quantity</span>


                    <div class="quantity">


                        <button

                            onclick="changeModalQuantity(-1)"

                            aria-label="Decrease quantity">

                            −

                        </button>


                        <span id="modal-qty">

                            ${quantity}

                        </span>


                        <button

                            onclick="changeModalQuantity(1)"

                            aria-label="Increase quantity">

                            +

                        </button>


                    </div>


                </div>


                <div class="modal-actions">


                    <button
                        class="gold-btn"
                        onclick="addModalToCart(${product.id})">

                        <i class="fa-solid fa-bag-shopping"></i>

                        Add to Shopping Bag

                    </button>


                    <button
                        class="add-btn"
                        onclick="buyNow(
                            ${product.id},
                            getModalQuantity()
                        )">

                        <i class="fa-brands fa-whatsapp"></i>

                        Buy Now on WhatsApp

                    </button>


                </div>


            </div>


        </div>

    `;


    const modal = document.getElementById(
        "product-modal"
    );


    if (modal && !modal.open) {

        modal.showModal();

    }

}


// ==============================
// CHANGE COLOUR INSIDE QUICK VIEW
// ==============================

function selectModalVariant(id) {

    const product = getProduct(id);


    if (!product) return;


    const quantity = getModalQuantity();


    selectedVariants.set(

        product.modelId,

        product.id

    );


    displayProducts();


    openProduct(

        product.id,

        quantity

    );

}


// ==============================
// GET QUICK VIEW QUANTITY
// ==============================

function getModalQuantity() {

    const quantity = document.getElementById(
        "modal-qty"
    );


    return quantity

        ? Number(quantity.textContent) || 1

        : 1;

}


// ==============================
// CHANGE QUICK VIEW QUANTITY
// ==============================

function changeModalQuantity(change) {

    const quantity = document.getElementById(
        "modal-qty"
    );


    if (!quantity) return;


    const current = getModalQuantity();


    quantity.textContent = Math.max(

        1,

        Math.min(
            99,
            current + change
        )

    );

}


// ==============================
// ADD QUICK VIEW PRODUCT TO BAG
// ==============================

function addModalToCart(id) {

    addToCart(

        id,

        getModalQuantity()

    );


    closeProduct();

}


// ==============================
// CLOSE PRODUCT QUICK VIEW
// ==============================

function closeProduct() {

    const modal = document.getElementById(
        "product-modal"
    );


    if (modal?.open) {

        modal.close();

    }

}


// ==============================
// END OF PART 2
// ==============================
// ==============================
// WHATSAPP ORDERING
// ==============================

function openWhatsApp(message) {

    if (!/^\d{10,15}$/.test(WHATSAPP_NUMBER)) {

        showToast(
            "Please configure the shop WhatsApp number."
        );

        return;

    }


    const url =

        `https://wa.me/${WHATSAPP_NUMBER}` +

        `?text=${encodeURIComponent(message)}`;


    window.open(

        url,

        "_blank",

        "noopener,noreferrer"

    );

}


// ==============================
// BUY NOW ON WHATSAPP
// ==============================

function buyNow(id, quantity = 1) {

    const product = getProduct(id);


    if (!product) return;


    quantity = Math.max(

        1,

        Math.floor(Number(quantity) || 1)

    );


    const total = product.price * quantity;


    const message = [

        "*SAILAJA SAREE COLLECTION*",

        "",

        "Hello! I would like to order this saree.",

        "",

        "*PRODUCT DETAILS*",

        "",

        `Product: ${product.name}`,

        `Model ID: ${getModelCode(product.modelId)}`,

        `*Saree ID: ${product.sareeCode}*`,

        `Colour: ${product.colour}`,
        `View Saree: ${getSareeLink(product.id)}`,

        `Category: ${product.category}`,

        `Quantity: ${quantity}`,

        `Price: ${money(product.price)}`,

        "",

        `*Total: ${money(total)}*`,

        "",

        "Please confirm availability, payment and delivery charges."

    ].join("\n");


    openWhatsApp(message);

}


// ==============================
// CALCULATE SHOPPING BAG TOTAL
// ==============================

function calculateCartTotal() {

    return cart.reduce((sum, item) => {

        const product = getProduct(
            item.id
        );


        return sum + (

            product

                ? product.price * item.quantity

                : 0

        );

    }, 0);

}


// ==============================
// OPEN CHECKOUT FORM
// ==============================

function checkout() {

    if (!cart.length) {

        showToast(
            "Your shopping bag is empty"
        );

        return;

    }


    const total = calculateCartTotal();


    const totalElement = document.getElementById(
        "checkout-total"
    );


    if (totalElement) {

        totalElement.textContent = money(total);

    }


    const panel = document.getElementById(
        "cart-panel"
    );


    if (panel?.classList.contains("open")) {

        toggleCart();

    }


    const checkoutModal = document.getElementById(
        "checkout-modal"
    );


    if (checkoutModal && !checkoutModal.open) {

        checkoutModal.showModal();

    }

}


// ==============================
// CLOSE CHECKOUT FORM
// ==============================

function closeCheckout() {

    const modal = document.getElementById(
        "checkout-modal"
    );


    if (modal?.open) {

        modal.close();

    }

}


// ==============================
// GET CUSTOMER DETAILS
// ==============================

function getCustomerValue(id) {

    return document.getElementById(id)
        ?.value.trim() || "";

}


// ==============================
// SUBMIT CUSTOMER ORDER
// ==============================

function submitOrder(event) {

    event.preventDefault();


    if (!cart.length) {

        showToast(
            "Your shopping bag is empty"
        );

        return;

    }


    // Validate Checkout Form

    if (!event.target.checkValidity()) {

        event.target.reportValidity();

        return;

    }


    // Customer Details

    const name = getCustomerValue(
        "customer-name"
    );


    const phone = getCustomerValue(
        "customer-phone"
    );


    const address = getCustomerValue(
        "customer-address"
    );


    const city = getCustomerValue(
        "customer-city"
    );


    const state = getCustomerValue(
        "customer-state"
    );


    const pin = getCustomerValue(
        "customer-pin"
    );


    // Validate Required Details

    if (

        !name ||

        !phone ||

        !address ||

        !city ||

        !state ||

        !pin

    ) {

        showToast(
            "Please fill all delivery details"
        );

        return;

    }


    // Validate Indian Mobile Number

    if (!/^[6-9]\d{9}$/.test(phone)) {

        showToast(
            "Enter a valid 10-digit mobile number"
        );

        return;

    }


    // Validate PIN Code

    if (!/^[1-9]\d{5}$/.test(pin)) {

        showToast(
            "Enter a valid 6-digit PIN code"
        );

        return;

    }


    // Prepare Order Items

    const orderItems = cart.map(item => {

        const product = getProduct(
            item.id
        );


        if (!product) return null;


        return {

            ...product,

            quantity: item.quantity,

            subtotal:
                product.price * item.quantity

        };

    }).filter(Boolean);


    if (!orderItems.length) {

        showToast(
            "No valid products found"
        );

        return;

    }


    // Calculate Order Total

    const total = orderItems.reduce(

        (sum, item) =>

            sum + item.subtotal,

        0

    );


    const totalQuantity = orderItems.reduce(

        (sum, item) =>

            sum + item.quantity,

        0

    );


    // Create WhatsApp Message

   // Generate Order Reference

const orderId = generateOrderId();


// Create WhatsApp Message

const message = [

    "*SAILAJA SAREE COLLECTION*",

    "━━━━━━━━━━━━━━━━━━",

    "*NEW CUSTOMER ORDER*",

    `*Order ID: ${orderId}*`,

    "",

    "*CUSTOMER DETAILS*",

    "",

    `Name: ${name}`,

    `Mobile: ${phone}`,

    `Address: ${address}`,

    `City: ${city}`,

    `State: ${state}`,

    `PIN Code: ${pin}`,

    "",

    "━━━━━━━━━━━━━━━━━━",

    "*ORDERED SAREES*",

    ""

];


    // Add Each Saree With Exact ID

    orderItems.forEach((item, index) => {

        message.push(

            `*${index + 1}. ${item.name}*`,

            `Model ID: ${getModelCode(item.modelId)}`,

            `*Saree ID: ${item.sareeCode}*`,

            `Colour: ${item.colour}`,
             
            `View Saree: ${getSareeLink(item.id)}`,

            `Category: ${item.category}`,

            `Quantity: ${item.quantity}`,

            `Price: ${money(item.price)}`,

            `Subtotal: ${money(item.subtotal)}`,

            "",

            "---------------------------",

            ""

        );

    });


    // Final Order Summary

    message.push(

        "*ORDER SUMMARY*",

        "",

        `Total Sarees: ${totalQuantity}`,

        `*Grand Total: ${money(total)}*`,

        "",

        "Delivery charges: To be confirmed",

        "Payment: To be confirmed",

        "",

        "Please confirm saree availability and order details.",

        "",

        "Thank you!"

    );


    // Open Shopkeeper's WhatsApp Directly

  openWhatsApp(
    message.join("\n")
);

closeCheckout();

showToast(
    "Please press Send in WhatsApp to submit your order."
);

}


// ==============================
// CONTACT SHOPKEEPER
// ==============================

function contactWhatsApp() {

    openWhatsApp(

        "Hello Sailaja Saree Collection! " +

        "I would like to know more about your sarees."

    );

}


// ==============================
// TOAST NOTIFICATION
// ==============================

function showToast(message) {

    const toast = document.getElementById(
        "toast"
    );


    if (!toast) return;


    toast.textContent = message;


    toast.classList.add("show");


    clearTimeout(toastTimer);


    toastTimer = setTimeout(() => {

        toast.classList.remove("show");

    }, 3000);

}


// ==============================
// MOBILE NAVIGATION
// ==============================

function toggleMenu() {

    const navbar = document.getElementById(
        "navbar"
    );


    if (!navbar) return;


    const open = navbar.classList.toggle(
        "open"
    );


    const menuButton = document.querySelector(
        ".menu-btn"
    );


    if (menuButton) {

        menuButton.setAttribute(

            "aria-expanded",

            String(open)

        );


        const icon = menuButton.querySelector(
            "i"
        );


        if (icon) {

            icon.className = open

                ? "fa-solid fa-xmark"

                : "fa-solid fa-bars";

        }

    }

}


// ==============================
// INITIALIZE NAVIGATION
// ==============================

function initializeNavigation() {

    const navbar = document.getElementById(
        "navbar"
    );


    const menuButton = document.querySelector(
        ".menu-btn"
    );


    if (!navbar) return;


    document.querySelectorAll("nav a")
        .forEach(link => {

            link.addEventListener("click", () => {

                if (navbar.classList.contains("open")) {

                    toggleMenu();

                }

            });

        });


    document.addEventListener("click", event => {

        if (

            navbar.classList.contains("open") &&

            !navbar.contains(event.target) &&

            !menuButton?.contains(event.target)

        ) {

            toggleMenu();

        }

    });

}


// ==============================
// LUXURY STICKY HEADER
// ==============================

function updateHeader() {

    const header = document.querySelector(
        "header"
    );


    if (!header) return;


    const scrolled = window.scrollY > 50;


    header.classList.toggle(

        "scrolled",

        scrolled

    );


    header.classList.toggle(

        "nav-scrolled",

        scrolled

    );

}


// ==============================
// INITIALIZE HEADER
// ==============================

function initializeHeader() {

    const header = document.querySelector(
        "header"
    );


    if (!header) return;


    header.classList.add(
        "luxury-navbar"
    );


    window.addEventListener(

        "scroll",

        updateHeader,

        { passive: true }

    );


    updateHeader();

}


// ==============================
// ROYAL 3D SAREE CAROUSEL
// ==============================

function initializeRoyalCarousel() {

    const stage = document.getElementById(
        "royal-stage"
    );


    if (!stage || !products.length) return;


    // Display One Saree Per Model

    const carouselProducts = sareeModels.map(

        model => getProduct(model.id)

    ).filter(Boolean);


    if (!carouselProducts.length) return;


    let currentIndex = 0;

    let startX = null;

    let wasDragged = false;


    // Create Carousel Cards

    stage.innerHTML = carouselProducts.map(

        (product, index) => `

            <button

                type="button"

                class="royal-card"

                data-index="${index}"

                aria-label="${product.name}">


                <img

                    src="${product.image}"

                    alt="${product.name}"

                    draggable="false">


            </button>

        `

    ).join("");


    const cards = Array.from(

        stage.querySelectorAll(
            ".royal-card"
        )

    );


    // ==============================
    // UPDATE CAROUSEL
    // ==============================

    function updateCarousel() {

        const total = carouselProducts.length;


        const mobile = window.innerWidth <= 768;


        const spacing = mobile ? 105 : 220;


        cards.forEach((card, index) => {

            let offset = index - currentIndex;


            if (offset > total / 2) {

                offset -= total;

            }


            if (offset < -total / 2) {

                offset += total;

            }


            const distance = Math.abs(offset);


            card.style.transform = `

                translateX(
                    calc(-50% + ${offset * spacing}px)
                )

                translateZ(
                    ${-distance * 120}px
                )

                rotateY(
                    ${offset * -30}deg
                )

                scale(
                    ${Math.max(0.5, 1 - distance * 0.12)}
                )

            `;


            card.style.zIndex =

                100 - distance;


            card.style.opacity =

                distance > 2

                    ? "0"

                    : String(
                        1 - distance * 0.18
                    );


            card.style.pointerEvents =

                distance > 2

                    ? "none"

                    : "auto";


            card.style.visibility =

                distance > 2

                    ? "hidden"

                    : "visible";


            card.style.filter =

                `brightness(${Math.max(
                    0.5,
                    1 - distance * 0.12
                )})`;


            card.classList.toggle(

                "active",

                offset === 0

            );


            card.tabIndex =

                distance > 2 ? -1 : 0;


            card.setAttribute(

                "aria-pressed",

                String(offset === 0)

            );

        });


        const product =
            carouselProducts[currentIndex];


        const name = document.getElementById(
            "royal-name"
        );


        const category = document.getElementById(
            "royal-category"
        );


        const price = document.getElementById(
            "royal-price"
        );


        const counter = document.getElementById(
            "royal-counter"
        );


        if (name) {

            name.textContent = product.name;

        }


        if (category) {

            category.textContent = product.category;

        }


        if (price) {

            price.textContent = money(product.price);

        }


        if (counter) {

            counter.textContent =

                String(currentIndex + 1)
                    .padStart(2, "0") +

                " / " +

                String(total)
                    .padStart(2, "0");

        }

    }


    // ==============================
    // SELECT CAROUSEL IMAGE
    // ==============================

    function selectImage(index) {

        const total = carouselProducts.length;


        currentIndex =

            ((index % total) + total) % total;


        updateCarousel();

    }


    // ==============================
    // CLICK SIDE IMAGES
    // ==============================

    stage.addEventListener("click", event => {

        if (wasDragged) {

            wasDragged = false;

            return;

        }


        const card = event.target.closest(
            ".royal-card"
        );


        if (!card) return;


        const index = Number(
            card.dataset.index
        );


        if (!Number.isInteger(index)) return;


        selectImage(index);

    });


    // ==============================
    // PREVIOUS BUTTON
    // ==============================

    document.getElementById("royal-prev")

        ?.addEventListener("click", event => {

            event.preventDefault();


            selectImage(
                currentIndex - 1
            );

        });


    // ==============================
    // NEXT BUTTON
    // ==============================

    document.getElementById("royal-next")

        ?.addEventListener("click", event => {

            event.preventDefault();


            selectImage(
                currentIndex + 1
            );

        });


    // ==============================
    // EXPLORE SELECTED SAREE
    // ==============================

    document.getElementById("royal-explore")

        ?.addEventListener("click", event => {

            event.preventDefault();


            const product =
                carouselProducts[currentIndex];


            openProduct(product.id);

        });


    // ==============================
    // SWIPE AND DRAG
    // ==============================

    stage.addEventListener(

        "pointerdown",

        event => {

            if (event.button !== 0) return;


            startX = event.clientX;


            wasDragged = false;

        }

    );


    window.addEventListener(

        "pointerup",

        event => {

            if (startX === null) return;


            const difference =

                event.clientX - startX;


            startX = null;


            if (Math.abs(difference) > 50) {

                wasDragged = true;


                selectImage(

                    currentIndex +

                    (difference < 0 ? 1 : -1)

                );


                setTimeout(() => {

                    wasDragged = false;

                }, 300);

            }

        }

    );


    window.addEventListener(

        "pointercancel",

        () => {

            startX = null;

            wasDragged = false;

        }

    );


    // ==============================
    // KEYBOARD NAVIGATION
    // ==============================

    stage.addEventListener("keydown", event => {

        if (event.key === "ArrowRight") {

            event.preventDefault();


            selectImage(
                currentIndex + 1
            );

        }


        if (event.key === "ArrowLeft") {

            event.preventDefault();


            selectImage(
                currentIndex - 1
            );

        }

    });


    // ==============================
    // RESPONSIVE CAROUSEL
    // ==============================

    window.addEventListener(

        "resize",

        updateCarousel

    );


    updateCarousel();

}


// ==============================
// END OF PART 3
// ==============================
// ==============================
// FABRIC MAGNIFICATION
// ==============================

function enableProductMagnifiers() {

    if (!desktopMotion.matches) return;


    document.querySelectorAll(
        ".product-image"
    ).forEach(container => {


        if (container.dataset.magnifierReady) {

            return;

        }


        const image = container.querySelector(
            "img"
        );


        if (!image) return;


        container.dataset.magnifierReady = "true";


        container.classList.add(
            "saree-magnifiable"
        );


        const lens = document.createElement(
            "div"
        );


        lens.className = "saree-magnifier";


        lens.setAttribute(
            "aria-hidden",
            "true"
        );


        container.appendChild(lens);


        const zoom = 2.5;


        function hideLens() {

            container.classList.remove(
                "magnifying"
            );

            lens.style.opacity = "0";

        }


        container.addEventListener(

            "pointermove",

            event => {


                if (

                    !desktopMotion.matches ||

                    event.pointerType === "touch" ||

                    event.target.closest("button") ||

                    !image.complete ||

                    !image.naturalWidth

                ) {

                    hideLens();

                    return;

                }


                const rect =
                    container.getBoundingClientRect();


                if (!rect.width || !rect.height) {

                    return;

                }


                const x =
                    event.clientX - rect.left;


                const y =
                    event.clientY - rect.top;


                const width =
                    container.clientWidth;


                const height =
                    container.clientHeight;


                const localX =
                    x / rect.width * width;


                const localY =
                    y / rect.height * height;


                const coverScale = Math.max(

                    width / image.naturalWidth,

                    height / image.naturalHeight

                );


                const imageWidth =

                    image.naturalWidth * coverScale;


                const imageHeight =

                    image.naturalHeight * coverScale;


                const offsetX =

                    (imageWidth - width) / 2;


                const offsetY =

                    (imageHeight - height) / 2;


                const lensWidth =

                    lens.offsetWidth || 140;


                const lensHeight =

                    lens.offsetHeight || 140;


                lens.style.left =

                    `${localX}px`;


                lens.style.top =

                    `${localY}px`;


                lens.style.backgroundImage =

                    `url("${image.currentSrc || image.src}")`;


                lens.style.backgroundSize =

                    `${imageWidth * zoom}px ` +

                    `${imageHeight * zoom}px`;


                lens.style.backgroundPosition =

                    `${lensWidth / 2 -
                        (localX + offsetX) * zoom}px ` +

                    `${lensHeight / 2 -
                        (localY + offsetY) * zoom}px`;


                lens.style.opacity = "1";


                container.classList.add(
                    "magnifying"
                );

            }

        );


        container.addEventListener(

            "pointerleave",

            hideLens

        );


        container.addEventListener(

            "pointercancel",

            hideLens

        );

    });

}


// ==============================
// HIDE WEBSITE LOADER
// ==============================

function hideLoader() {

    const loader = document.querySelector(
        ".loader"
    );


    if (loader) {

        loader.style.display = "none";

        loader.style.pointerEvents = "none";

    }

}


// ==============================
// GSAP WEBSITE ANIMATIONS
// ==============================

function startAnimations() {


    const loader = document.querySelector(
        ".loader"
    );


    if (

        reducedMotion ||

        typeof gsap === "undefined"

    ) {

        hideLoader();

        return;

    }


    // ==============================
    // ORIGINAL INTRO ANIMATION
    // ==============================

    const intro = gsap.timeline();


    if (loader) {


        intro.from(".loader-content", {

            opacity: 0,

            y: 30,

            duration: 0.7

        });


        intro.to(".loader", {

            yPercent: -100,

            duration: 0.9,

            delay: 0.5,

            ease: "power4.inOut",

            onComplete: hideLoader

        });

    }


    // Hero Text Animation

    intro.from(".hero-content > *", {

        opacity: 0,

        y: 60,

        duration: 1,

        stagger: 0.2,

        ease: "power3.out"

    }, "-=0.3");


    // Navbar Animation

    intro.from("header", {

        opacity: 0,

        y: -30,

        duration: 0.7

    }, "-=0.8");


    // ==============================
    // SCROLL TRIGGER
    // ==============================

    if (typeof ScrollTrigger === "undefined") {

        return;

    }


    gsap.registerPlugin(ScrollTrigger);


    // ==============================
    // ORIGINAL EXPANDING HERO
    // ==============================

    if (document.querySelector(".hero-image")) {


        gsap.fromTo(

            ".hero-image",

            {

                scale: 0.86,

                borderRadius: "35px"

            },

            {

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

            }

        );

    }


    // ==============================
    // SECTION HEADING REVEAL
    // ==============================

    gsap.utils.toArray(

        ".section-heading, .about-content, .contact h2"

    ).forEach(element => {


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


    // ==============================
    // COLLECTION REVEAL
    // NO 3D PRODUCT CARD EFFECT
    // ==============================

    if (document.querySelector(".product-grid")) {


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

    }


    // ==============================
    // ABOUT IMAGE ANIMATION
    // ==============================

    if (document.querySelector(".about-image")) {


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


    // ==============================
    // ROYAL CAROUSEL HEADING
    // ==============================

    if (document.querySelector(".royal-heading")) {


        gsap.from(".royal-heading", {

            opacity: 0,

            y: 40,

            duration: 1,


            scrollTrigger: {

                trigger: ".royal-showcase",

                start: "top 85%",

                once: true

            }

        });

    }

}


// ==============================
// MODAL OUTSIDE CLICK
// ==============================

function initializeKeyboardEvents() {


    const productModal = document.getElementById(
        "product-modal"
    );


    const checkoutModal = document.getElementById(
        "checkout-modal"
    );


    // Close Product Modal

    if (productModal) {


        productModal.addEventListener(

            "click",

            event => {


                if (event.target !== productModal) {

                    return;

                }


                const rect =
                    productModal.getBoundingClientRect();


                const outside =

                    event.clientX < rect.left ||

                    event.clientX > rect.right ||

                    event.clientY < rect.top ||

                    event.clientY > rect.bottom;


                if (outside) {

                    closeProduct();

                }

            }

        );

    }


    // Close Checkout Modal

    if (checkoutModal) {


        checkoutModal.addEventListener(

            "click",

            event => {


                if (event.target !== checkoutModal) {

                    return;

                }


                const rect =
                    checkoutModal.getBoundingClientRect();


                const outside =

                    event.clientX < rect.left ||

                    event.clientX > rect.right ||

                    event.clientY < rect.top ||

                    event.clientY > rect.bottom;


                if (outside) {

                    closeCheckout();

                }

            }

        );

    }


    // ==============================
    // ESCAPE KEY
    // ==============================

    document.addEventListener(

        "keydown",

        event => {


            if (event.key !== "Escape") return;


            if (

                productModal?.open ||

                checkoutModal?.open

            ) {

                return;

            }


            const panel = document.getElementById(
                "cart-panel"
            );


            if (panel?.classList.contains("open")) {

                toggleCart();

                return;

            }


            const navbar = document.getElementById(
                "navbar"
            );


            if (navbar?.classList.contains("open")) {

                toggleMenu();

            }

        }

    );

}


// ==============================
// UPDATE CHECKOUT BUTTON
// ==============================

function initializeCheckoutButton() {


    const button = document.querySelector(

        '#checkout-form button[type="submit"]'

    );


    if (button) {


        button.innerHTML = `

            <i class="fa-brands fa-whatsapp"></i>

            Place Order via WhatsApp

        `;

    }

}


// ==============================
// INITIALIZE WEBSITE
// ==============================

function initializeWebsite() {


    // Safety Loader Timeout

    setTimeout(

        hideLoader,

        4500

    );


    try {


        // Collection Filters

        createCollectionControls();


        initializeFilters();


        // Navbar Wishlist

        initializeWishlistNavigation();


        // Display Sarees

        displayProducts();


        // Shopping Bag

        updateCart();


        // Wishlist Count

        updateWishlistCount();


        // Mobile Navigation

        initializeNavigation();


        // Sticky Navbar

        initializeHeader();


        // Original Royal Carousel

        initializeRoyalCarousel();


        // Keyboard and Modal Controls

        initializeKeyboardEvents();


        // Checkout Button

        initializeCheckoutButton();


    } catch (error) {


        console.error(

            "Website initialization error:",

            error

        );


        hideLoader();

    }


    // ==============================
    // START WEBSITE ANIMATIONS
    // ==============================

    try {


        startAnimations();


    } catch (error) {


        console.warn(

            "Animation error:",

            error

        );


        hideLoader();

    }

}


// ==============================
// START AFTER HTML LOADS
// ==============================

if (document.readyState === "loading") {


    document.addEventListener(

        "DOMContentLoaded",

        initializeWebsite,

        { once: true }

    );


} else {


    initializeWebsite();

}


// ==============================
// END OF PART 4
// COMPLETE JAVASCRIPT
// ==============================
// ==============================
// GENERATE DIRECT SAREE LINK
// ==============================

function getSareeLink(id) {

    const product = getProduct(id);

    if (!product) return "";

    const url = new URL(window.location.href);

    url.search = "";
    url.hash = "";

    url.searchParams.set(
        "saree",
        product.sareeCode
    );

    return url.toString();

}


// ==============================
// COPY SAREE ID
// ==============================

async function copySareeId(id) {

    const product = getProduct(id);

    if (!product) return;

    try {

        await navigator.clipboard.writeText(
            product.sareeCode
        );

        showToast(
            "Saree ID copied: " + product.sareeCode
        );

    } catch {

        window.prompt(
            "Copy Saree ID:",
            product.sareeCode
        );

    }

}


// ==============================
// COPY DIRECT PRODUCT LINK
// ==============================

async function copySareeLink(id) {

    const link = getSareeLink(id);

    if (!link) return;

    try {

        await navigator.clipboard.writeText(link);

        showToast("Saree link copied!");

    } catch {

        window.prompt(
            "Copy saree link:",
            link
        );

    }

}


// ==============================
// SHARE SAREE ON WHATSAPP
// ==============================

function shareSaree(id) {

    const product = getProduct(id);

    if (!product) return;

    const message = [

        "*SAILAJA SAREE COLLECTION*",

        "",

        product.name,

        `Saree ID: ${product.sareeCode}`,

        `Colour: ${product.colour}`,

        `Price: ${money(product.price)}`,

        "",

        "View this beautiful saree:",

        getSareeLink(id)

    ].join("\n");

    window.open(

        "https://wa.me/?text=" +
        encodeURIComponent(message),

        "_blank",

        "noopener,noreferrer"

    );

}


// ==============================
// PRODUCT SHARING BUTTONS
// ==============================

const originalOpenProduct = openProduct;

openProduct = function(id, quantity = 1) {

    const product = getProduct(id);

    if (!product) return;

    originalOpenProduct(id, quantity);

    const details = document.querySelector(
        "#modal-content .modal-details"
    );

    if (!details) return;

    details.insertAdjacentHTML(

        "beforeend",

        `

        <div class="product-share-tools">

            <button
                type="button"
                onclick="copySareeId(${product.id})">

                <i class="fa-regular fa-copy"></i>

                Copy Saree ID

            </button>

            <button
                type="button"
                onclick="copySareeLink(${product.id})">

                <i class="fa-solid fa-link"></i>

                Copy Link

            </button>

            <button
                type="button"
                onclick="shareSaree(${product.id})">

                <i class="fa-brands fa-whatsapp"></i>

                Share Saree

            </button>

        </div>

        `

    );

};


// ==============================
// OPEN SAREE FROM SHARED LINK
// ==============================

function openSharedSaree() {

    const params = new URLSearchParams(
        window.location.search
    );

    const code = params.get("saree");

    if (!code) return;

    const product = products.find(item =>

        item.sareeCode.toLowerCase() ===
        code.toLowerCase()

    );

    if (!product) {

        showToast(
            "This saree is no longer listed"
        );

        return;

    }

    selectedVariants.set(
        product.modelId,
        product.id
    );

    displayProducts();

    document.getElementById("collections")
        ?.scrollIntoView();

    openProduct(product.id);

}


if (document.readyState === "loading") {

    document.addEventListener(
        "DOMContentLoaded",
        openSharedSaree,
        { once: true }
    );

} else {

    openSharedSaree();

}
// ==============================
// GENERATE ORDER REFERENCE
// ==============================

function generateOrderId() {

    const date = new Date();

    const year = date.getFullYear();

    const month = String(
        date.getMonth() + 1
    ).padStart(2, "0");

    const day = String(
        date.getDate()
    ).padStart(2, "0");

    const random = crypto.randomUUID()
        .replace(/-/g, "")
        .slice(0, 8)
        .toUpperCase();

    return `ORD-${year}${month}${day}-${random}`;

}
// ==============================
// CLEAR SHOPPING BAG
// ==============================

function clearCart() {

    if (!cart.length) {

        showToast("Your shopping bag is already empty");

        return;

    }

    const confirmed = confirm(
        "Are you sure you want to clear your shopping bag?"
    );

    if (!confirmed) return;

    cart = [];

    updateCart();

    showToast("Shopping bag cleared successfully");

}