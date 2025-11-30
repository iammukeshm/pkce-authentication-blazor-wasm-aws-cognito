window.authHelper = {
    clearBlazorAuth: function () {
        const prefix = "oidc";

        for (let i = sessionStorage.length - 1; i >= 0; i--) {
            const key = sessionStorage.key(i);
            if (key && key.startsWith(prefix)) {
                sessionStorage.removeItem(key);
            }
        }
    }
};
