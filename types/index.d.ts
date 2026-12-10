export type Meter = { requests: number; lifetime: number; milestone: number }

declare module 'claude-code' {
  interface PluginState {
    'shower-meter': { meter: Shaped<Meter> }
  }
}
