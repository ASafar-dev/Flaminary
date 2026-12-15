const TOKEN_KEY = "flaminary.session.v2";

export async function readSessionToken() {
    return window.sessionStorage.getItem(TOKEN_KEY);
}

export async function saveSessionToken(token) {
    window.sessionStorage.setItem(TOKEN_KEY, token);
}

export async function removeSessionToken() {
    window.sessionStorage.removeItem(TOKEN_KEY);
}
