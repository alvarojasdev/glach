/** The Venerable Master office of a lodge, recognised by the code it was created with (its name can be edited). */
export const isLodgeMasterCode = (code: string) => /^(WORSHIPFUL_MASTER|VENERABLE_MAESTRO)_[0-9A-F]{8}$/.test(code);
