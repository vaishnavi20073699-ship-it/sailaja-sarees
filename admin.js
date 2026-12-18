/* =====================================
   SAILAJA SAREE COLLECTION
   ADMIN JAVASCRIPT - PART 1
===================================== */

"use strict";


/* =====================================
   GLOBAL VARIABLES
===================================== */

let currentAdmin = null;

let sareeModels = [];

let sareeVariants = [];

let currentPage = "dashboard";

let toastTimer;

let adminInitialized = false;

const previewUrls = new Map();

const IMAGE_BUCKET = "saree-images";

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

const ALLOWED_IMAGE_TYPES = [
    "image/jpeg",
    "image/png",
    "image/webp"
];


/* =====================================
   HELPER FUNCTIONS
===================================== */

const $ = (id) => document.getElementById(id);


function getValue(id) {

    return $(id)?.value.trim() || "";

}


function getChecked(id) {

    return Boolean($(id)?.checked);

}


function setText(id, value) {

    const element = $(id);

    if (element) {

        element.textContent = value;

    }

}


function escapeHTML(value) {

    return String(value ?? "").replace(
        /[&<>"']/g,
        character => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        })[character]
    );

}


function formatPrice(price) {

    return new Intl.NumberFormat("en-IN", {

        style: "currency",

        currency: "INR",

        maximumFractionDigits: 2

    }).format(Number(price));

}


function getModelCode(id) {

    return "SL-" + String(id).padStart(3, "0");

}


/* =====================================
   LOADING SCREEN
===================================== */

function showLoader() {

    $("admin-loader").hidden = false;

}


function hideLoader() {

    $("admin-loader").hidden = true;

}


/* =====================================
   BUTTON LOADING
===================================== */

function setButtonLoading(
    button,
    loading,
    message = "Please wait..."
) {

    if (!button) return;

    if (loading) {

        if (button.disabled) return;

        button.dataset.originalContent =
            button.innerHTML;

        button.disabled = true;

        button.classList.add("loading");

        button.innerHTML = `
            <i class="fa-solid fa-spinner"></i>
            ${escapeHTML(message)}
        `;

    } else {

        button.disabled = false;

        button.classList.remove("loading");

        if (button.dataset.originalContent) {

            button.innerHTML =
                button.dataset.originalContent;

            delete button.dataset.originalContent;

        }

    }

}


/* =====================================
   TOAST NOTIFICATIONS
===================================== */

function showToast(message, type = "success") {

    const toast = $("admin-toast");

    if (!toast) return;

    clearTimeout(toastTimer);

    const icons = {

        success: "fa-circle-check",

        error: "fa-circle-exclamation",

        warning: "fa-triangle-exclamation"

    };

    if (!Object.hasOwn(icons, type)) {

        type = "warning";

    }

    toast.className = "";

    toast.classList.add(type);

    toast.innerHTML = `
        <i class="fa-solid ${icons[type]}"></i>
        <span>${escapeHTML(message)}</span>
    `;

    toast.classList.add("show");

    toastTimer = setTimeout(() => {

        toast.classList.remove("show");

    }, 4500);

}


/* =====================================
   LOGIN ERROR MESSAGE
===================================== */

function showLoginError(message = "") {

    setText("login-error", message);

}


/* =====================================
   SHOW LOGIN PAGE
===================================== */

function showLoginPage(message = "") {

    currentAdmin = null;

    sareeModels = [];

    sareeVariants = [];

    $("admin-app").hidden = true;

    $("login-page").hidden = false;

    $("login-password").value = "";

    setText("admin-email", "");

    [
        "total-sarees",
        "available-sarees",
        "soldout-sarees",
        "total-categories"
    ].forEach(id => setText(id, "—"));

    [
        "recent-products",
        "manage-product-grid",
        "existing-variants",
        "find-result"
    ].forEach(id => {

        $(id)?.replaceChildren();

    });

    const modal = $("edit-modal");

    if (modal?.open) {

        modal.close();

    }

    closeSidebar();

    hideLoader();

    showLoginError(message);

}


/* =====================================
   VERIFY ADMIN PERMISSIONS
===================================== */

async function verifyAdmin() {

    const {

        data: { user },

        error: userError

    } = await supabaseClient.auth.getUser();


    if (userError || !user) {

        return null;

    }


    const {

        data: isAdmin,

        error: adminError

    } = await supabaseClient.rpc("is_admin");


    if (adminError) {

        throw new Error(
            "Unable to verify admin permissions."
        );

    }


    if (isAdmin !== true) {

        return null;

    }

    return user;

}


/* =====================================
   SHOW ADMIN DASHBOARD
===================================== */

async function showAdminApp(user) {

    currentAdmin = user;

    $("login-page").hidden = true;

    $("admin-app").hidden = false;

    $("login-password").value = "";

    setText(
        "admin-email",
        user.email || "Administrator"
    );

    updateCurrentDate();

    navigateTo("dashboard");

    hideLoader();

    try {

        await loadCollection();

    } catch (error) {

        console.error(error);

        showToast(
            "Unable to load the saree collection.",
            "error"
        );

    }

}


/* =====================================
   SECURE ADMIN LOGIN
===================================== */

async function handleLogin(event) {

    event.preventDefault();

    showLoginError();

    const email = getValue("login-email");

    const password = $("login-password").value;

    const button = $("login-btn");


    if (button.disabled) return;


    if (!email || !password) {

        showLoginError(
            "Please enter your email and password."
        );

        return;

    }


    setButtonLoading(
        button,
        true,
        "Signing in..."
    );


    try {

        const { error } =
            await supabaseClient.auth.signInWithPassword({

                email: email,

                password: password

            });


        if (error) {

            throw new Error(
                "Unable to sign in. Check your credentials."
            );

        }


        const admin = await verifyAdmin();


        if (!admin) {

            await supabaseClient.auth.signOut({
                scope: "local"
            });

            throw new Error(
                "Access denied. This account is not authorized."
            );

        }


        $("login-form").reset();

        await showAdminApp(admin);

        showToast("Welcome to Sailaja Admin Portal");


    } catch (error) {

        console.error(error);

        showLoginPage(
            error.message || "Unable to sign in."
        );


    } finally {

        setButtonLoading(button, false);

    }

}


/* =====================================
   RESTORE EXISTING SESSION
===================================== */

async function checkAdminSession() {

    showLoader();

    try {

        const {

            data: { session },

            error

        } = await supabaseClient.auth.getSession();


        if (error) {

            throw error;

        }


        if (!session) {

            showLoginPage();

            return;

        }


        const admin = await verifyAdmin();


        if (!admin) {

            await supabaseClient.auth.signOut({
                scope: "local"
            });

            showLoginPage(
                "Your account is not authorized."
            );

            return;

        }


        await showAdminApp(admin);


    } catch (error) {

        console.error(error);

        showLoginPage(
            "Unable to verify your session. Please try again."
        );


    } finally {

        hideLoader();

    }

}


/* =====================================
   ADMIN LOGOUT
===================================== */

async function handleLogout() {

    const confirmed = window.confirm(
        "Are you sure you want to logout?"
    );

    if (!confirmed) return;

    const button = $("logout-btn");

    button.disabled = true;

    try {

        const { error } =
            await supabaseClient.auth.signOut({
                scope: "local"
            });


        if (error) {

            throw error;

        }


        showLoginPage();

        showToast(
            "Logged out successfully."
        );


    } catch (error) {

        console.error(error);

        showToast(
            "Unable to logout. Please try again.",
            "error"
        );


    } finally {

        button.disabled = false;

    }

}


/* =====================================
   PASSWORD VISIBILITY
===================================== */

function togglePasswordVisibility() {

    const input = $("login-password");

    const button = $("toggle-password");

    const visible = input.type === "password";

    input.type = visible ? "text" : "password";

    button.innerHTML = visible

        ? '<i class="fa-regular fa-eye-slash"></i>'

        : '<i class="fa-regular fa-eye"></i>';


    button.setAttribute(
        "aria-label",
        visible ? "Hide password" : "Show password"
    );

}


/* =====================================
   CURRENT DATE
===================================== */

function updateCurrentDate() {

    const date = new Date().toLocaleDateString(

        "en-IN",

        {

            weekday: "long",

            day: "numeric",

            month: "long",

            year: "numeric"

        }

    );

    setText("current-date", date);

}


/* =====================================
   ADMIN PAGE NAVIGATION
===================================== */

function navigateTo(page) {

    const pageTitles = {

        "dashboard": "Dashboard",

        "add-saree": "Add New Saree",

        "manage-sarees": "Manage Sarees",

        "colour-variants": "Colour Variants",

        "find-saree": "Find Saree"

    };


    if (!currentAdmin) return;

    if (!Object.hasOwn(pageTitles, page)) return;


    currentPage = page;


    document.querySelectorAll(".admin-page")
        .forEach(section => {

            const active = section.id === page;

            section.hidden = !active;

            section.classList.toggle(
                "active",
                active
            );

        });


    document.querySelectorAll(".nav-item")
        .forEach(button => {

            button.classList.toggle(

                "active",

                button.dataset.page === page

            );

        });


    setText("page-title", pageTitles[page]);

    closeSidebar();

    window.scrollTo({

        top: 0,

        behavior: "instant"

    });

}


/* =====================================
   MOBILE SIDEBAR
===================================== */

function openSidebar() {

    $("sidebar").classList.add("open");

    $("sidebar-overlay").classList.add("open");

    $("mobile-menu").setAttribute(
        "aria-expanded",
        "true"
    );

}


function closeSidebar() {

    $("sidebar").classList.remove("open");

    $("sidebar-overlay").classList.remove("open");

    $("mobile-menu").setAttribute(
        "aria-expanded",
        "false"
    );

}


function toggleSidebar() {

    if ($("sidebar").classList.contains("open")) {

        closeSidebar();

    } else {

        openSidebar();

    }

}


/* =====================================
   END OF PART 1
===================================== */
/* =====================================
   SAILAJA SAREE COLLECTION
   ADMIN JAVASCRIPT - PART 2
===================================== */


/* =====================================
   FETCH DATABASE RECORDS
===================================== */

async function fetchAllRecords(table) {

    const records = [];

    const pageSize = 500;

    let offset = 0;

    while (true) {

        const { data, error } =
            await supabaseClient
                .from(table)
                .select("*")
                .order("id", { ascending: true })
                .range(offset, offset + pageSize - 1);

        if (error) {

            throw error;

        }

        records.push(...(data || []));

        if (!data || data.length < pageSize) {

            break;

        }

        offset += pageSize;

    }

    return records;

}


/* =====================================
   LOAD SAREE COLLECTION
===================================== */

async function loadCollection() {

    if (!currentAdmin) return;

    const adminId = currentAdmin.id;

    showCollectionLoading();

    try {

        const [models, variants] =
            await Promise.all([

                fetchAllRecords("saree_models"),

                fetchAllRecords("saree_variants")

            ]);

        if (currentAdmin?.id !== adminId) return;

        sareeModels = models;

        sareeVariants = variants;

        updateDashboard();

        displayRecentProducts();

        displayManageProducts();

        populateModelOptions();

        displayExistingVariants();

        if (getValue("find-saree-input")) {

            displayFindResult();

        }

    } catch (error) {

        console.error(
            "Collection loading failed:",
            error
        );

        if (currentAdmin?.id !== adminId) return;

        const message = createEmptyState(

            "fa-triangle-exclamation",

            "Unable to Load Collection",

            "Check your internet connection and database permissions."

        );

        $("recent-products").innerHTML = message;

        $("manage-product-grid").innerHTML = message;

        throw error;

    }

}


/* =====================================
   COLLECTION LOADING STATE
===================================== */

function showCollectionLoading() {

    const loadingHTML = `

        <div class="content-loading">

            <i class="fa-solid fa-spinner"></i>

            <span>Loading saree collection...</span>

        </div>

    `;

    $("recent-products").innerHTML = loadingHTML;

    $("manage-product-grid").innerHTML = loadingHTML;

}


/* =====================================
   GET MODEL AND VARIANT DETAILS
===================================== */

function getSareeModel(modelId) {

    return sareeModels.find(

        model => model.id === Number(modelId)

    );

}


function getSareeVariant(variantId) {

    return sareeVariants.find(

        variant => variant.id === Number(variantId)

    );

}


function getVariantsByModel(modelId) {

    return sareeVariants.filter(

        variant =>
            variant.model_id === Number(modelId)

    );

}


/* =====================================
   COMBINE MODEL AND VARIANT
===================================== */

function getCombinedProducts() {

    const modelMap = new Map(

        sareeModels.map(model => [

            model.id,

            model

        ])

    );

    return sareeVariants.map(variant => {

        const model = modelMap.get(

            variant.model_id

        );

        if (!model) return null;

        return {

            ...variant,

            name: model.name,

            category: model.category,

            description: model.description,

            tag: model.tag,

            is_published: model.is_published,

            model_archived: model.is_archived,

            model_code: getModelCode(model.id)

        };

    }).filter(Boolean);

}


/* =====================================
   PRODUCT STATUS
===================================== */

function getProductStatus(product) {

    if (

        product.is_archived ||

        product.model_archived

    ) {

        return "archived";

    }

    if (!product.is_published) {

        return "draft";

    }

    if (!product.is_available) {

        return "soldout";

    }

    return "available";

}


function getStatusLabel(status) {

    const labels = {

        available: "Available",

        soldout: "Sold Out",

        draft: "Draft",

        archived: "Archived"

    };

    return labels[status] || "Unknown";

}


/* =====================================
   DASHBOARD STATISTICS
===================================== */

function updateDashboard() {

    const products = getCombinedProducts();

    const activeProducts = products.filter(

        product =>

            !product.is_archived &&

            !product.model_archived

    );

    const available = activeProducts.filter(

        product =>

            getProductStatus(product) === "available"

    );

    const soldOut = activeProducts.filter(

        product =>

            getProductStatus(product) === "soldout"

    );

    const categories = new Set(

        activeProducts.map(

            product => product.category

        )

    );

    setText(

        "total-sarees",

        activeProducts.length

    );

    setText(

        "available-sarees",

        available.length

    );

    setText(

        "soldout-sarees",

        soldOut.length

    );

    setText(

        "total-categories",

        categories.size

    );

}


/* =====================================
   VALIDATE PRODUCT IMAGE URL
===================================== */

function getSafeImageURL(value) {

    if (!value) return "";

    try {

        const url = new URL(

            value,

            window.location.href

        );

        const allowedProtocols = [

            "https:",

            "http:"

        ];

        if (!allowedProtocols.includes(

            url.protocol

        )) {

            return "";

        }

        return url.href;

    } catch {

        return "";

    }

}


/* =====================================
   PRODUCT IMAGE HTML
===================================== */

function createProductImage(product) {

    const imageURL = getSafeImageURL(

        product.image_url

    );

    if (!imageURL) {

        return `

            <div class="no-image">

                <i class="fa-regular fa-image"></i>

                <span>No photograph added</span>

            </div>

        `;

    }

    return `

        <img

            src="${escapeHTML(imageURL)}"

            alt="${escapeHTML(product.name)}
                 - ${escapeHTML(product.colour)}"

            loading="lazy"

            decoding="async"

            referrerpolicy="no-referrer"

        >

    `;

}


/* =====================================
   CREATE EMPTY STATE
===================================== */

function createEmptyState(
    icon,
    title,
    message
) {

    return `

        <div class="empty-state">

            <i class="fa-solid ${escapeHTML(icon)}"></i>

            <h3>${escapeHTML(title)}</h3>

            <p>${escapeHTML(message)}</p>

        </div>

    `;

}


/* =====================================
   CREATE PRODUCT CARD
===================================== */

function createAdminProductCard(product) {

    const status = getProductStatus(product);

    const id = Number(product.id);

    const isArchived =

        product.is_archived ||

        product.model_archived;

    const availabilityText = product.is_available

        ? "Mark Sold Out"

        : "Mark Available";

    let actionButtons = "";

    if (product.model_archived) {

        actionButtons = `

            <button

                type="button"

                class="restore-btn"

                data-action="restore-model"

                data-id="${id}">

                <i class="fa-solid fa-rotate-left"></i>

                Restore Model

            </button>

        `;

    } else if (product.is_archived) {

        actionButtons = `

            <button

                type="button"

                class="restore-btn"

                data-action="restore"

                data-id="${id}">

                <i class="fa-solid fa-rotate-left"></i>

                Restore

            </button>

        `;

    } else {

        actionButtons = `

            <button

                type="button"

                class="edit-btn"

                data-action="edit"

                data-id="${id}">

                <i class="fa-solid fa-pen"></i>

                Edit

            </button>


            <button

                type="button"

                class="availability-btn"

                data-action="availability"

                data-id="${id}">

                <i class="fa-solid fa-arrows-rotate"></i>

                ${availabilityText}

            </button>


            <button

                type="button"

                class="archive-btn"

                data-action="archive"

                data-id="${id}">

                <i class="fa-solid fa-box-archive"></i>

                Archive

            </button>

        `;

    }

    return `

        <article class="admin-product-card">

            <div class="admin-product-image">

                ${createProductImage(product)}

                <span class="status-badge ${status}">

                    ${getStatusLabel(status)}

                </span>

            </div>


            <div class="admin-product-info">

                <p class="admin-product-category">

                    ${escapeHTML(product.category)}

                </p>


                <h3>

                    ${escapeHTML(product.name)}

                </h3>


                <span class="admin-saree-code">

                    ${escapeHTML(product.saree_code)}

                </span>


                <p class="admin-product-colour">

                    Model ID:

                    ${escapeHTML(product.model_code)}

                </p>


                <p class="admin-product-colour">

                    Colour:

                    ${escapeHTML(product.colour)}

                </p>


                <p class="admin-product-price">

                    ${formatPrice(product.price)}

                </p>


                <p class="admin-product-description">

                    ${escapeHTML(product.description || "")}

                </p>


                ${isArchived ? `

                    <p class="info-note">

                        This saree is archived and hidden

                        from the customer website.

                        Its permanent ID is retained.

                    </p>

                ` : ""}


                <div class="admin-product-actions">

                    ${actionButtons}


                    <button

                        type="button"

                        class="copy-id-btn"

                        data-action="copy"

                        data-id="${id}">

                        <i class="fa-regular fa-copy"></i>

                        Copy ID

                    </button>

                </div>

            </div>

        </article>

    `;

}


/* =====================================
   DISPLAY RECENT PRODUCTS
===================================== */

function displayRecentProducts() {

    const container = $("recent-products");

    const products = getCombinedProducts()

        .filter(product =>

            !product.is_archived &&

            !product.model_archived

        )

        .sort((a, b) =>

            new Date(b.created_at) -

            new Date(a.created_at)

        )

        .slice(0, 6);

    if (!products.length) {

        container.innerHTML = createEmptyState(

            "fa-box-open",

            "No Sarees Added Yet",

            "Add your first saree using the Add Saree page."

        );

        return;

    }

    container.innerHTML = products

        .map(createAdminProductCard)

        .join("");

}


/* =====================================
   MANAGE COLLECTION FILTERS
===================================== */

function displayManageProducts() {

    const container = $("manage-product-grid");

    const search = getValue(

        "manage-search"

    ).toLowerCase();

    const category = getValue(

        "manage-category"

    ) || "all";

    const status = getValue(

        "manage-status"

    ) || "all";

    let products = getCombinedProducts();

    products = products.filter(product => {

        const matchesSearch = [

            product.name,

            product.colour,

            product.saree_code,

            product.model_code,

            product.category,

            product.description

        ].some(value =>

            String(value || "")

                .toLowerCase()

                .includes(search)

        );

        const matchesCategory =

            category === "all" ||

            product.category === category;

        const matchesStatus =

            status === "all" ||

            getProductStatus(product) === status;

        return (

            matchesSearch &&

            matchesCategory &&

            matchesStatus

        );

    });

    products.sort((a, b) =>

        new Date(b.created_at) -

        new Date(a.created_at)

    );

    setText(

        "manage-count",

        `${products.length} saree variant(s) found`

    );

    if (!products.length) {

        container.innerHTML = createEmptyState(

            "fa-magnifying-glass",

            "No Sarees Found",

            "Add a saree or try changing your search filters."

        );

        return;

    }

    container.innerHTML = products

        .map(createAdminProductCard)

        .join("");

}


/* =====================================
   POPULATE MODEL DROPDOWN
===================================== */

function populateModelOptions() {

    const select = $("variant-model");

    const previousValue = select.value;

    select.replaceChildren();

    const placeholder = document.createElement(

        "option"

    );

    placeholder.value = "";

    placeholder.textContent =

        "Select Existing Model";

    select.appendChild(placeholder);

    const activeModels = sareeModels

        .filter(model => !model.is_archived)

        .sort((a, b) =>

            a.name.localeCompare(b.name)

        );

    activeModels.forEach(model => {

        const option = document.createElement(

            "option"

        );

        option.value = model.id;

        option.textContent =

            `${getModelCode(model.id)} — ${model.name}`;

        select.appendChild(option);

    });

    if (

        activeModels.some(

            model =>

                String(model.id) === previousValue

        )

    ) {

        select.value = previousValue;

    }

}


/* =====================================
   DISPLAY EXISTING COLOUR VARIANTS
===================================== */

function displayExistingVariants() {

    const container = $("existing-variants");

    const modelId = Number(

        getValue("variant-model")

    );

    if (!modelId) {

        container.replaceChildren();

        return;

    }

    const products = getCombinedProducts()

        .filter(product =>

            product.model_id === modelId

        )

        .sort((a, b) =>

            a.variant_no - b.variant_no

        );

    if (!products.length) {

        container.innerHTML = createEmptyState(

            "fa-palette",

            "No Colour Variants",

            "Add the first colour for this saree model."

        );

        return;

    }

    container.innerHTML = `

        <h3>

            Existing Colours (${products.length})

        </h3>

        <div class="admin-product-grid">

            ${products.map(

                createAdminProductCard

            ).join("")}

        </div>

    `;

}


/* =====================================
   FIND EXACT SAREE ID
===================================== */

function displayFindResult() {

    const code = getValue(

        "find-saree-input"

    ).toUpperCase();

    const container = $("find-result");

    if (!code) {

        container.replaceChildren();

        return;

    }

    const product = getCombinedProducts().find(

        item =>

            item.saree_code.toUpperCase() === code

    );

    if (!product) {

        container.innerHTML = createEmptyState(

            "fa-magnifying-glass",

            "Saree Not Found",

            "Please check the permanent Saree ID."

        );

        return;

    }

    container.innerHTML =

        createAdminProductCard(product);

}


/* =====================================
   COPY PERMANENT SAREE ID
===================================== */

async function copyAdminSareeId(variantId) {

    const variant = getSareeVariant(variantId);

    if (!variant) {

        showToast("Saree not found.", "error");

        return;

    }

    try {

        await navigator.clipboard.writeText(

            variant.saree_code

        );

        showToast(

            `${variant.saree_code} copied successfully.`

        );

    } catch {

        window.prompt(

            "Copy this permanent Saree ID:",

            variant.saree_code

        );

    }

}


/* =====================================
   END OF PART 2
===================================== */
/* =====================================
   SAILAJA SAREE COLLECTION
   ADMIN JAVASCRIPT - PART 3
===================================== */


/* =====================================
   VALIDATE IMAGE FILE
===================================== */

function validateImage(file) {

    if (!file) return;

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {

        throw new Error(
            "Please select a JPG, PNG or WebP image."
        );

    }

    if (file.size > MAX_IMAGE_SIZE) {

        throw new Error(
            "Image size must be below 5 MB."
        );

    }

    if (file.size === 0) {

        throw new Error(
            "The selected image is empty."
        );

    }

}


/* =====================================
   CLEAR IMAGE PREVIEW
===================================== */

function clearImagePreview(previewId) {

    const preview = $(previewId);

    const oldURL = previewUrls.get(previewId);

    if (oldURL) {

        URL.revokeObjectURL(oldURL);

        previewUrls.delete(previewId);

    }

    if (preview) {

        preview.removeAttribute("src");

        preview.hidden = true;

    }

}


/* =====================================
   DISPLAY IMAGE PREVIEW
===================================== */

function previewImage(inputId, previewId) {

    const input = $(inputId);

    const preview = $(previewId);

    const file = input.files[0];

    clearImagePreview(previewId);

    if (!file) return;

    try {

        validateImage(file);

        const imageURL = URL.createObjectURL(file);

        previewUrls.set(
            previewId,
            imageURL
        );

        preview.src = imageURL;

        preview.hidden = false;

    } catch (error) {

        input.value = "";

        showToast(
            error.message,
            "error"
        );

    }

}


/* =====================================
   GENERATE UNIQUE IMAGE FILE NAME
===================================== */

function generateImagePath(file, modelId) {

    const extensions = {

        "image/jpeg": "jpg",

        "image/png": "png",

        "image/webp": "webp"

    };

    const extension = extensions[file.type];

    const uniqueId = crypto.randomUUID();

    return `model-${modelId}/${uniqueId}.${extension}`;

}


/* =====================================
   UPLOAD PHOTO TO SUPABASE STORAGE
===================================== */

async function uploadSareeImage(file, modelId) {

    if (!file) return null;

    if (!currentAdmin) {

        throw new Error(
            "Please sign in again."
        );

    }

    validateImage(file);

    const filePath = generateImagePath(
        file,
        modelId
    );

    const { error } =
        await supabaseClient.storage
            .from(IMAGE_BUCKET)
            .upload(filePath, file, {

                cacheControl: "31536000",

                contentType: file.type,

                upsert: false

            });

    if (error) {

        throw new Error(
            "Photo upload failed: " + error.message
        );

    }

    const { data } =
        supabaseClient.storage
            .from(IMAGE_BUCKET)
            .getPublicUrl(filePath);

    return data.publicUrl;

}


/* =====================================
   VALIDATE SAREE PRICE
===================================== */

function validatePrice(value) {

    const price = Number(value);

    if (

        !Number.isFinite(price) ||

        price <= 0 ||

        price > 99999999.99

    ) {

        throw new Error(
            "Please enter a valid saree price."
        );

    }

    return Math.round(price * 100) / 100;

}


/* =====================================
   VERIFY ACTIVE ADMIN
===================================== */

async function requireAdmin() {

    if (!currentAdmin) {

        throw new Error(
            "Please sign in again."
        );

    }

    const admin = await verifyAdmin();

    if (!admin || admin.id !== currentAdmin.id) {

        showLoginPage(
            "Your admin session is no longer authorized."
        );

        throw new Error(
            "Admin authorization required."
        );

    }

    return admin;

}


/* =====================================
   VALIDATE CATEGORY
===================================== */

function validateCategory(category) {

    const allowedCategories = [

        "Silk",

        "Designer",

        "Cotton",

        "Wedding"

    ];

    if (!allowedCategories.includes(category)) {

        throw new Error(
            "Please select a valid category."
        );

    }

    return category;

}


/* =====================================
   REFRESH COLLECTION AFTER SAVING
===================================== */

async function refreshAfterSave() {

    try {

        await loadCollection();

    } catch (error) {

        console.error(error);

        showToast(

            "Changes saved, but the dashboard could not refresh. Reload the page.",

            "warning"

        );

    }

}


/* =====================================
   ADD NEW SAREE
===================================== */

async function handleAddSaree(event) {

    event.preventDefault();

    const button = $("save-saree-btn");

    if (button.disabled) return;

    let createdModel = null;

    let createdVariant = null;

    let imageURL = null;

    setButtonLoading(

        button,

        true,

        "Saving Saree..."

    );

    try {

        await requireAdmin();


        /* READ FORM VALUES */

        const name = getValue("saree-name");

        const category = validateCategory(

            getValue("saree-category")

        );

        const description = getValue(

            "saree-description"

        );

        const tag = getValue("saree-tag");

        const colour = getValue("saree-colour");

        const price = validatePrice(

            getValue("saree-price")

        );

        const available =

            getValue("saree-availability") === "true";

        const published = getChecked(

            "saree-published"

        );

        const file = $("saree-image").files[0];


        /* VALIDATE REQUIRED FIELDS */

        if (!name || !colour) {

            throw new Error(

                "Please enter the saree name and colour."

            );

        }

        if (file) {

            validateImage(file);

        }

        if (published && !file) {

            throw new Error(

                "Add a photograph before publishing, or save the saree as a draft."

            );

        }


        /* CREATE MODEL AS DRAFT */

        const { data: model, error: modelError } =
            await supabaseClient
                .from("saree_models")
                .insert({

                    name: name,

                    category: category,

                    description: description,

                    tag: tag,

                    is_published: false,

                    is_archived: false

                })
                .select()
                .single();

        if (modelError) {

            throw modelError;

        }

        createdModel = model;


        /* CREATE FIRST COLOUR VARIANT */

        const { data: variant, error: variantError } =
            await supabaseClient
                .from("saree_variants")
                .insert({

                    model_id: model.id,

                    colour: colour,

                    price: price,

                    image_url: null,

                    is_available: available,

                    is_archived: false

                })
                .select()
                .single();

        if (variantError) {

            throw variantError;

        }

        createdVariant = variant;


        /* UPLOAD PHOTOGRAPH */

        if (file) {

            imageURL = await uploadSareeImage(

                file,

                model.id

            );

            const { data: updatedVariant, error: imageError } =
                await supabaseClient
                    .from("saree_variants")
                    .update({

                        image_url: imageURL

                    })
                    .eq("id", variant.id)
                    .select()
                    .single();

            if (imageError) {

                throw imageError;

            }

            createdVariant = updatedVariant;

        }


        /* PUBLISH ONLY AFTER SUCCESSFUL SAVE */

        if (published) {

            const { error: publishError } =
                await supabaseClient
                    .from("saree_models")
                    .update({

                        is_published: true

                    })
                    .eq("id", model.id)
                    .select("id")
                    .single();

            if (publishError) {

                throw publishError;

            }

        }


        /* RESET FORM */

        $("add-saree-form").reset();

        clearImagePreview("image-preview");


        /* SUCCESS MESSAGE */

        showToast(

            published

                ? `Saree published: ${variant.saree_code}`

                : `Draft saved: ${variant.saree_code}`

        );


        /* REFRESH DASHBOARD */

        await refreshAfterSave();

        navigateTo("manage-sarees");


    } catch (error) {

        console.error(

            "Add saree error:",

            error

        );

        if (createdVariant) {

            $("add-saree-form").reset();

            clearImagePreview("image-preview");

            showToast(

                `Saree ${createdVariant.saree_code} was created as a draft. Complete it in Manage Sarees. ${error.message || ""}`,

                "warning"

            );

            await loadCollection().catch(console.error);

            navigateTo("manage-sarees");

        } else if (createdModel) {

            $("add-saree-form").reset();

            clearImagePreview("image-preview");

            showToast(

                `Model ${getModelCode(createdModel.id)} was created. Add its first colour in Colour Variants.`,

                "warning"

            );

            await loadCollection().catch(console.error);

            $("variant-model").value = createdModel.id;

            displayExistingVariants();

            navigateTo("colour-variants");

        } else {

            showToast(

                error.message || "Unable to save saree.",

                "error"

            );

        }

    } finally {

        setButtonLoading(button, false);

    }

}


/* =====================================
   ADD NEW COLOUR VARIANT
===================================== */

async function handleAddVariant(event) {

    event.preventDefault();

    const button = $("save-variant-btn");

    if (button.disabled) return;

    let createdVariant = null;

    setButtonLoading(

        button,

        true,

        "Saving Colour..."

    );

    try {

        await requireAdmin();


        /* READ FORM VALUES */

        const modelId = Number(

            getValue("variant-model")

        );

        const colour = getValue(

            "variant-colour"

        );

        const price = validatePrice(

            getValue("variant-price")

        );

        const file = $("variant-image").files[0];


        /* VALIDATE MODEL */

        if (!Number.isSafeInteger(modelId) || modelId <= 0) {

            throw new Error(

                "Please select an existing saree model."

            );

        }

        const { data: model, error: modelError } =
            await supabaseClient
                .from("saree_models")
                .select("*")
                .eq("id", modelId)
                .single();

        if (modelError) {

            throw modelError;

        }

        if (!model || model.is_archived) {

            throw new Error(

                "This saree model is unavailable."

            );

        }

        if (!colour) {

            throw new Error(

                "Please enter the colour name."

            );

        }

        if (file) {

            validateImage(file);

        }

        if (model.is_published && !file) {

            throw new Error(

                "A photograph is required when adding a colour to a published saree."

            );

        }


        /* CHECK FOR DUPLICATE COLOUR */

        const { data: existingColours, error: colourError } =
            await supabaseClient
                .from("saree_variants")
                .select("colour,is_archived")
                .eq("model_id", modelId);

        if (colourError) {

            throw colourError;

        }

        const duplicateColour = existingColours.some(

            variant =>

                variant.colour.trim().toLowerCase() ===

                colour.toLowerCase()

        );

        if (duplicateColour) {

            throw new Error(

                "This colour already exists. Edit or restore the existing variant."

            );

        }


        /* UPLOAD PHOTO */

        const imageURL = file

            ? await uploadSareeImage(file, modelId)

            : null;


        /* CREATE COLOUR VARIANT */

        const { data: variant, error: variantError } =
            await supabaseClient
                .from("saree_variants")
                .insert({

                    model_id: modelId,

                    colour: colour,

                    price: price,

                    image_url: imageURL,

                    is_available: true,

                    is_archived: false

                })
                .select()
                .single();

        if (variantError) {

            throw variantError;

        }

        createdVariant = variant;


        /* RESET FORM */

        $("variant-form").reset();

        clearImagePreview("variant-preview");

        $("variant-model").value = modelId;


        /* SUCCESS MESSAGE */

        showToast(

            `Colour added successfully: ${variant.saree_code}`

        );


        /* REFRESH COLLECTION */

        await refreshAfterSave();

        $("variant-model").value = modelId;

        displayExistingVariants();


    } catch (error) {

        console.error(

            "Add variant error:",

            error

        );

        showToast(

            createdVariant

                ? `Colour ${createdVariant.saree_code} was saved. Reload the dashboard.`

                : error.message || "Unable to add colour.",

            createdVariant ? "warning" : "error"

        );

    } finally {

        setButtonLoading(button, false);

    }

}


/* =====================================
   INITIALIZE PHOTO PREVIEWS
===================================== */

function initializeImagePreviews() {

    $("saree-image").addEventListener(

        "change",

        () => previewImage(

            "saree-image",

            "image-preview"

        )

    );

    $("variant-image").addEventListener(

        "change",

        () => previewImage(

            "variant-image",

            "variant-preview"

        )

    );

    $("edit-image").addEventListener(

        "change",

        () => previewImage(

            "edit-image",

            "edit-image-preview"

        )

    );

}


/* =====================================
   END OF PART 3
===================================== */
/* =====================================
   SAILAJA SAREE COLLECTION
   ADMIN JAVASCRIPT - PART 4
===================================== */


/* =====================================
   OPEN EDIT SAREE MODAL
===================================== */

function openEditModal(variantId) {

    const variant = getSareeVariant(variantId);

    if (!variant) {

        showToast("Saree not found.", "error");

        return;

    }

    const model = getSareeModel(variant.model_id);

    if (!model) {

        showToast("Saree model not found.", "error");

        return;

    }

    if (variant.is_archived || model.is_archived) {

        showToast(

            "Restore this saree before editing.",

            "warning"

        );

        return;

    }

    $("edit-saree-form").reset();

    clearImagePreview("edit-image-preview");


    /* FILL EXISTING PRODUCT DETAILS */

    $("edit-variant-id").value = variant.id;

    $("edit-model-id").value = model.id;

    $("edit-saree-code").value = variant.saree_code;

    $("edit-name").value = model.name;

    $("edit-category").value = model.category;

    $("edit-price").value = variant.price;

    $("edit-colour").value = variant.colour;

    $("edit-tag").value = model.tag || "";

    $("edit-description").value =

        model.description || "";

    $("edit-availability").value =

        String(variant.is_available);

    $("edit-published").checked =

        model.is_published;


    /* DISPLAY EXISTING PHOTO */

    const imageURL = getSafeImageURL(

        variant.image_url

    );

    if (imageURL) {

        $("edit-image-preview").src = imageURL;

        $("edit-image-preview").hidden = false;

    }


    /* OPEN MODAL */

    const modal = $("edit-modal");

    if (!modal.open) {

        modal.showModal();

    }

}


/* =====================================
   CLOSE EDIT MODAL
===================================== */

function closeEditModal() {

    if ($("update-saree-btn").disabled) {

        return;

    }

    const modal = $("edit-modal");

    if (modal.open) {

        modal.close();

    }

    clearImagePreview("edit-image-preview");

    $("edit-saree-form").reset();

}


/* =====================================
   UPDATE EXISTING SAREE
===================================== */

async function handleEditSaree(event) {

    event.preventDefault();

    const button = $("update-saree-btn");

    if (button.disabled) return;

    let changesSaved = false;

    setButtonLoading(

        button,

        true,

        "Saving Changes..."

    );

    try {

        await requireAdmin();


        /* GET PRODUCT IDS */

        const variantId = Number(

            getValue("edit-variant-id")

        );

        const modelId = Number(

            getValue("edit-model-id")

        );

        const variant = getSareeVariant(variantId);

        const model = getSareeModel(modelId);

        if (

            !variant ||

            !model ||

            variant.model_id !== modelId

        ) {

            throw new Error(

                "Invalid saree details."

            );

        }


        /* READ UPDATED VALUES */

        const name = getValue("edit-name");

        const category = validateCategory(

            getValue("edit-category")

        );

        const price = validatePrice(

            getValue("edit-price")

        );

        const colour = getValue("edit-colour");

        const tag = getValue("edit-tag");

        const description = getValue(

            "edit-description"

        );

        const available =

            getValue("edit-availability") === "true";

        const published = getChecked(

            "edit-published"

        );

        const file = $("edit-image").files[0];


        /* VALIDATE FORM */

        if (!name || !colour) {

            throw new Error(

                "Saree name and colour are required."

            );

        }

        if (file) {

            validateImage(file);

        }


        /* CHECK LATEST DATABASE RECORDS */

        const { data: latestModel, error: modelError } =
            await supabaseClient
                .from("saree_models")
                .select("*")
                .eq("id", modelId)
                .single();

        if (modelError) throw modelError;


        const { data: latestVariants, error: variantsError } =
            await supabaseClient
                .from("saree_variants")
                .select("*")
                .eq("model_id", modelId);

        if (variantsError) throw variantsError;


        const latestVariant = latestVariants.find(

            item => item.id === variantId

        );

        if (

            !latestVariant ||

            latestVariant.is_archived ||

            latestModel.is_archived

        ) {

            throw new Error(

                "This saree is archived or unavailable."

            );

        }


        /* PREVENT DUPLICATE COLOUR */

        const duplicateColour = latestVariants.some(

            item =>

                item.id !== variantId &&

                item.colour.trim().toLowerCase() ===

                colour.toLowerCase()

        );

        if (duplicateColour) {

            throw new Error(

                "Another variant already uses this colour."

            );

        }


        /* CHECK PHOTOS BEFORE PUBLISHING */

        if (published) {

            const missingPhoto = latestVariants.some(

                item => {

                    if (item.is_archived) {

                        return false;

                    }

                    if (item.id === variantId) {

                        return !file &&

                            !getSafeImageURL(item.image_url);

                    }

                    return !getSafeImageURL(

                        item.image_url

                    );

                }

            );

            if (missingPhoto) {

                throw new Error(

                    "Add photographs to all active colours before publishing this model."

                );

            }

        }


        /* CONFIRM MODEL-WIDE CHANGES */

        const modelChanged =

            latestModel.name !== name ||

            latestModel.category !== category ||

            latestModel.description !== description ||

            latestModel.tag !== tag ||

            latestModel.is_published !== published;

        if (

            modelChanged &&

            latestVariants.length > 1

        ) {

            const confirmed = window.confirm(

                "Changes to the name, category, description, tag or publishing status affect every colour of this model. Continue?"

            );

            if (!confirmed) return;

        }


        /* CONFIRM COLOUR CORRECTION */

        if (

            latestVariant.colour.toLowerCase() !==

            colour.toLowerCase()

        ) {

            const confirmed = window.confirm(

                "Only correct an incorrect colour name here. If this is a different physical saree colour, create a new variant instead. Continue?"

            );

            if (!confirmed) return;

        }


        /* UPLOAD REPLACEMENT PHOTO */

        let imageURL = latestVariant.image_url;

        if (file) {

            imageURL = await uploadSareeImage(

                file,

                modelId

            );

        }


        /* UNPUBLISH FIRST IF REQUESTED */

        if (

            latestModel.is_published &&

            !published

        ) {

            const { error } =
                await supabaseClient
                    .from("saree_models")
                    .update({

                        is_published: false

                    })
                    .eq("id", modelId)
                    .select("id")
                    .single();

            if (error) throw error;

            changesSaved = true;

        }


        /* UPDATE COLOUR VARIANT */

        const { error: variantUpdateError } =
            await supabaseClient
                .from("saree_variants")
                .update({

                    colour: colour,

                    price: price,

                    image_url: imageURL,

                    is_available: available

                })
                .eq("id", variantId)
                .eq("is_archived", false)
                .select("id")
                .single();

        if (variantUpdateError) {

            throw variantUpdateError;

        }

        changesSaved = true;


        /* UPDATE MODEL DETAILS */

        const { error: modelUpdateError } =
            await supabaseClient
                .from("saree_models")
                .update({

                    name: name,

                    category: category,

                    description: description,

                    tag: tag,

                    is_published: published

                })
                .eq("id", modelId)
                .eq("is_archived", false)
                .select("id")
                .single();

        if (modelUpdateError) {

            throw modelUpdateError;

        }


        /* CLOSE MODAL AND REFRESH */

        $("edit-modal").close();

        clearImagePreview("edit-image-preview");

        $("edit-saree-form").reset();

        showToast(

            `${variant.saree_code} updated successfully.`

        );

        await refreshAfterSave();


    } catch (error) {

        console.error("Edit saree error:", error);

        if (changesSaved) {

            $("edit-modal").close();

            clearImagePreview("edit-image-preview");

            showToast(

                "Some changes were saved. Check the latest product details before editing again.",

                "warning"

            );

            await loadCollection().catch(console.error);

        } else {

            showToast(

                error.message || "Unable to update saree.",

                "error"

            );

        }

    } finally {

        setButtonLoading(button, false);

    }

}


/* =====================================
   CHANGE SAREE AVAILABILITY
===================================== */

async function toggleSareeAvailability(variantId) {

    try {

        await requireAdmin();

        const { data: variant, error: fetchError } =
            await supabaseClient
                .from("saree_variants")
                .select("*")
                .eq("id", variantId)
                .single();

        if (fetchError) throw fetchError;

        const model = getSareeModel(variant.model_id);

        if (

            !model ||

            variant.is_archived ||

            model.is_archived

        ) {

            throw new Error(

                "Restore this saree before changing availability."

            );

        }

        const newAvailability =

            !variant.is_available;

        const status = newAvailability

            ? "Available"

            : "Sold Out";

        const confirmed = window.confirm(

            `Mark ${variant.saree_code} as ${status}?`

        );

        if (!confirmed) return;


        const { error } =
            await supabaseClient
                .from("saree_variants")
                .update({

                    is_available: newAvailability

                })
                .eq("id", variantId)
                .eq("is_archived", false)
                .eq("is_available", variant.is_available)
                .select("id")
                .single();

        if (error) throw error;

        showToast(

            `${variant.saree_code} marked as ${status}.`

        );

        await refreshAfterSave();


    } catch (error) {

        console.error(error);

        showToast(

            error.message ||

            "Unable to update availability.",

            "error"

        );

    }

}


/* =====================================
   ARCHIVE SAREE VARIANT
===================================== */

async function archiveSaree(variantId) {

    try {

        await requireAdmin();

        const variant = getSareeVariant(variantId);

        if (!variant) {

            throw new Error("Saree not found.");

        }

        const confirmed = window.confirm(

            `Archive ${variant.saree_code}?\n\n` +

            "This saree will be hidden from the customer website. " +

            "Its permanent ID and photograph will be retained."

        );

        if (!confirmed) return;


        const { error } =
            await supabaseClient
                .from("saree_variants")
                .update({

                    is_archived: true

                })
                .eq("id", variantId)
                .eq("is_archived", false)
                .select("id")
                .single();

        if (error) throw error;

        showToast(

            `${variant.saree_code} archived successfully.`

        );

        await refreshAfterSave();


    } catch (error) {

        console.error(error);

        showToast(

            error.message || "Unable to archive saree.",

            "error"

        );

    }

}


/* =====================================
   RESTORE ARCHIVED SAREE
===================================== */

async function restoreSaree(variantId) {

    try {

        await requireAdmin();

        const { data: variant, error: variantError } =
            await supabaseClient
                .from("saree_variants")
                .select("*")
                .eq("id", variantId)
                .single();

        if (variantError) throw variantError;


        const { data: model, error: modelError } =
            await supabaseClient
                .from("saree_models")
                .select("*")
                .eq("id", variant.model_id)
                .single();

        if (modelError) throw modelError;

        if (model.is_archived) {

            throw new Error(

                "Restore the saree model first."

            );

        }

        if (

            model.is_published &&

            !getSafeImageURL(variant.image_url)

        ) {

            throw new Error(

                "Unpublish the model before restoring a colour without a photograph."

            );

        }

        const confirmed = window.confirm(

            `Restore ${variant.saree_code}?\n\n` +

            "The original permanent ID will be retained. " +

            "The saree will initially be marked Sold Out."

        );

        if (!confirmed) return;


        const { error } =
            await supabaseClient
                .from("saree_variants")
                .update({

                    is_archived: false,

                    is_available: false

                })
                .eq("id", variantId)
                .eq("is_archived", true)
                .select("id")
                .single();

        if (error) throw error;

        showToast(

            `${variant.saree_code} restored successfully.`

        );

        await refreshAfterSave();


    } catch (error) {

        console.error(error);

        showToast(

            error.message || "Unable to restore saree.",

            "error"

        );

    }

}


/* =====================================
   RESTORE ARCHIVED MODEL
===================================== */

async function restoreSareeModel(variantId) {

    try {

        await requireAdmin();

        const variant = getSareeVariant(variantId);

        if (!variant) {

            throw new Error("Saree not found.");

        }

        const model = getSareeModel(

            variant.model_id

        );

        if (!model) {

            throw new Error("Model not found.");

        }

        const confirmed = window.confirm(

            `Restore model ${getModelCode(model.id)} as a draft?\n\n` +

            "Review its colours and availability before publishing."

        );

        if (!confirmed) return;


        const { error } =
            await supabaseClient
                .from("saree_models")
                .update({

                    is_archived: false,

                    is_published: false

                })
                .eq("id", model.id)
                .eq("is_archived", true)
                .select("id")
                .single();

        if (error) throw error;

        showToast(

            `${getModelCode(model.id)} restored as a draft.`

        );

        await refreshAfterSave();


    } catch (error) {

        console.error(error);

        showToast(

            error.message || "Unable to restore model.",

            "error"

        );

    }

}


/* =====================================
   PRODUCT ACTION BUTTON HANDLER
===================================== */

let productActionBusy = false;

async function handleProductAction(event) {

    const button = event.target.closest(

        "button[data-action][data-id]"

    );

    if (!button) return;

    if (!currentAdmin) return;

    if (button.disabled || productActionBusy) return;

    const action = button.dataset.action;

    const variantId = Number(button.dataset.id);

    if (

        !Number.isSafeInteger(variantId) ||

        variantId <= 0

    ) {

        return;

    }

    if (action === "edit") {

        openEditModal(variantId);

        return;

    }

    productActionBusy = true;

    button.disabled = true;

    try {

        switch (action) {

            case "availability":

                await toggleSareeAvailability(

                    variantId

                );

                break;


            case "archive":

                await archiveSaree(variantId);

                break;


            case "restore":

                await restoreSaree(variantId);

                break;


            case "restore-model":

                await restoreSareeModel(variantId);

                break;


            case "copy":

                await copyAdminSareeId(variantId);

                break;


            default:

                console.warn(

                    "Unknown product action:",

                    action

                );

        }

    } finally {

        productActionBusy = false;

        button.disabled = false;

    }

}


/* =====================================
   END OF PART 4
===================================== */
/* =====================================
   SAILAJA SAREE COLLECTION
   ADMIN JAVASCRIPT - PART 5
===================================== */


/* =====================================
   FIND SAREE FORM
===================================== */

function handleFindSaree(event) {

    event.preventDefault();

    if (!currentAdmin) return;

    const code = getValue(
        "find-saree-input"
    ).toUpperCase();

    if (!code) {

        showToast(
            "Please enter a Saree ID.",
            "warning"
        );

        return;

    }

    $("find-saree-input").value = code;

    displayFindResult();

}


/* =====================================
   SEARCH FILTERS
===================================== */

let manageSearchTimer;

function initializeManagementFilters() {

    $("manage-search").addEventListener(
        "input",
        () => {

            clearTimeout(manageSearchTimer);

            manageSearchTimer = setTimeout(() => {

                if (currentAdmin) {

                    displayManageProducts();

                }

            }, 200);

        }
    );

    $("manage-category").addEventListener(
        "change",
        displayManageProducts
    );

    $("manage-status").addEventListener(
        "change",
        displayManageProducts
    );

}


/* =====================================
   NAVIGATION BUTTONS
===================================== */

function initializeNavigation() {

    document.querySelectorAll(".nav-item")
        .forEach(button => {

            button.addEventListener(
                "click",
                () => {

                    navigateTo(button.dataset.page);

                }
            );

        });

    document.querySelectorAll("[data-go]")
        .forEach(button => {

            button.addEventListener(
                "click",
                () => {

                    navigateTo(button.dataset.go);

                }
            );

        });

    $("mobile-menu").addEventListener(
        "click",
        toggleSidebar
    );

    $("sidebar-overlay").addEventListener(
        "click",
        closeSidebar
    );

    window.addEventListener(
        "resize",
        () => {

            if (window.innerWidth > 900) {

                closeSidebar();

            }

        }
    );

}


/* =====================================
   INITIALIZE LOGIN AND LOGOUT
===================================== */

function initializeAuthentication() {

    $("login-form").addEventListener(
        "submit",
        handleLogin
    );

    $("logout-btn").addEventListener(
        "click",
        handleLogout
    );

    $("toggle-password").addEventListener(
        "click",
        togglePasswordVisibility
    );

}


/* =====================================
   INITIALIZE PRODUCT FORMS
===================================== */

function initializeProductForms() {

    $("add-saree-form").addEventListener(
        "submit",
        handleAddSaree
    );

    $("variant-form").addEventListener(
        "submit",
        handleAddVariant
    );

    $("edit-saree-form").addEventListener(
        "submit",
        handleEditSaree
    );

    $("find-saree-form").addEventListener(
        "submit",
        handleFindSaree
    );

    $("variant-model").addEventListener(
        "change",
        displayExistingVariants
    );

}


/* =====================================
   INITIALIZE PRODUCT ACTIONS
===================================== */

function initializeProductActions() {

    const containers = [

        "recent-products",

        "manage-product-grid",

        "existing-variants",

        "find-result"

    ];

    containers.forEach(id => {

        const container = $(id);

        if (container) {

            container.addEventListener(
                "click",
                handleProductAction
            );

        }

    });

}


/* =====================================
   INITIALIZE EDIT MODAL
===================================== */

function initializeEditModal() {

    const modal = $("edit-modal");

    $("close-edit-modal").addEventListener(
        "click",
        closeEditModal
    );

    modal.addEventListener(
        "cancel",
        event => {

            event.preventDefault();

            closeEditModal();

        }
    );

    modal.addEventListener(
        "click",
        event => {

            if (event.target !== modal) return;

            const rectangle =
                modal.getBoundingClientRect();

            const outside =

                event.clientX < rectangle.left ||

                event.clientX > rectangle.right ||

                event.clientY < rectangle.top ||

                event.clientY > rectangle.bottom;

            if (outside) {

                closeEditModal();

            }

        }
    );

    modal.addEventListener(
        "close",
        () => {

            clearImagePreview(
                "edit-image-preview"
            );

        }
    );


    /* SHOW ERRORS INSIDE THE EDIT POPUP */

    const errorMessage =
        document.createElement("p");

    errorMessage.id = "edit-inline-error";

    errorMessage.className = "error-message";

    errorMessage.setAttribute(
        "role",
        "alert"
    );

    errorMessage.hidden = true;

    $("update-saree-btn").before(errorMessage);

    const toast = $("admin-toast");

    const observer = new MutationObserver(() => {

        if (!modal.open) {

            errorMessage.hidden = true;

            return;

        }

        const hasError =

            toast.classList.contains("show") &&

            (

                toast.classList.contains("error") ||

                toast.classList.contains("warning")

            );

        errorMessage.hidden = !hasError;

        if (hasError) {

            errorMessage.textContent =
                toast.textContent.trim();

        }

    });

    observer.observe(toast, {

        attributes: true,

        childList: true,

        subtree: true

    });

    $("edit-saree-form").addEventListener(
        "input",
        () => {

            errorMessage.hidden = true;

        }
    );

    modal.addEventListener(
        "close",
        () => {

            errorMessage.hidden = true;

            errorMessage.textContent = "";

        }
    );

}


/* =====================================
   KEYBOARD SUPPORT
===================================== */

function initializeKeyboardEvents() {

    document.addEventListener(
        "keydown",
        event => {

            if (event.key !== "Escape") return;

            if ($("edit-modal").open) return;

            closeSidebar();

        }
    );

}


/* =====================================
   CLEAR PRIVATE ADMIN FORM DATA
===================================== */

function clearAdminFormData() {

    [

        "add-saree-form",

        "variant-form",

        "edit-saree-form",

        "find-saree-form"

    ].forEach(id => {

        $(id)?.reset();

    });

    [

        "image-preview",

        "variant-preview",

        "edit-image-preview"

    ].forEach(clearImagePreview);

    $("manage-search").value = "";

    $("manage-category").value = "all";

    $("manage-status").value = "all";

    $("variant-model").replaceChildren();

    $("login-password").type = "password";

    $("toggle-password").innerHTML =

        '<i class="fa-regular fa-eye"></i>';

    $("toggle-password").setAttribute(
        "aria-label",
        "Show password"
    );

    clearTimeout(manageSearchTimer);

}


/* =====================================
   MONITOR AUTHENTICATION SESSION
===================================== */

function initializeSessionMonitor() {

    supabaseClient.auth.onAuthStateChange(
        (event, session) => {

            if (event === "SIGNED_OUT") {

                setTimeout(() => {

                    showLoginPage();

                    clearAdminFormData();

                }, 0);

            }

            if (

                event === "TOKEN_REFRESHED" &&

                !session

            ) {

                setTimeout(() => {

                    showLoginPage(
                        "Your session has expired. Please sign in again."
                    );

                    clearAdminFormData();

                }, 0);

            }

            if (

                event === "SIGNED_IN" &&

                currentAdmin &&

                session?.user?.id !== currentAdmin.id

            ) {

                setTimeout(() => {

                    showLoginPage(
                        "Your account has changed. Please sign in again."
                    );

                    clearAdminFormData();

                }, 0);

            }

        }
    );

}


/* =====================================
   RECHECK ADMIN PERMISSIONS
===================================== */

let sessionCheckRunning = false;

async function recheckAdminPermissions() {

    if (!currentAdmin) return;

    if (sessionCheckRunning) return;

    sessionCheckRunning = true;

    try {

        const admin = await verifyAdmin();

        if (

            !admin ||

            admin.id !== currentAdmin?.id

        ) {

            await supabaseClient.auth.signOut({
                scope: "local"
            });

            showLoginPage(
                "Your admin session is no longer authorized."
            );

            clearAdminFormData();

        }

    } catch (error) {

        console.error(
            "Session verification failed:",
            error
        );

        showToast(
            "Unable to verify your session. Check your internet connection.",
            "warning"
        );

    } finally {

        sessionCheckRunning = false;

    }

}


/* =====================================
   CONNECTION STATUS
===================================== */

function initializeConnectionMonitor() {

    window.addEventListener(
        "offline",
        () => {

            if (!currentAdmin) return;

            showToast(
                "Internet disconnected. Changes cannot be saved offline.",
                "warning"
            );

        }
    );

    window.addEventListener(
        "online",
        async () => {

            if (!currentAdmin) return;

            await recheckAdminPermissions();

            if (!currentAdmin) return;

            try {

                await loadCollection();

                showToast(
                    "Connection restored."
                );

            } catch (error) {

                console.error(error);

                showToast(
                    "Connected, but unable to refresh the collection.",
                    "warning"
                );

            }

        }
    );

    document.addEventListener(
        "visibilitychange",
        () => {

            if (

                document.visibilityState === "visible" &&

                currentAdmin

            ) {

                recheckAdminPermissions();

            }

        }
    );

}


/* =====================================
   RELEASE TEMPORARY IMAGE PREVIEWS
===================================== */

function initializeCleanup() {

    window.addEventListener(
        "pagehide",
        event => {

            if (event.persisted) return;

            previewUrls.forEach(url => {

                URL.revokeObjectURL(url);

            });

            previewUrls.clear();

        }
    );

}


/* =====================================
   CHECK SUPABASE CONFIGURATION
===================================== */

function validateSupabaseConfiguration() {

    if (typeof supabaseClient === "undefined") {

        throw new Error(
            "Supabase configuration is missing. Check supabase-config.js."
        );

    }

    if (

        typeof SUPABASE_URL === "undefined" ||

        typeof SUPABASE_KEY === "undefined"

    ) {

        throw new Error(
            "Supabase URL or publishable key is missing."
        );

    }

    if (

        !SUPABASE_KEY ||

        SUPABASE_KEY.includes("PASTE_YOUR")

    ) {

        throw new Error(
            "Add your Supabase publishable key in supabase-config.js."
        );

    }

    if (SUPABASE_KEY.startsWith("sb_secret_")) {

        throw new Error(
            "Never use a Supabase secret key in frontend code."
        );

    }

    if (!SUPABASE_KEY.startsWith("sb_publishable_")) {

        throw new Error(
            "Use the publishable key created for the Sailaja website."
        );

    }

    const url = new URL(SUPABASE_URL);

    if (

        url.protocol !== "https:" ||

        !url.hostname.endsWith(".supabase.co")

    ) {

        throw new Error(
            "Invalid Supabase project URL."
        );

    }

}


/* =====================================
   MAIN ADMIN PORTAL INITIALIZATION
===================================== */

async function initializeAdminPortal() {

    if (adminInitialized) return;

    adminInitialized = true;

    showLoader();

    try {

        validateSupabaseConfiguration();

        initializeAuthentication();

        initializeNavigation();

        initializeManagementFilters();

        initializeProductForms();

        initializeProductActions();

        initializeImagePreviews();

        initializeEditModal();

        initializeKeyboardEvents();

        initializeSessionMonitor();

        initializeConnectionMonitor();

        initializeCleanup();

        await checkAdminSession();

    } catch (error) {

        console.error(
            "Admin initialization failed:",
            error
        );

        $("admin-app").hidden = true;

        $("login-page").hidden = false;

        $("login-btn").disabled = true;

        showLoginError(

            error.message ||

            "Unable to initialize the admin portal."

        );

    } finally {

        hideLoader();

    }

}


/* =====================================
   START ADMIN PORTAL
===================================== */

if (document.readyState === "loading") {

    document.addEventListener(

        "DOMContentLoaded",

        initializeAdminPortal,

        { once: true }

    );

} else {

    initializeAdminPortal();

}


/* =====================================
   END OF ADMIN JAVASCRIPT

   SAILAJA SAREE COLLECTION
===================================== */