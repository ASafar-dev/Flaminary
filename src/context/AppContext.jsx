import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { AppState } from "react-native";
import { apiRequest } from "../services/api.js";
import { getDateKey } from "../utils/date.js";
import { readSessionToken, removeSessionToken, saveSessionToken } from "../utils/session";
import { challengeSchema, getFieldErrors, loginSchema, registerSchema } from "../utils/validation.js";

const AppContext = createContext(null);
const BUSY_MESSAGE = "A request is still running. Try again in a moment.";

export function AppProvider({ children }) {
    const [user, setUser] = useState(null);
    const [token, setToken] = useState(null);
    const [isBootstrapping, setIsBootstrapping] = useState(true);
    const [challenges, setChallenges] = useState([]);
    const [todayId, setTodayId] = useState(null);
    const [todayKey, setTodayKey] = useState(getDateKey);
    const [isLoading, setIsLoading] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [loadError, setLoadError] = useState("");
    const [operationError, setOperationError] = useState("");
    const session = useRef({ token: null, version: 0 });
    const busy = useRef(null);
    const authAttempt = useRef(0);
    const tokenWrite = useRef(Promise.resolve());
    const loadedDate = useRef(null);
    const dataVersion = useRef(0);
    const detailRequests = useRef(new Map());

    // Keep token writes in order when logout follows sign-in immediately.
    const persistToken = useCallback((value) => {
        tokenWrite.current = tokenWrite.current.catch(() => {}).then(() =>
            value ? saveSessionToken(value) : removeSessionToken(),
        );
        return tokenWrite.current;
    }, []);

    const changeSession = useCallback((nextUser, nextToken) => {
        const next = { token: nextToken, version: session.current.version + 1 };
        session.current = next;
        dataVersion.current += 1;
        detailRequests.current.clear();
        busy.current = null;
        loadedDate.current = null;
        setUser(nextUser);
        setToken(nextToken);
        setChallenges([]);
        setTodayId(null);
        setTodayKey(getDateKey());
        setLoadError("");
        setOperationError("");
        setIsLoading(false);
        setIsSaving(false);
        return next;
    }, []);

    const failRequest = useCallback((error, requestSession) => {
        if (session.current !== requestSession) return { success: false, code: "CANCELLED" };
        if (error.status === 401) {
            authAttempt.current += 1;
            changeSession(null, null);
            persistToken(null).catch(() => {});
            setOperationError("Your session has expired. Sign in again.");
        }
        return {
            success: false,
            error: error.message || "The request failed. Try again.",
            errors: error.fields || {},
            status: error.status,
            code: error.code,
        };
    }, [changeSession, persistToken]);

    const retryLoad = useCallback(async () => {
        const current = session.current;
        if (!current.token) return { success: false, error: "Sign in to load your challenges." };
        if (busy.current) return { success: false, error: BUSY_MESSAGE };
        const operation = { session: current, type: "load" };
        busy.current = operation;
        setIsLoading(true);
        setLoadError("");
        const date = getDateKey();
        try {
            const [list, daily] = await Promise.all([
                apiRequest("/challenges", { token: current.token }),
                apiRequest(`/challenges/today?date=${date}`, { token: current.token }),
            ]);
            if (session.current !== current) return { success: false, code: "CANCELLED" };
            setChallenges(list.challenges);
            setTodayId(daily.challenge?.id || null);
            setTodayKey(date);
            loadedDate.current = date;
            return { success: true };
        } catch (error) {
            const result = failRequest(error, current);
            if (session.current === current) setLoadError(result.error);
            return result;
        } finally {
            if (busy.current === operation) {
                busy.current = null;
                setIsLoading(false);
            }
        }
    }, [failRequest]);

    useEffect(() => {
        let cancelled = false;
        async function restoreSession() {
            try {
                const savedToken = await readSessionToken();
                if (cancelled || !savedToken) return;
                const result = await apiRequest("/auth/me", { token: savedToken });
                if (cancelled) return;
                changeSession(result.user, savedToken);
                retryLoad();
            } catch (error) {
                if (!cancelled) {
                    if (error.status === 401) await persistToken(null).catch(() => {});
                    setOperationError(error.status === 401
                        ? "Your session has expired. Sign in again."
                        : "Your session did not load. Start the server and reopen the app, or sign in again.");
                }
            } finally {
                if (!cancelled) setIsBootstrapping(false);
            }
        }
        restoreSession();
        return () => { cancelled = true; };
    }, [changeSession, persistToken, retryLoad]);

    useEffect(() => {
        function checkDate() {
            if (session.current.token && loadedDate.current !== getDateKey() && !busy.current) {
                setTodayId(null);
                retryLoad();
            }
        }
        const timer = setInterval(checkDate, 60000);
        const listener = AppState.addEventListener("change", (state) => {
            if (state === "active") checkDate();
        });
        return () => { clearInterval(timer); listener.remove(); };
    }, [retryLoad]);

    async function authenticate(path, values, schema) {
        const parsed = schema.safeParse(values);
        if (!parsed.success) return {
            success: false,
            error: parsed.error.issues[0].message,
            errors: getFieldErrors(parsed.error),
        };
        const attempt = ++authAttempt.current;
        try {
            const result = await apiRequest(path, { method: "POST", body: parsed.data });
            if (attempt !== authAttempt.current) return { success: false, code: "CANCELLED" };
            changeSession(result.user, result.token);
            persistToken(result.token).catch(() => {
                if (session.current.token === result.token) {
                    setOperationError("Signed in for this session. Sign in again after restarting.");
                }
            });
            retryLoad();
            return { success: true };
        } catch (error) {
            return { success: false, error: error.message, errors: error.fields || {} };
        }
    }

    function signIn(email, password) {
        return authenticate("/auth/login", { email, password }, loginSchema);
    }

    function signUp(name, email, password) {
        return authenticate("/auth/register", { name, email, password }, registerSchema);
    }

    async function signOut() {
        authAttempt.current += 1;
        changeSession(null, null);
        try {
            await persistToken(null);
            return { success: true };
        } catch {
            const error = "Session storage did not clear. Close this browser tab or clear the app’s storage before signing in again.";
            setOperationError(error);
            return { success: false, error };
        }
    }

    const fetchChallenge = useCallback(async (id) => {
        const current = session.current;
        if (!current.token) return { success: false, error: "Sign in to open this challenge.", status: 401 };
        const version = dataVersion.current;
        const ticket = (detailRequests.current.get(id) || 0) + 1;
        detailRequests.current.set(id, ticket);
        try {
            const result = await apiRequest(`/challenges/${encodeURIComponent(id)}`, { token: current.token });
            if (session.current !== current || version !== dataVersion.current || detailRequests.current.get(id) !== ticket) {
                return { success: false, code: "CANCELLED", error: "Your data changed. Open this challenge again." };
            }
            setChallenges((previous) => previous.some((item) => item.id === id)
                ? previous.map((item) => item.id === id ? result.challenge : item)
                : [result.challenge, ...previous]);
            return { success: true, challenge: result.challenge };
        } catch (error) {
            return failRequest(error, current);
        }
    }, [failRequest]);

    async function saveChange(path, method, body, deletedId) {
        const current = session.current;
        if (!current.token) return { success: false, error: "Sign in before saving." };
        if (busy.current) return { success: false, error: BUSY_MESSAGE };
        const operation = { session: current, type: "save" };
        busy.current = operation;
        dataVersion.current += 1;
        setIsSaving(true);
        setOperationError("");
        try {
            const result = await apiRequest(path, { method, token: current.token, body });
            if (session.current !== current) return { success: false, code: "CANCELLED" };
            dataVersion.current += 1;
            const challenge = result.challenge;
            setChallenges((previous) => deletedId
                ? previous.filter((item) => item.id !== deletedId)
                : previous.some((item) => item.id === challenge.id)
                    ? previous.map((item) => item.id === challenge.id ? challenge : item)
                    : [challenge, ...previous]);
            try {
                const date = getDateKey();
                const daily = await apiRequest(`/challenges/today?date=${date}`, { token: current.token });
                if (session.current === current) {
                    setTodayId(daily.challenge?.id || null);
                    setTodayKey(date);
                    loadedDate.current = date;
                }
            } catch {
                if (session.current === current) {
                    if (deletedId) setTodayId((previous) => previous === deletedId ? null : previous);
                    setOperationError("Your change was saved. Refresh the list to reload today’s challenge.");
                }
            }
            return { success: true, id: challenge?.id || deletedId };
        } catch (error) {
            const result = failRequest(error, current);
            if (session.current === current) setOperationError(result.error);
            return result;
        } finally {
            if (busy.current === operation) {
                busy.current = null;
                setIsSaving(false);
            }
        }
    }

    function saveChallenge(id, values) {
        const parsed = challengeSchema.safeParse(values);
        if (!parsed.success) return Promise.resolve({
            success: false,
            error: parsed.error.issues[0].message,
            errors: getFieldErrors(parsed.error),
        });
        return saveChange(id ? `/challenges/${id}` : "/challenges", id ? "PUT" : "POST", parsed.data);
    }

    function toggleCompletion(id) {
        const challenge = challenges.find((item) => item.id === id);
        if (!challenge) return Promise.resolve({ success: false, error: "This challenge is missing. Reload it first." });
        return saveChange(`/challenges/${id}/completion`, "PATCH", { completed: !challenge.completedAt });
    }

    return (
        <AppContext.Provider value={{
            user, token, signedIn: !!user && !!token, isBootstrapping,
            challenges, isLoading, loadError, operationError, isSaving,
            todayKey, todayChallenge: challenges.find((item) => item.id === todayId) || null,
            signIn, signUp, signOut, retryLoad, fetchChallenge,
            clearOperationError: () => setOperationError(""),
            createChallenge: (values) => saveChallenge(null, values),
            updateChallenge: saveChallenge,
            deleteChallenge: (id) => saveChange(`/challenges/${id}`, "DELETE", undefined, id),
            toggleCompletion,
        }}>
            {children}
        </AppContext.Provider>
    );
}

export function useApp() {
    const app = useContext(AppContext);
    if (!app) throw new Error("useApp must be used inside AppProvider.");
    return app;
}
