export const StateManager = {
    state: {},
    listeners: {},

    getState(key) {
        return key ? this.state[key] : this.state;
    },

    setState(key, value) {
        this.state[key] = value;
        this.notify(key, value);
    },

    subscribe(key, callback) {
        if (!this.listeners[key]) {
            this.listeners[key] = [];
        }
        this.listeners[key].push(callback);

        // Return unsubscribe function
        return () => {
            this.listeners[key] = this.listeners[key].filter(cb => cb !== callback);
        };
    },

    notify(key, value) {
        if (this.listeners[key]) {
            this.listeners[key].forEach(callback => callback(value));
        }
    },

    updateState(key, updater) {
        const currentValue = this.state[key];
        const newValue = typeof updater === 'function' ? updater(currentValue) : updater;
        this.setState(key, newValue);
    },

    resetState() {
        this.state = {};
        this.listeners = {};
    }
};