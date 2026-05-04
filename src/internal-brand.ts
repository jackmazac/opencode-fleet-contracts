export type Brand<Base extends string | number, Name extends string> = Base & {
  readonly __brand: Name;
};

export function brand<Name extends string>(value: string): Brand<string, Name>;
export function brand<Name extends string>(value: number): Brand<number, Name>;
export function brand<Name extends string>(value: string | number) {
  // This is the package's sole nominal-branding boundary. Callers validate at runtime
  // before invoking it; exported validators never cast unknown data directly.
  return value as Brand<string | number, Name>;
}
