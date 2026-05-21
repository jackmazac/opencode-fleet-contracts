export function brand(value) {
    // This is the package's sole nominal-branding boundary. Callers validate at runtime
    // before invoking it; exported validators never cast unknown data directly.
    return value;
}
