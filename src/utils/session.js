import * as SecureStore from "expo-secure-store";

const TOKEN_KEY = "flaminary.session.v2";

export function readSessionToken() {
    return SecureStore.getItemAsync(TOKEN_KEY);
}

export function saveSessionToken(token) {
    return SecureStore.setItemAsync(TOKEN_KEY, token);
}

export async function removeSessionToken() {
    try {
        await SecureStore.deleteItemAsync(TOKEN_KEY);
    } catch {
        await SecureStore.setItemAsync(TOKEN_KEY, "");
    }
}
