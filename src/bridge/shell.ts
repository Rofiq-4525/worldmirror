export interface ShellActions {
  openMenu(): void
  close(): void
  showDialog(dialog: HTMLDialogElement): void
  countries(query: string): {code: string, name: string, language: string}[]
  selectCountry(code: string): void
}

export interface ShellBridge {
  syncStatus(message:string,retry?:()=>void):void
  pages: ReturnType<typeof import('../features/search/mount').createPages>
  details: ReturnType<typeof import('../features/explorer/Details').createDetails>
  account: ReturnType<typeof import('../features/account/mount').createAccount>
  notebook: ReturnType<typeof import('../features/notebook/mount').createNotebook>
  courses: ReturnType<typeof import('../features/courses/mount').createCourses>
  library: ReturnType<typeof import('../features/library/mount').createLibrary>
  community: ReturnType<typeof import('../features/community/mount').createCommunity>
  news: ReturnType<typeof import('../features/news/mount').createNews>
  explorer: ReturnType<typeof import('../features/explorer/mount').createExplorer>
  connect(actions: ShellActions): void
  setCountry(code: string, name: string): void
  setDrawer(open: boolean): void
  setRoute(route: string): void
}
