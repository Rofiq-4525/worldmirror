declare module '*/core/identity.js' {
  export function validateDataset(name:string,data:Record<string,unknown>):void
  export function bindCatalog(data: Record<string, unknown>): Promise<Record<string, unknown>>
}
declare module '*/core/engine.js' {
  export function start(data: Record<string, unknown>, read: (name:string)=>Promise<Record<string, unknown>>, shell: import("./shell").ShellBridge): Promise<void>
}
