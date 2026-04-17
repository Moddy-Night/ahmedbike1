export const State = {
    products: [],
    tx: [],
    repairs: [],
    customers: [],
    cart: [],
    currentTab: 'dashboard',
    tempImg: "",
    isSelMode: false,
    selIds: new Set(),
    listeners: [],

    init() {
        // Load cart from localStorage
        const savedCart = localStorage.getItem('veloflow_cart');
        if (savedCart) {
            try {
                this.cart = JSON.parse(savedCart);
            } catch(e) { console.error("Error loading cart", e); }
        }
    },

    onChange(callback) {
        this.listeners.push(callback);
    },

    notify() {
        this.listeners.forEach(cb => cb());
    },

    saveCart() {
        localStorage.setItem('veloflow_cart', JSON.stringify(this.cart));
    },

    addToCart(item) {
        const existing = this.cart.find(c => c.id === item.id);
        if (existing) {
            existing.q += item.q;
        } else {
            this.cart.push(item);
        }
        this.saveCart();
        this.notify();
    },

    updateCartItemQuantity(index, delta) {
        if(this.cart[index]) {
            this.cart[index].q += delta;
            if (this.cart[index].q <= 0) {
                this.cart.splice(index, 1);
            }
            this.saveCart();
            this.notify();
        }
    },

    clearCart() {
        this.cart = [];
        this.saveCart();
        this.notify();
    }
};

State.init();
