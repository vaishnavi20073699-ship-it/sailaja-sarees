// =========================================
// SAILAJA SAREE COLLECTION
// PART 1 - CLOUD DATABASE AND PRODUCT DATA
// =========================================
// ==============================
// START FROM TOP AFTER REFRESH
// ==============================

(function () {

    const navigation =

        performance.getEntriesByType("navigation")[0];


    const sharedSaree =

        new URLSearchParams(window.location.search)
            .has("saree");


    if (

        navigation?.type !== "reload" ||

        sharedSaree

    ) return;


    history.scrollRestoration = "manual";


    // Remove previous section from URL

    if (window.location.hash) {

        history.replaceState(

            history.state,

            "",

            window.location.pathname +

            window.location.search

        );

    }


    function goToTop() {

        window.scrollTo({

            top: 0,

            left: 0,

            behavior: "instant"

        });

    }


    goToTop();


    window.addEventListener("pageshow", () => {

        requestAnimationFrame(() => {

            goToTop();

            history.scrollRestoration = "auto";

        });

    }, { once: true });

})();


// ==============================
// SHOP WHATSAPP NUMBER
// ==============================

const WHATSAPP_NUMBER = "919121213984";


// ==============================
// CLOUD PRODUCT STORAGE
// ==============================

const products = [];

const sareeModels = [];

const modelMap = new Map();

const productMap = new Map();

const productCodeMap = new Map();

const variantMap = new Map();

const productSearchMap = new Map();

const selectedVariants = new Map();


// ==============================
// DATABASE CONNECTION STATUS
// ==============================

let catalogueReady = false;

let catalogueError = false;

let catalogueLoadPromise = null;

let publicCatalogueClient = null;


// ==============================
// SUPABASE CONNECTION
// ==============================

function getCatalogueClient() {

    if (!publicCatalogueClient) {

        publicCatalogueClient =

            window.supabase.createClient(

                SUPABASE_URL,

                SUPABASE_KEY,

                {

                    auth: {

                        persistSession: false,

                        autoRefreshToken: false,

                        detectSessionInUrl: false,

                        storageKey: "sailaja-public-catalogue"

                    }

                }

            );

    }

    return publicCatalogueClient;

}


// ==============================
// PERMANENT SAREE ID
// ==============================

function generateSareeCode(modelId, variantNo) {

    return "SL-" +

        String(modelId).padStart(3, "0") +

        "-" +

        String(variantNo).padStart(2, "0");

}


// ==============================
// MODEL IDENTIFICATION
// ==============================

function getModelCode(modelId) {

    return "SL-" +

        String(modelId).padStart(3, "0");

}


// ==============================
// SAFE HTML TEXT
// ==============================

function escapeHTML(value) {

    return String(value ?? "")

        .replace(/&/g, "&amp;")

        .replace(/</g, "&lt;")

        .replace(/>/g, "&gt;")

        .replace(/"/g, "&quot;")

        .replace(/'/g, "&#39;");

}


// ==============================
// SAFE IMAGE URL
// ==============================

function safeImageURL(value) {

    if (!value) return "";

    try {

        const url = new URL(

            value,

            window.location.href

        );

        if (

            url.protocol === "https:" ||

            (

                url.protocol === "http:" &&

                url.origin === window.location.origin

            )

        ) {

            return url.href;

        }

    } catch (error) {

        console.warn(

            "Invalid product image URL"

        );

    }

    return "";

}


// ==============================
// REBUILD PRODUCT DATABASE MAPS
// ==============================

function rebuildProductMaps() {

    modelMap.clear();

    productMap.clear();

    productCodeMap.clear();

    variantMap.clear();

    productSearchMap.clear();

    sareeModels.length = 0;


    products.forEach(product => {

        productMap.set(

            product.id,

            product

        );


        productCodeMap.set(

            product.sareeCode.toLowerCase(),

            product

        );


        if (!modelMap.has(product.modelId)) {

            const model = {

                id: product.modelId,

                name: product.name,

                category: product.category,

                description: product.description,

                tag: product.tag

            };


            modelMap.set(

                model.id,

                model

            );


            sareeModels.push(model);


            variantMap.set(

                model.id,

                []

            );

        }


        variantMap.get(product.modelId)

            .push(product);


        productSearchMap.set(

            product.id,

            [

                product.name,

                product.category,

                product.description,

                product.colour,

                product.sareeCode,

                getModelCode(product.modelId)

            ].map(value =>

                String(value || "").toLowerCase()

            )

        );

    });


    selectedVariants.forEach((id, modelId) => {

        const product = productMap.get(id);


        if (

            !product ||

            product.modelId !== modelId

        ) {

            selectedVariants.delete(modelId);

        }

    });

}


// ==============================
// FETCH PRODUCTS FROM SUPABASE
// ==============================

async function fetchCloudProducts() {

    const client = getCatalogueClient();

    const rows = [];

    const pageSize = 200;

    let offset = 0;


    while (true) {

        const { data, error } = await client

            .from("saree_variants")

            .select(`

                id,

                model_id,

                variant_no,

                saree_code,

                colour,

                price,

                image_url,

                is_available,

                saree_models!inner (

                    id,

                    name,

                    category,

                    description,

                    tag

                )

            `)

            .eq("is_archived", false)

            .eq("saree_models.is_archived", false)

            .eq("saree_models.is_published", true)

            .order("id", {

                ascending: true

            })

            .range(

                offset,

                offset + pageSize - 1

            );


        if (error) throw error;


        rows.push(...data);


        if (data.length < pageSize) {

            break;

        }


        offset += pageSize;

    }


    return rows;

}


// ==============================
// CONVERT CLOUD PRODUCT DATA
// ==============================

function normalizeCloudProduct(row) {

    const model = row.saree_models;


    const id = Number(row.id);

    const modelId = Number(row.model_id);

    const variantNo = Number(row.variant_no);

    const price = Number(row.price);


    if (

        !model ||

        !Number.isSafeInteger(id) ||

        id < 1 ||

        !Number.isSafeInteger(modelId) ||

        modelId < 1 ||

        !Number.isSafeInteger(variantNo) ||

        variantNo < 1 ||

        row.price == null ||

        !Number.isFinite(price) ||

        price < 0

    ) {

        throw new Error(

            "Invalid saree product data"

        );

    }


    const expectedCode = generateSareeCode(

        modelId,

        variantNo

    );


    if (row.saree_code !== expectedCode) {

        throw new Error(

            "Invalid permanent saree ID"

        );

    }


    return {

        id: id,

        modelId: modelId,

        variantNo: variantNo,

        sareeCode: row.saree_code,

        name: String(model.name || ""),

        category: String(model.category || ""),

        description: String(model.description || ""),

        tag: String(model.tag || ""),

        colour: String(row.colour || "Original"),

        price: price,

        image: safeImageURL(row.image_url),

        available: row.is_available === true

    };

}


// ==============================
// VALIDATE PRODUCT IDENTIFICATION
// ==============================

function validateCloudProducts(items) {

    const usedIds = new Set();

    const usedCodes = new Set();


    items.forEach(product => {

        if (usedIds.has(product.id)) {

            throw new Error(

                "Duplicate product ID: " +

                product.id

            );

        }


        if (usedCodes.has(product.sareeCode)) {

            throw new Error(

                "Duplicate saree code: " +

                product.sareeCode

            );

        }


        usedIds.add(product.id);

        usedCodes.add(product.sareeCode);

    });

}


// ==============================
// LOAD CLOUD CATALOGUE
// ==============================

async function loadCatalogue() {

    if (catalogueLoadPromise) {

        return catalogueLoadPromise;

    }


    catalogueLoadPromise = (async () => {

        try {

            const rows = await fetchCloudProducts();


            const newProducts = rows.map(

                normalizeCloudProduct

            );


            validateCloudProducts(newProducts);


            const changed =

                JSON.stringify(products) !==

                JSON.stringify(newProducts);


            products.length = 0;


            newProducts.forEach(product => {

                products.push(product);

            });


            rebuildProductMaps();


            catalogueReady = true;

            catalogueError = false;


            console.log(

                "Sailaja catalogue connected:",

                products.length,

                "sarees"

            );


            return {

                success: true,

                changed: changed

            };

        } catch (error) {

            catalogueError = true;


            console.error(

                "Supabase catalogue error:",

                error

            );


            return {

                success: false,

                changed: false

            };

        }

    })();


    try {

        return await catalogueLoadPromise;

    } finally {

        catalogueLoadPromise = null;

    }

}


// ==============================
// FIND PRODUCT BY ID
// ==============================

function getProduct(id) {

    return productMap.get(

        Number(id)

    );

}


// ==============================
// GET PERMANENT SAREE CODE
// ==============================

function sareeCode(id) {

    return getProduct(id)?.sareeCode || "";

}


// ==============================
// GET MODEL COLOUR VARIANTS
// ==============================

function getProductVariants(modelId) {

    return variantMap.get(

        Number(modelId)

    ) || [];

}


// ==============================
// SELECT COLOUR
// ==============================

function selectVariant(modelId, productId) {

    const product = getProduct(productId);


    if (

        !product ||

        product.modelId !== Number(modelId)

    ) return;


    selectedVariants.set(

        product.modelId,

        product.id

    );


    displayProducts();

}


// ==============================
// PRODUCT AVAILABILITY
// ==============================

function isProductOrderable(product) {

    return Boolean(

        catalogueReady &&

        !catalogueError &&

        product &&

        product.available === true

    );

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

            "Local storage unavailable",

            error

        );

    }

}


// ==============================
// SHOPPING BAG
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

    Number.isSafeInteger(

        Number(item.id)

    ) &&

    Number(item.id) > 0 &&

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

        Number.isSafeInteger(id) &&

        id > 0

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

let searchTimer;

let backButton = null;


// ==============================
// PRODUCT MODAL VARIABLES
// ==============================

let activeProductId = null;

let modalQuantity = 1;


// ==============================
// CURRENCY FORMAT
// ==============================

const numberFormatter =

    new Intl.NumberFormat("en-IN");



const money = amount =>

    "₹" +

    numberFormatter.format(

        Number(amount)

    );


// ==============================
// ANIMATION SETTINGS
// ==============================

const reducedMotion = window.matchMedia(

    "(prefers-reduced-motion: reduce)"

).matches;


const desktopMotion = window.matchMedia(

    "(hover: hover) and (pointer: fine)"

);


// ==============================
// END OF PART 1
// ==============================
// =========================================
// PART 2 - COLLECTIONS AND WISHLIST
// =========================================


// ==============================
// COLLECTION FILTER CONTROLS
// ==============================

function createCollectionControls() {

    const grid = document.getElementById("product-grid");

    if (!grid) return;

    if (document.getElementById("advanced-controls")) return;


    const controls = document.createElement("div");

    controls.id = "advanced-controls";

    controls.className = "collection-tools";


    controls.innerHTML = `

        <div class="advanced-filters">

            <select id="price-filter"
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


            <select id="sort-filter"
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

                type="button"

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

        .addEventListener("click", () => {

            resetFilters();

        });

}


// ==============================
// RESET ALL FILTERS
// ==============================

function resetFilters(render = true) {

    clearTimeout(searchTimer);


    selectedCategory = "All";

    searchText = "";

    selectedPrice = "all";

    selectedSort = "default";

    wishlistOnly = false;


    const search = document.getElementById("search");

    const price = document.getElementById("price-filter");

    const sort = document.getElementById("sort-filter");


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


    if (render !== false) {

        displayProducts();

    }

}


// ==============================
// INITIALIZE SEARCH AND CATEGORY
// ==============================

function initializeFilters() {

    const buttons = document.querySelectorAll(

        ".filter"

    );


    buttons.forEach(button => {

        button.addEventListener("click", () => {

            clearTimeout(searchTimer);


            buttons.forEach(btn => {

                btn.classList.toggle(

                    "active",

                    btn === button

                );

            });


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


        search.addEventListener("input", event => {

            searchText = event.target.value

                .toLowerCase()

                .trim();


            clearTimeout(searchTimer);


            searchTimer = setTimeout(

                displayProducts,

                150

            );

        });

    }

}


// ==============================
// WISHLIST COUNT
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
// OPEN AND CLOSE WISHLIST
// ==============================

function openWishlist() {

    const wasOpen = wishlistOnly;


    resetFilters(false);


    wishlistOnly = !wasOpen;


    displayProducts();


    document.getElementById("collections")

        ?.scrollIntoView({

            behavior: reducedMotion

                ? "auto"

                : "smooth"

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


    backButton = document.getElementById(

        "back-to-collection"

    );


    if (!backButton) {

        backButton = document.createElement(

            "button"

        );


        backButton.id = "back-to-collection";

        backButton.type = "button";


        backButton.innerHTML = `

            <i class="fa-solid fa-arrow-left"></i>

            Back to Collection

        `;


        controls.before(backButton);

    }


    backButton.onclick = () => {

        resetFilters();


        document.getElementById("collections")

            ?.scrollIntoView({

                behavior: reducedMotion

                    ? "auto"

                    : "smooth"

            });

    };


    updateWishlistNavigation();

}


// ==============================
// UPDATE WISHLIST NAVIGATION
// ==============================

function updateWishlistNavigation() {

    updateWishlistCount();


    if (backButton) {

        backButton.style.display = wishlistOnly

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
// ADD OR REMOVE WISHLIST
// ==============================

function toggleWishlist(id) {

    id = Number(id);


    if (wishlist.includes(id)) {

        wishlist = wishlist.filter(

            item => item !== id

        );


        showToast(

            "Removed from your wishlist"

        );

    } else {

        const product = getProduct(id);


        if (!product) return;


        wishlist.push(id);


        showToast(

            "Added to your wishlist!"

        );

    }


    saveStorage(

        "sailajaWishlist",

        wishlist

    );


    clearTimeout(searchTimer);


    displayProducts();


    // Refresh wishlist button inside product details

    const modalHeart = document.querySelector(

        "#product-modal .wishlist-heart"

    );


    if (

        modalHeart &&

        activeProductId === id

    ) {

        const saved = wishlist.includes(id);


        modalHeart.classList.toggle(

            "saved",

            saved

        );


        modalHeart.textContent =

            saved ? "♥" : "♡";


        modalHeart.setAttribute(

            "aria-pressed",

            String(saved)

        );

    }

}


// ==============================
// PRODUCT PHOTOS
// ==============================

function productImageMarkup(product) {

    // Products without photos

    if (!product.image) {

        return `

            <div

                class="product-photo-placeholder"

                role="img"

                aria-label="Saree photo coming soon"

                style="display:flex;
                       align-items:center;
                       justify-content:center;
                       min-height:240px;
                       background:#f5efe7;
                       color:#927444;">

                Photo Coming Soon

            </div>

        `;

    }


    return `

        <img

            src="${escapeHTML(product.image)}"

            alt="${escapeHTML(product.name)} -
                 ${escapeHTML(product.colour)}"

            loading="lazy"

            decoding="async"

            onclick="openProduct(${product.id})">

    `;

}


// ==============================
// COLOUR SELECTION
// ==============================

function colourOptions(product, variants, modal = false) {

    if (variants.length <= 1) return "";


    return `

        <div class="variant-options">

            <span>

                Choose Colour:

            </span>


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

                    ${escapeHTML(variant.colour)}

                    ${variant.available

                        ? ""

                        : "(Sold Out)"

                    }

                </button>

            `).join("")}

        </div>

    `;

}


// ==============================
// DISPLAY COLLECTION
// ==============================

function displayProducts() {

    const grid = document.getElementById(

        "product-grid"

    );


    const count = document.getElementById(

        "collection-count"

    );


    if (!grid) return;


    updateWishlistNavigation();


// ==============================
// DATABASE LOADING STATUS
// ==============================

    if (!catalogueReady) {

        if (count) {

            count.textContent = "";

        }


        grid.innerHTML = `

            <div class="collection-empty">

                <span>✦</span>

                <h3>

                    ${catalogueError

                        ? "Unable to Load Collection"

                        : "Loading Sarees..."

                    }

                </h3>


                <p>

                    ${catalogueError

                        ? "Please check your internet connection."

                        : "Please wait a moment."

                    }

                </p>


                ${catalogueError

                    ? `<button

                           class="gold-btn"

                           onclick="location.reload()">

                           Try Again

                       </button>`

                    : ""

                }

            </div>

        `;


        return;

    }


// ==============================
// SEARCH AND FILTER PRODUCTS
// ==============================

    const query = searchText.trim().toLowerCase();

    const wishlistSet = new Set(wishlist);


    let filteredProducts = products.filter(product => {


        const categoryMatch =

            selectedCategory === "All" ||

            product.category === selectedCategory;


        const searchMatch =

            !query ||

            (productSearchMap.get(product.id) || [])

                .some(value => value.includes(query));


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

            wishlistSet.has(product.id);


        return categoryMatch &&

               searchMatch &&

               priceMatch &&

               wishlistMatch;

    });


// ==============================
// GROUP COLOURS BY MODEL
// ==============================

    const groups = new Map();


    filteredProducts.forEach(product => {

        if (!groups.has(product.modelId)) {

            groups.set(

                product.modelId,

                []

            );

        }


        groups.get(product.modelId)

            .push(product);

    });


    if (!wishlistOnly) {

        filteredProducts = [...groups.values()]

            .map(group => {

                const selectedId =

                    selectedVariants.get(

                        group[0].modelId

                    );


                return group.find(

                    product => product.id === selectedId

                ) ||

                group.find(

                    product => product.available

                ) ||

                group[0];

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

    if (count) {

        const label = wishlistOnly

            ? `Showing ${filteredProducts.length} saved sarees`

            : `Showing ${filteredProducts.length} of ${variantMap.size} models`;


        count.textContent = catalogueError

            ? "Connection lost. Showing last loaded collection."

            : label;

    }


// ==============================
// UNAVAILABLE WISHLIST PRODUCTS
// ==============================

    const missingWishlist = wishlistOnly

        ? wishlist.filter(id => !getProduct(id))

        : [];


    const missingCards = missingWishlist.map(id => `

        <article class="product-card">

            <div class="product-info">

                <h3>

                    Saree Unavailable

                </h3>


                <p>

                    This saree is no longer in the collection.

                </p>


                <button

                    class="add-btn"

                    onclick="toggleWishlist(${id})">

                    Remove from Wishlist

                </button>

            </div>

        </article>

    `).join("");


// ==============================
// EMPTY COLLECTION
// ==============================

    if (

        !filteredProducts.length &&

        !missingCards

    ) {

        grid.innerHTML = `

            <div class="collection-empty">

                <span>

                    ${wishlistOnly ? "♡" : "✦"}

                </span>


                <h3>

                    ${wishlistOnly

                        ? "No Saved Sarees Found"

                        : "No Sarees Found"

                    }

                </h3>


                <p>

                    ${wishlistOnly

                        ? "Save your favourite sarees here."

                        : "Try another saree name, colour or ID."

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
// CREATE PRODUCT CARDS
// ==============================

    grid.innerHTML = filteredProducts.map(product => {

        const saved = wishlistSet.has(product.id);


        const variants =

            groups.get(product.modelId) || [];


        const canOrder = isProductOrderable(product);


        const tag = product.available

            ? escapeHTML(product.tag)

            : "SOLD OUT";


        return `

            <article

                class="product-card"

                data-id="${product.id}">


                <div class="product-image">


                    ${productImageMarkup(product)}


                    ${tag

                        ? `<span class="product-tag">

                               ${tag}

                           </span>`

                        : ""

                    }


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

                        ${escapeHTML(

                            product.category.toUpperCase()

                        )}

                    </span>


                    <h3>

                        ${escapeHTML(product.name)}

                    </h3>


                    <p class="saree-code">

                        Saree ID:

                        ${escapeHTML(product.sareeCode)}

                    </p>


                    <p class="variant-label">

                        Colour:

                        ${escapeHTML(product.colour)}

                    </p>


                    ${wishlistOnly

                        ? ""

                        : colourOptions(product, variants)

                    }


                    <p

                        class="availability-status"

                        style="font-size:13px;

                               color:${

                                   product.available

                                       ? "#287849"

                                       : "#a93434"

                               };">

                        ${product.available

                            ? "● Available"

                            : "● Sold Out"

                        }

                    </p>


                    <p class="price">

                        ${money(product.price)}

                    </p>


                    <button

                        class="add-btn"

                        onclick="addToCart(${product.id})"

                        ${canOrder ? "" : "disabled"}


                        style="${

                            canOrder

                                ? ""

                                : "opacity:0.5;cursor:not-allowed;"

                        }">

                        <i class="fa-solid fa-bag-shopping"></i>

                        ${!product.available

                            ? "Sold Out"

                            : catalogueError

                                ? "Connection Required"

                                : "Add to Bag"

                        }

                    </button>


                </div>

            </article>

        `;

    }).join("") + missingCards;


// ==============================
// IMAGE MAGNIFICATION
// ==============================

    if (

        desktopMotion.matches &&

        typeof enableProductMagnifiers === "function"

    ) {

        enableProductMagnifiers();

    }

}


// =========================================
// END OF PART 2
// =========================================
// =========================================
// PART 3 - SHOPPING BAG AND ORDERING
// =========================================


// ==============================
// ADD TO SHOPPING BAG
// ==============================

function addToCart(id, quantity = 1) {

    const product = getProduct(id);

    if (!isProductOrderable(product)) {

        showToast("This saree is currently unavailable");

        return false;

    }

    quantity = Number(quantity);

    if (

        !Number.isInteger(quantity) ||

        quantity < 1 ||

        quantity > 99

    ) return false;


    const existing = cart.find(

        item => item.id === product.id

    );


    if (existing) {

        existing.quantity = Math.min(

            99,

            existing.quantity + quantity

        );

    } else {

        cart.push({

            id: product.id,

            quantity: quantity

        });

    }


    updateCart();


    showToast(

        product.name + " added to your bag!"

    );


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

            { scale: 1 },

            {

                scale: 1.2,

                duration: 0.2,

                repeat: 1,

                yoyo: true,

                overwrite: "auto"

            }

        );

    }

    return true;

}


// ==============================
// CALCULATE SHOPPING BAG TOTAL
// ==============================

function calculateCartTotal() {

    return cart.reduce((sum, item) => {

        const product = getProduct(item.id);

        return sum + (

            product

                ? product.price * item.quantity

                : 0

        );

    }, 0);

}


// ==============================
// UPDATE SHOPPING BAG
// ==============================

function updateCart() {

    saveStorage("sailajaCart", cart);


    const cartCount = document.getElementById(

        "cart-count"

    );


    const count = cart.reduce(

        (sum, item) => sum + item.quantity,

        0

    );


    if (cartCount) {

        cartCount.textContent = count;

    }


    const cartItems = document.getElementById(

        "cart-items"

    );


    if (!cartItems) return;


// Empty shopping bag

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

        cartItems.innerHTML = cart.map(item => {

            const product = getProduct(item.id);


// Unavailable product

            if (!product) {

                return `

                    <div class="cart-item">

                        <div class="cart-item-details">

                            <h4>

                                ${catalogueReady

                                    ? "Saree Unavailable"

                                    : "Loading Saree..."

                                }

                            </h4>

                            <p>Quantity: ${item.quantity}</p>


                            <button

                                class="remove-btn"

                                onclick="removeItem(${item.id})">

                                Remove

                            </button>

                        </div>

                    </div>

                `;

            }


            const subtotal =

                product.price * item.quantity;


            return `

                <div class="cart-item">


                    ${product.image

                        ? `<img

                               src="${escapeHTML(product.image)}"

                               alt="${escapeHTML(product.name)}"

                               loading="lazy">`

                        : ""

                    }


                    <div class="cart-item-details">


                        <h4>

                            ${escapeHTML(product.name)}

                        </h4>


                        <p class="saree-code">

                            Saree ID:

                            ${escapeHTML(product.sareeCode)}

                        </p>


                        <p class="variant-label">

                            Colour:

                            ${escapeHTML(product.colour)}

                        </p>


                        <p>

                            ${money(subtotal)}

                        </p>


                        ${!product.available

                            ? `<p style="color:#a93434;">

                                   Sold Out — Please Remove

                               </p>`

                            : ""

                        }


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

                                onclick="changeQuantity(${item.id}, 1)"

                                ${isProductOrderable(product)

                                    ? ""

                                    : "disabled"

                                }>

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

        }).join("") + `

            <button

                class="continue-shopping-btn"

                onclick="continueShopping()">

                <i class="fa-solid fa-arrow-left"></i>

                Continue Shopping

            </button>

        `;

    }


    const total = calculateCartTotal();


    ["cart-total", "checkout-total"].forEach(id => {

        const element = document.getElementById(id);

        if (element) {

            element.textContent = money(total);

        }

    });

}


// ==============================
// CHANGE QUANTITY
// ==============================

function changeQuantity(id, change) {

    const item = cart.find(

        item => item.id === Number(id)

    );


    if (!item) return;


    if (

        change > 0 &&

        !isProductOrderable(getProduct(id))

    ) {

        showToast("This saree is unavailable");

        return;

    }


    item.quantity = Math.min(

        99,

        item.quantity + change

    );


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


    showToast("Item removed from your bag");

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


    const isOpen = panel.classList.toggle("open");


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

            behavior: reducedMotion

                ? "auto"

                : "smooth"

        });

}


// ==============================
// OPEN PRODUCT DETAILS
// ==============================

function openProduct(id, quantity = 1) {

    const product = getProduct(id);

    if (!product) {

        showToast("This saree is no longer listed");

        return;

    }


    activeProductId = product.id;


    modalQuantity = Math.max(

        1,

        Math.min(

            99,

            Math.floor(Number(quantity) || 1)

        )

    );


    const variants = getProductVariants(

        product.modelId

    );


    const saved = wishlist.includes(product.id);


    const canOrder = isProductOrderable(product);


    const modalContent = document.getElementById(

        "modal-content"

    );


    if (!modalContent) return;


    modalContent.innerHTML = `

        <div class="modal-product">


            <div class="modal-image">

                ${product.image

                    ? `<img

                           src="${escapeHTML(product.image)}"

                           alt="${escapeHTML(product.name)}"

                           decoding="async">`

                    : productImageMarkup(product)

                }

            </div>


            <div class="modal-details">


                <span class="product-category">

                    ${escapeHTML(product.category)}

                </span>


                <h2>

                    ${escapeHTML(product.name)}

                </h2>


                <p class="saree-code">

                    Saree ID:

                    ${escapeHTML(product.sareeCode)}

                </p>


                <h3 class="modal-price">

                    ${money(product.price)}

                </h3>


                <p>

                    ${escapeHTML(product.description)}

                </p>


                <p class="variant-label">

                    Selected Colour:

                    ${escapeHTML(product.colour)}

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

                            ${escapeHTML(product.sareeCode)}

                        </strong>

                    </div>


                    <div>

                        <span>Collection</span>

                        <strong>

                            ${escapeHTML(product.category)}

                        </strong>

                    </div>


                    <div>

                        <span>Colour</span>

                        <strong>

                            ${escapeHTML(product.colour)}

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

                        <strong style="color:${
                            product.available
                                ? "#287849"
                                : "#a93434"
                        };">

                            ${product.available

                                ? "Available"

                                : "Sold Out"

                            }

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

                            ${modalQuantity}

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

                        onclick="addModalToCart(${product.id})"

                        ${canOrder ? "" : "disabled"}>

                        <i class="fa-solid fa-bag-shopping"></i>

                        ${product.available

                            ? "Add to Shopping Bag"

                            : "Sold Out"

                        }

                    </button>


                    <button

                        class="add-btn"

                        onclick="buyNow(

                            ${product.id},

                            getModalQuantity()

                        )"

                        ${canOrder ? "" : "disabled"}>

                        <i class="fa-brands fa-whatsapp"></i>

                        Buy Now on WhatsApp

                    </button>


                    <button

                        type="button"

                        class="wishlist-heart ${saved ? "saved" : ""}"

                        onclick="toggleWishlist(${product.id})"

                        aria-label="Add or remove wishlist"

                        aria-pressed="${saved}"

                        style="position:static;">

                        ${saved ? "♥" : "♡"}

                    </button>

                </div>


                <div class="product-share-tools">


                    <button

                        type="button"

                        onclick="copySareeId(${product.id})">

                        <i class="fa-solid fa-copy"></i>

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
// SELECT MODAL COLOUR
// ==============================

function selectModalVariant(id) {

    const product = getProduct(id);

    const current = getProduct(activeProductId);


    if (

        !product ||

        !current ||

        product.modelId !== current.modelId

    ) return;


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
// GET MODAL QUANTITY
// ==============================

function getModalQuantity() {

    return modalQuantity;

}


// ==============================
// CHANGE MODAL QUANTITY
// ==============================

function changeModalQuantity(change) {

    modalQuantity = Math.max(

        1,

        Math.min(99, modalQuantity + change)

    );


    const quantity = document.getElementById(

        "modal-qty"

    );


    if (quantity) {

        quantity.textContent = modalQuantity;

    }

}


// ==============================
// ADD MODAL PRODUCT TO BAG
// ==============================

function addModalToCart(id) {

    const added = addToCart(

        id,

        getModalQuantity()

    );


    if (added) {

        closeProduct();

    }

}


// ==============================
// CLOSE PRODUCT DETAILS
// ==============================

function closeProduct() {

    const modal = document.getElementById(

        "product-modal"

    );


    if (modal?.open) {

        modal.close();

    }


    activeProductId = null;

    modalQuantity = 1;

}


// ==============================
// WHATSAPP CONNECTION
// ==============================

function openWhatsApp(message, sameTab = false) {

    if (!/^\d{10,15}$/.test(WHATSAPP_NUMBER)) {

        showToast("Configure the shop WhatsApp number");

        return false;

    }


    const url =

        `https://wa.me/${WHATSAPP_NUMBER}` +

        `?text=${encodeURIComponent(message)}`;


    if (sameTab) {

        window.location.assign(url);

    } else {

        window.open(

            url,

            "_blank",

            "noopener,noreferrer"

        );

    }


    return true;

}


// ==============================
// GENERATE ORDER ID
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


    const values = new Uint32Array(2);


    crypto.getRandomValues(values);


    const random = Array.from(values)

        .map(value =>

            value.toString(16).padStart(8, "0")

        ).join("").toUpperCase();


    return `ORD-${year}${month}${day}-${random}`;

}


// ==============================
// DIRECT SAREE LINK
// ==============================

function getSareeLink(id) {

    const product = getProduct(id);


    if (!product) return "";


    const url = new URL(

        "https://vaishnavi20073699-ship-it.github.io/sailaja-sarees/"

    );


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

            "Saree ID copied: " +

            product.sareeCode

        );

    } catch {

        window.prompt(

            "Copy Saree ID:",

            product.sareeCode

        );

    }

}


// ==============================
// COPY SAREE LINK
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
// SHARE SAREE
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
// OPEN SHARED SAREE
// ==============================

function openSharedSaree() {

    if (!catalogueReady) return;


    const params = new URLSearchParams(

        window.location.search

    );


    const code = params.get("saree");


    if (!code) return;


    const product = productCodeMap.get(

        code.trim().toLowerCase()

    );


    if (!product) {

        showToast("This saree is no longer listed");

        return;

    }


    resetFilters(false);


    selectedVariants.set(

        product.modelId,

        product.id

    );


    displayProducts();


    document.getElementById("collections")

        ?.scrollIntoView({

            behavior: "auto"

        });


    openProduct(product.id);

}


// ==============================
// CHECK ORDER AVAILABILITY
// ==============================

let orderRequestPending = false;


function orderSnapshot(items) {

    return JSON.stringify(

        items.map(item => {

            const product = getProduct(item.id);

            return [

                item.id,

                item.quantity,

                product?.sareeCode,

                product?.name,

                product?.colour,

                product?.price,

                product?.available

            ];

        })

    );

}


async function verifyOrderItems(items) {

    if (!items.length) return false;


    const previous = orderSnapshot(items);


    // Fetch the latest catalogue before ordering.

    const result = await refreshCatalogue();


    if (!result.success) {

        showToast(

            "Could not verify availability. Please try again."

        );

        return false;

    }


    const allAvailable = items.every(item =>

        isProductOrderable(

            getProduct(item.id)

        )

    );


    if (!allAvailable) {

        showToast(

            "One or more sarees are unavailable. Please review your selection."

        );

        return false;

    }


    if (previous !== orderSnapshot(items)) {

        showToast(

            "Saree details changed. Please review and try again."

        );

        return false;

    }


    return true;

}


// ==============================
// BUY NOW ON WHATSAPP
// ==============================

async function buyNow(id, quantity = 1) {

    if (orderRequestPending) return;


    quantity = Math.max(

        1,

        Math.min(

            99,

            Math.floor(Number(quantity) || 1)

        )

    );


    orderRequestPending = true;


    try {

        const valid = await verifyOrderItems([

            {

                id: Number(id),

                quantity: quantity

            }

        ]);


        if (!valid) return;


        const product = getProduct(id);

        const orderId = generateOrderId();


        const message = [

            "*SAILAJA SAREE COLLECTION*",

            "━━━━━━━━━━━━━━━━━━",

            "*NEW CUSTOMER ORDER*",

            `Order ID: ${orderId}`,

            "",

            `Product: ${product.name}`,

            `Model ID: ${getModelCode(product.modelId)}`,

            `Saree ID: ${product.sareeCode}`,

            `Colour: ${product.colour}`,

            `Category: ${product.category}`,

            `Quantity: ${quantity}`,

            `Price: ${money(product.price)}`,

            `View Saree: ${getSareeLink(id)}`,

            ...(product.image.startsWith("https:")

                ? [`Photo Link: ${product.image}`]

                : []

            ),

            "",

            `*Total: ${money(product.price * quantity)}*`,

            "",

            "Please confirm availability, payment and delivery charges."

        ].join("\n");


        openWhatsApp(message, true);

    } finally {

        orderRequestPending = false;

    }

}


// ==============================
// OPEN CHECKOUT FORM
// ==============================

function checkout() {

    if (!cart.length) {

        showToast("Your shopping bag is empty");

        return;

    }


    if (!catalogueReady || catalogueError) {

        showToast("Please wait for the catalogue connection");

        return;

    }


    if (!cart.every(item =>

        isProductOrderable(getProduct(item.id))

    )) {

        showToast(

            "Remove unavailable sarees before checkout"

        );

        return;

    }


    const total = document.getElementById(

        "checkout-total"

    );


    if (total) {

        total.textContent = money(

            calculateCartTotal()

        );

    }


    const panel = document.getElementById(

        "cart-panel"

    );


    if (panel?.classList.contains("open")) {

        toggleCart();

    }


    const modal = document.getElementById(

        "checkout-modal"

    );


    if (modal && !modal.open) {

        modal.showModal();

    }

}


// ==============================
// CLOSE CHECKOUT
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
// GET CUSTOMER FORM VALUE
// ==============================

function getCustomerValue(id) {

    return document.getElementById(id)

        ?.value.trim() || "";

}


// ==============================
// SUBMIT CUSTOMER ORDER
// ==============================

async function submitOrder(event) {

    event.preventDefault();


    if (orderRequestPending) return;


    const form = event.target;


    if (!cart.length) {

        showToast("Your shopping bag is empty");

        return;

    }


    if (!form.checkValidity()) {

        form.reportValidity();

        return;

    }


    const items = cart.map(item => ({

        id: item.id,

        quantity: item.quantity

    }));


    const bagBefore = JSON.stringify(items);


    orderRequestPending = true;


    try {

        const valid = await verifyOrderItems(items);


        if (!valid) return;


        if (JSON.stringify(cart) !== bagBefore) {

            showToast("Your shopping bag has changed");

            return;

        }


        if (!document.getElementById("checkout-modal")?.open) {

            return;

        }


        if (!form.checkValidity()) {

            form.reportValidity();

            return;

        }


        const name = getCustomerValue("customer-name");

        const phone = getCustomerValue("customer-phone");

        const address = getCustomerValue("customer-address");

        const city = getCustomerValue("customer-city");

        const state = getCustomerValue("customer-state");

        const pin = getCustomerValue("customer-pin");


        if (

            !name ||

            !phone ||

            !address ||

            !city ||

            !state ||

            !pin

        ) {

            showToast("Please fill all delivery details");

            return;

        }


        if (!/^[6-9]\d{9}$/.test(phone)) {

            showToast("Enter a valid 10-digit mobile number");

            return;

        }


        if (!/^[1-9]\d{5}$/.test(pin)) {

            showToast("Enter a valid 6-digit PIN code");

            return;

        }


        const orderId = generateOrderId();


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


        let total = 0;

        let totalQuantity = 0;


        items.forEach((item, index) => {

            const product = getProduct(item.id);


            const subtotal =

                product.price * item.quantity;


            total += subtotal;

            totalQuantity += item.quantity;


            message.push(

                `*${index + 1}. ${product.name}*`,

                `Model ID: ${getModelCode(product.modelId)}`,

                `*Saree ID: ${product.sareeCode}*`,

                `Colour: ${product.colour}`,

                `Category: ${product.category}`,

                `Quantity: ${item.quantity}`,

                `Price: ${money(product.price)}`,

                `Subtotal: ${money(subtotal)}`,

                `View Saree: ${getSareeLink(product.id)}`

            );


            if (product.image.startsWith("https:")) {

                message.push(

                    `Photo Link: ${product.image}`

                );

            }


            message.push(

                "",

                "---------------------------",

                ""

            );

        });


        message.push(

            "*ORDER SUMMARY*",

            "",

            `Total Sarees: ${totalQuantity}`,

            `*Grand Total: ${money(total)}*`,

            "",

            "Delivery charges: To be confirmed",

            "Payment: To be confirmed",

            "",

            "Please confirm availability and order details.",

            "",

            "Thank you!"

        );


        openWhatsApp(

            message.join("\n"),

            true

        );

    } finally {

        orderRequestPending = false;

    }

}


// ==============================
// INITIALIZE CHECKOUT FORM
// ==============================

function initializeCheckoutButton() {

    const form = document.getElementById(

        "checkout-form"

    );


    if (!form) return;


    form.onsubmit = submitOrder;


    const button = form.querySelector(

        'button[type="submit"]'

    );


    if (button) {

        button.innerHTML = `

            <i class="fa-brands fa-whatsapp"></i>

            Place Order via WhatsApp

        `;

    }

}


// ==============================
// CONTACT SHOPKEEPER
// ==============================

function contactWhatsApp() {

    openWhatsApp(

        "Hello Sailaja Saree Collection! " +

        "I would like to enquire about your sarees."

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


    clearTimeout(toastTimer);


    toast.textContent = message;


    toast.classList.add("show");


    toastTimer = setTimeout(() => {

        toast.classList.remove("show");

    }, 3000);

}


// =========================================
// END OF PART 3
// =========================================
// =========================================
// PART 4 - ANIMATIONS AND CLOUD UPDATES
// =========================================


// ==============================
// MOBILE NAVIGATION
// ==============================

function toggleMenu() {

    const navbar = document.getElementById("navbar");

    if (!navbar) return;

    const open = navbar.classList.toggle("open");

    const menuButton = document.querySelector(".menu-btn");

    if (menuButton) {

        menuButton.setAttribute(
            "aria-expanded",
            String(open)
        );

        const icon = menuButton.querySelector("i");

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

    const navbar = document.getElementById("navbar");

    const menuButton = document.querySelector(".menu-btn");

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

let headerElement = null;

let previousHeaderState = null;

let headerFrame = null;


function updateHeader() {

    if (!headerElement) return;


    const scrolled = window.scrollY > 50;


    if (scrolled === previousHeaderState) return;


    previousHeaderState = scrolled;


    headerElement.classList.toggle(

        "scrolled",

        scrolled

    );


    headerElement.classList.toggle(

        "nav-scrolled",

        scrolled

    );

}


function initializeHeader() {

    headerElement = document.querySelector("header");


    if (!headerElement) return;


    headerElement.classList.add("luxury-navbar");


    window.addEventListener("scroll", () => {

        if (headerFrame !== null) return;


        headerFrame = requestAnimationFrame(() => {

            updateHeader();

            headerFrame = null;

        });

    }, { passive: true });


    updateHeader();

}


// =========================================
// ROYAL 3D SAREE CAROUSEL
// =========================================

let royalProducts = [];

let royalIndex = 0;

let royalModelId = null;

let royalStartX = null;

let royalDraggedUntil = 0;

let royalInitialized = false;


// ==============================
// RENDER CAROUSEL PRODUCTS
// ==============================

function renderRoyalCarousel() {

    const stage = document.getElementById(

        "royal-stage"

    );


    if (!stage) return;


    royalProducts = sareeModels.map(model => {

        const variants = getProductVariants(model.id);


        return variants.find(

            product => product.available

        ) || variants[0];

    }).filter(Boolean);


    const previousIndex = royalProducts.findIndex(

        product => product.modelId === royalModelId

    );


    royalIndex = previousIndex >= 0

        ? previousIndex

        : 0;


    stage.innerHTML = royalProducts.map(

        (product, index) => `

            <button

                type="button"

                class="royal-card"

                data-index="${index}"

                aria-label="${escapeHTML(product.name)}">


                ${product.image

                    ? `<img

                           src="${escapeHTML(product.image)}"

                           alt="${escapeHTML(product.name)}"

                           loading="lazy"

                           decoding="async"

                           draggable="false">`

                    : `<div

                           style="width:100%;
                                  height:100%;
                                  display:flex;
                                  align-items:center;
                                  justify-content:center;
                                  background:#f5efe7;
                                  color:#927444;">

                           Photo Coming Soon

                       </div>`

                }

            </button>

        `

    ).join("");


    updateRoyalCarousel();

}


// ==============================
// UPDATE CAROUSEL POSITION
// ==============================

function updateRoyalCarousel() {

    const stage = document.getElementById(

        "royal-stage"

    );


    if (!stage) return;


    const total = royalProducts.length;


    const name = document.getElementById("royal-name");

    const category = document.getElementById("royal-category");

    const price = document.getElementById("royal-price");

    const counter = document.getElementById("royal-counter");

    const previous = document.getElementById("royal-prev");

    const next = document.getElementById("royal-next");

    const explore = document.getElementById("royal-explore");


    if (previous) previous.disabled = total <= 1;

    if (next) next.disabled = total <= 1;

    if (explore) explore.disabled = total === 0;


    if (!total) {

        if (name) {

            name.textContent = catalogueError

                ? "Unable to Load Collection"

                : catalogueReady

                    ? "No Sarees Available"

                    : "Loading Sarees...";

        }


        if (category) category.textContent = "";

        if (price) price.textContent = "";

        if (counter) counter.textContent = "00 / 00";


        return;

    }


    const mobile = window.innerWidth <= 768;


    const spacing = mobile ? 105 : 220;


    const cards = stage.querySelectorAll(".royal-card");


    cards.forEach((card, index) => {

        let offset = index - royalIndex;


        if (offset > total / 2) {

            offset -= total;

        }


        if (offset < -total / 2) {

            offset += total;

        }


        const distance = Math.abs(offset);


// Original 3D carousel effect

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


        card.style.zIndex = 100 - distance;


        card.style.opacity = distance > 2

            ? "0"

            : String(1 - distance * 0.18);


        card.style.visibility = distance > 2

            ? "hidden"

            : "visible";


        card.style.pointerEvents = distance > 2

            ? "none"

            : "auto";


        card.style.filter =

            `brightness(${Math.max(

                0.5,

                1 - distance * 0.12

            )})`;


        card.classList.toggle(

            "active",

            offset === 0

        );


        card.tabIndex = distance > 2 ? -1 : 0;


        card.setAttribute(

            "aria-pressed",

            String(offset === 0)

        );

    });


    const product = royalProducts[royalIndex];


    royalModelId = product.modelId;


    if (name) {

        name.textContent = product.name;

    }


    if (category) {

        category.textContent = product.category;

    }


    if (price) {

        price.textContent = money(product.price) +

            (product.available ? "" : " — Sold Out");

    }


    if (counter) {

        counter.textContent =

            String(royalIndex + 1).padStart(2, "0") +

            " / " +

            String(total).padStart(2, "0");

    }

}


// ==============================
// SELECT CAROUSEL IMAGE
// ==============================

function selectRoyalImage(index) {

    const total = royalProducts.length;


    if (!total) return;


    royalIndex =

        ((index % total) + total) % total;


    updateRoyalCarousel();

}


// ==============================
// INITIALIZE CAROUSEL CONTROLS
// ==============================

function initializeRoyalCarousel() {

    if (royalInitialized) return;


    const stage = document.getElementById(

        "royal-stage"

    );


    if (!stage) return;


    royalInitialized = true;


// Previous button

    document.getElementById("royal-prev")

        ?.addEventListener("click", event => {

            event.preventDefault();

            selectRoyalImage(royalIndex - 1);

        });


// Next button

    document.getElementById("royal-next")

        ?.addEventListener("click", event => {

            event.preventDefault();

            selectRoyalImage(royalIndex + 1);

        });


// Explore selected saree

    document.getElementById("royal-explore")

        ?.addEventListener("click", () => {

            const product = royalProducts[royalIndex];


            if (product) {

                openProduct(product.id);

            }

        });


// Select an image

    stage.addEventListener("click", event => {

        if (Date.now() < royalDraggedUntil) return;


        const card = event.target.closest(".royal-card");


        if (!card) return;


        const index = Number(card.dataset.index);


        if (!Number.isInteger(index)) return;


        if (index === royalIndex) {

            const product = royalProducts[index];


            if (product) {

                openProduct(product.id);

            }

        } else {

            selectRoyalImage(index);

        }

    });


// Swipe and drag

    stage.addEventListener("pointerdown", event => {

        if (event.button !== 0) return;


        royalStartX = event.clientX;

    });


    window.addEventListener("pointerup", event => {

        if (royalStartX === null) return;


        const difference =

            event.clientX - royalStartX;


        royalStartX = null;


        if (Math.abs(difference) > 50) {

            royalDraggedUntil = Date.now() + 300;


            selectRoyalImage(

                royalIndex +

                (difference < 0 ? 1 : -1)

            );

        }

    });


    window.addEventListener("pointercancel", () => {

        royalStartX = null;

    });


// Keyboard navigation

    stage.addEventListener("keydown", event => {

        if (event.key === "ArrowRight") {

            event.preventDefault();

            selectRoyalImage(royalIndex + 1);

        }


        if (event.key === "ArrowLeft") {

            event.preventDefault();

            selectRoyalImage(royalIndex - 1);

        }

    });


// Responsive carousel

    let resizeFrame = null;


    window.addEventListener("resize", () => {

        if (resizeFrame !== null) return;


        resizeFrame = requestAnimationFrame(() => {

            resizeFrame = null;

            updateRoyalCarousel();

        });

    }, { passive: true });


    renderRoyalCarousel();

}


// =========================================
// PRODUCT IMAGE MAGNIFICATION
// =========================================

function enableProductMagnifiers() {

    if (!desktopMotion.matches) return;


    document.querySelectorAll(".product-image")

        .forEach(container => {

            if (container.dataset.magnifierReady) return;


            const image = container.querySelector("img");


            if (!image) return;


            container.dataset.magnifierReady = "true";


            container.classList.add("saree-magnifiable");


            const lens = document.createElement("div");


            lens.className = "saree-magnifier";


            lens.setAttribute("aria-hidden", "true");


            container.appendChild(lens);


            const zoom = 2.5;


            let frame = null;

            let latestEvent = null;


            function hideLens() {

                if (frame !== null) {

                    cancelAnimationFrame(frame);

                    frame = null;

                }


                latestEvent = null;


                container.classList.remove("magnifying");


                lens.style.opacity = "0";

            }


            function updateLens() {

                frame = null;


                const event = latestEvent;


                if (!event || !container.isConnected) return;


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


                if (!rect.width || !rect.height) return;


                const width = container.clientWidth;

                const height = container.clientHeight;


                const x =

                    (event.clientX - rect.left) /

                    rect.width * width;


                const y =

                    (event.clientY - rect.top) /

                    rect.height * height;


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


                const lensWidth = lens.offsetWidth || 140;

                const lensHeight = lens.offsetHeight || 140;


                lens.style.left = `${x}px`;

                lens.style.top = `${y}px`;


                lens.style.backgroundImage =

                    `url(${JSON.stringify(

                        image.currentSrc || image.src

                    )})`;


                lens.style.backgroundSize =

                    `${imageWidth * zoom}px ` +

                    `${imageHeight * zoom}px`;


                lens.style.backgroundPosition =

                    `${lensWidth / 2 - (x + offsetX) * zoom}px ` +

                    `${lensHeight / 2 - (y + offsetY) * zoom}px`;


                lens.style.opacity = "1";


                container.classList.add("magnifying");

            }


            container.addEventListener(

                "pointermove",

                event => {

                    latestEvent = event;


                    if (frame === null) {

                        frame = requestAnimationFrame(

                            updateLens

                        );

                    }

                },

                { passive: true }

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


// =========================================
// WEBSITE LOADING ANIMATION
// =========================================

let loaderSafetyTimer;


function hideLoader() {

    clearTimeout(loaderSafetyTimer);


    const loader = document.querySelector(".loader");


    if (loader) {

        loader.style.display = "none";

        loader.style.pointerEvents = "none";

    }

}


// =========================================
// GSAP WEBSITE ANIMATIONS
// =========================================

function startAnimations() {

    const loader = document.querySelector(".loader");


    if (

        reducedMotion ||

        typeof gsap === "undefined"

    ) {

        hideLoader();

        return;

    }


    const intro = gsap.timeline();


// Loading screen animation

    if (loader) {

        intro.from(".loader-content", {

            opacity: 0,

            y: 15,

            duration: 0.3

        });


        intro.to(".loader", {

            yPercent: -100,

            duration: 0.4,

            delay: 0.1,

            ease: "power3.inOut",

            onComplete: hideLoader

        });

    } else {

        hideLoader();

    }


// Hero text animation

    intro.from(".hero-content > *", {

        opacity: 0,

        y: 30,

        duration: 0.6,

        stagger: 0.08,

        ease: "power3.out"

    }, "-=0.2");


// Navbar animation

    intro.from("header", {

        opacity: 0,

        y: -15,

        duration: 0.4

    }, "-=0.4");


// Scroll animations

    if (typeof ScrollTrigger === "undefined") {

        return;

    }


    gsap.registerPlugin(ScrollTrigger);


// Original expanding hero section

    // FULL SCREEN RESPONSIVE HERO ANIMATION

if (document.querySelector(".hero-image")) {

    const heroAnimation = gsap.matchMedia();

    // Laptop and desktop

    heroAnimation.add("(min-width: 769px)", () => {

        gsap.fromTo(

            ".hero-image img",

            {
                scale: 1.08
            },

            {
                scale: 1,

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

    });


    // Preserve original mobile animation

    heroAnimation.add("(max-width: 768px)", () => {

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

    });

}


// Section reveal animations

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


// Simple collection animation
// No 3D effect on collection cards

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


// About image reveal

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


// Royal showcase reveal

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


// =========================================
// KEYBOARD AND MODAL CONTROLS
// =========================================

function initializeKeyboardEvents() {

    const productModal = document.getElementById(

        "product-modal"

    );


    const checkoutModal = document.getElementById(

        "checkout-modal"

    );


    function outsideClick(modal, closeFunction) {

        if (!modal) return;


        modal.addEventListener("click", event => {

            if (event.target !== modal) return;


            const rect = modal.getBoundingClientRect();


            const outside =

                event.clientX < rect.left ||

                event.clientX > rect.right ||

                event.clientY < rect.top ||

                event.clientY > rect.bottom;


            if (outside) {

                closeFunction();

            }

        });

    }


    outsideClick(productModal, closeProduct);


    outsideClick(checkoutModal, closeCheckout);


    productModal?.addEventListener("close", () => {

        activeProductId = null;

        modalQuantity = 1;

    });


// Escape key

    document.addEventListener("keydown", event => {

        if (event.key !== "Escape") return;


        if (

            productModal?.open ||

            checkoutModal?.open

        ) return;


        const panel = document.getElementById(

            "cart-panel"

        );


        if (panel?.classList.contains("open")) {

            toggleCart();

            return;

        }


        const navbar = document.getElementById("navbar");


        if (navbar?.classList.contains("open")) {

            toggleMenu();

        }

    });

}


// =========================================
// AUTOMATIC CUSTOMER WEBSITE UPDATES
// =========================================

let catalogueRefreshPromise = null;

let catalogueRefreshTimer = null;

let sharedLinkHandled = false;


// ==============================
// REFRESH CLOUD PRODUCTS
// ==============================

async function refreshCatalogue() {

    if (catalogueRefreshPromise) {

        return catalogueRefreshPromise;

    }


    catalogueRefreshPromise = (async () => {

        const wasReady = catalogueReady;

        const hadError = catalogueError;


        const result = await loadCatalogue();


        const statusChanged =

            wasReady !== catalogueReady ||

            hadError !== catalogueError;


        try {

            if (

                result.changed ||

                statusChanged ||

                !wasReady

            ) {

                displayProducts();


                updateCart();


                renderRoyalCarousel();


// Update open product details when necessary

                const modal = document.getElementById(

                    "product-modal"

                );


                if (modal?.open && activeProductId !== null) {

                    const product = getProduct(activeProductId);


                    if (product) {

                        openProduct(

                            product.id,

                            getModalQuantity()

                        );

                    } else if (catalogueReady) {

                        closeProduct();


                        showToast(

                            "This saree is no longer available"

                        );

                    }

                }


                if (typeof ScrollTrigger !== "undefined") {

                    requestAnimationFrame(() => {

                        ScrollTrigger.refresh();

                    });

                }

            }


// Open a shared product link after database loading

            if (result.success && !sharedLinkHandled) {

                sharedLinkHandled = true;


                openSharedSaree();

            }


            return result;

        } catch (error) {

            console.error(

                "Catalogue display error:",

                error

            );


            catalogueError = true;


            return {

                success: false,

                changed: false

            };

        }

    })();


    try {

        return await catalogueRefreshPromise;

    } finally {

        catalogueRefreshPromise = null;

    }

}


// ==============================
// AUTOMATIC REFRESH EVERY 30 SECONDS
// ==============================

function startCatalogueUpdates() {

    if (catalogueRefreshTimer !== null) return;


    catalogueRefreshTimer = setInterval(() => {

        if (document.visibilityState === "visible") {

            refreshCatalogue();

        }

    }, 30000);


// Refresh when customer returns to the website

    document.addEventListener(

        "visibilitychange",

        () => {

            if (document.visibilityState === "visible") {

                refreshCatalogue();

            }

        }

    );


// Refresh when browser window receives focus

    window.addEventListener("focus", () => {

        refreshCatalogue();

    });


// Refresh when internet connection returns

    window.addEventListener("online", () => {

        refreshCatalogue();

    });

}


// =========================================
// INITIALIZE COMPLETE WEBSITE
// =========================================

let websiteInitialized = false;


function initializeWebsite() {

    if (websiteInitialized) return;


    websiteInitialized = true;


// Prevent loader from getting stuck

    loaderSafetyTimer = setTimeout(

        hideLoader,

        2000

    );


    try {

        createCollectionControls();

        initializeFilters();

        initializeWishlistNavigation();

        displayProducts();

        updateCart();

        initializeNavigation();

        initializeHeader();

        initializeRoyalCarousel();

        initializeKeyboardEvents();

        initializeCheckoutButton();

    } catch (error) {

        console.error(

            "Website initialization error:",

            error

        );


        hideLoader();

    }


// Start animations

    try {

        startAnimations();

    } catch (error) {

        console.warn(

            "Animation error:",

            error

        );


        hideLoader();

    }


// Load products from Supabase

    refreshCatalogue();


// Start automatic customer website updates

    startCatalogueUpdates();

}


// =========================================
// START WEBSITE AFTER HTML LOADS
// =========================================

if (document.readyState === "loading") {

    document.addEventListener(

        "DOMContentLoaded",

        initializeWebsite,

        { once: true }

    );

} else {

    initializeWebsite();

}



// =========================================
// END OF SAILAJA WEBSITE JAVASCRIPT
// =========================================