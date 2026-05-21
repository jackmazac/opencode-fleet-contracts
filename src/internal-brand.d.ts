export type Brand<Base extends string | number, Name extends string> = Base & {
    readonly __brand: Name;
};
export declare function brand<Name extends string>(value: string): Brand<string, Name>;
export declare function brand<Name extends string>(value: number): Brand<number, Name>;
