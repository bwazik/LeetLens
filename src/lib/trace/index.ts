/**
 * trace/ - what a demo is measured into.
 *
 * `values.ts` owns the recorded shape (Step, TaggedValue, Trace) and the
 * Recorder. `run.ts` owns running a SOURCE string and turning its markers into
 * steps. Import from here; nothing outside this folder needs the split.
 */
export * from "./values";
export * from "./run";
export { TRACE_SCHEMA } from "../schema";
