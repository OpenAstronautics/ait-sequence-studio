function failure(code) {
    return { ok: false, error: { code } };
}
function knownFailure(code) {
    return code === "unsupported" || code === "forbidden" || code === "invalid"
        || code === "unavailable" || code === "cancelled";
}
async function withCancellation(reply, signal) {
    if (!signal)
        return reply;
    let cancel = () => { };
    try {
        return await new Promise((resolve, reject) => {
            cancel = () => resolve({ ok: false, code: "cancelled" });
            signal.addEventListener("abort", cancel, { once: true });
            if (signal.aborted)
                cancel();
            void reply.then(resolve, reject);
        });
    }
    finally {
        signal.removeEventListener("abort", cancel);
    }
}
export function createPlatformAdapter(options) {
    const { runtime, transport } = options;
    const capabilities = new Set(options.capabilities);
    // Copy only enumerable own rules into a null-prototype table. Later changes
    // to the caller's rule objects do not change this adapter's authority.
    const rules = Object.create(null);
    for (const action of Object.keys(options.rules)) {
        const rule = options.rules[action];
        if (rule)
            rules[action] = { ...rule };
    }
    async function invoke(action, input, request = {}) {
        if (typeof action !== "string")
            return failure("unsupported");
        const rule = rules[action];
        if (!rule)
            return failure("unsupported");
        if (rule.capability !== undefined && !capabilities.has(rule.capability)) {
            return failure("forbidden");
        }
        try {
            if (!rule.validateInput(input))
                return failure("invalid");
        }
        catch {
            return failure("invalid");
        }
        const { signal } = request;
        if (signal?.aborted)
            return failure("cancelled");
        let reply;
        try {
            reply = await withCancellation(transport(action, input, { signal }), signal);
        }
        catch {
            return failure(signal?.aborted ? "cancelled" : "unavailable");
        }
        if (signal?.aborted)
            return failure("cancelled");
        if (!reply || typeof reply !== "object")
            return failure("invalid");
        try {
            if (reply.ok === false) {
                return failure(knownFailure(reply.code) ? reply.code : "invalid");
            }
            if (reply.ok === true && rule.validateOutput(reply.value)) {
                return { ok: true, value: reply.value };
            }
        }
        catch {
            return failure("invalid");
        }
        return failure("invalid");
    }
    return Object.freeze({
        runtime,
        supports: (capability) => capabilities.has(capability),
        invoke,
    });
}
export * from "./desktop.js";
export * from "./assistant.js";
