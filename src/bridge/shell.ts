export interface ShellActions {
  openMenu(): void
  close(): void
  showDialog(dialog: HTMLDialogElement): void
  countries(query: string): {code: string, name: string, language: string}[]
  selectCountry(code: string): void
}

export interface ShellBridge {
  connect(actions: ShellActions): void
  setCountry(code: string, name: string): void
  setDrawer(open: boolean): void
  setRoute(route: string): void
}
