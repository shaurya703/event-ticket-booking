/**
 * Source of the current time. Injected rather than calling `new Date()`
 * inline so rules such as "no booking after the event starts" can be tested
 * at an exact moment.
 */
export type Clock = () => Date;

export const systemClock: Clock = () => new Date();
