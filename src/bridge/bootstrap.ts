type Dataset = Record<string, unknown>
type DataReader = (name: string) => Promise<Dataset>
type Engine = {start: (data: Dataset, read: DataReader) => Promise<void>}
type Identity = {bindCatalog: (data: Dataset) => Promise<Dataset>}
// Both modules must share the same browser-native registry instance.
const identity = (): Promise<Identity> => import(/* webpackIgnore: true */ '/core/identity.js')
const engine = (): Promise<Engine> => import(/* webpackIgnore: true */ '/core/engine.js')

const arrays: Record<string,string[]> = {
  countries: ["atlas", "shapes"],
  regions: ["RAW_DIVISIONS", "RAW_DISTRICTS", "RAW_UPAZILAS", "RAW_UNIONS", "RAW_VILLAGES", "westBengal"],
  community: ["cmPeople", "cmTopics", "cmSeed"],
  courses: ["wmCourses"], library: ["wmBooks"], news: ["wmStories"]
};
const objects: Record<string,string[]> = {
  countries: ["countryFlags", "landStories", "civicData", "countryFacts", "moneyBook"],
  regions: ["places"]
};

// The current views address these rows by fixed numeric indices.
const indexedRows: Record<string,[string,number,number]> = {
  news: ["wmStories", 9, 4], library: ["wmBooks", 9, 6],
  courses: ["wmCourses", 5, 5], community: ["cmPeople", 4, 4],
  countries: ["atlas", 2, 0]
};

async function readData(name: string): Promise<Dataset> {
  const path = "./data/" + name + ".json";
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20000);
  try {
    const response = await fetch(path, {signal: controller.signal, cache: "no-cache"});
    if (!response.ok) throw Error("HTTP " + response.status);
    const value: unknown = await response.json()
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw Error('Invalid dataset')
    const data = value as Dataset;
    for (const key of arrays[name] || []) {
      const list = data[key]; if (!Array.isArray(list) || !list.length) throw Error("Invalid " + key);
    }
    for (const key of objects[name] || []) {
      if (!data?.[key] || typeof data[key] !== "object" || Array.isArray(data[key]))
        throw Error("Invalid " + key);
    }
    if (indexedRows[name]) {
      const [key, count, width] = indexedRows[name];
      const rows = data[key];
      if (!Array.isArray(rows) || (name === "countries" && rows.length < count) || rows.some(row => width
        ? !Array.isArray(row) || row.length < width
        : !row || typeof row !== "object" || Array.isArray(row))) {
        throw Error("Incomplete " + key);
      }
    }
    if (name === "media") {
      for (const key of ["logo", "news", "books", "authors", "earth", "clouds", "continents"]) {
        if (typeof data?.[key] !== "string" || !data[key]) throw Error("Missing " + key);
      }
    }
    if (name === "maps" && (!data?.gzip || typeof data.gzip !== "string")) throw Error("Invalid gzip");
    return await (await identity()).bindCatalog(data);
  } catch (cause) {
    throw Error(path + ": " + (cause instanceof Error ? cause.message : String(cause)), {cause});
  } finally {
    clearTimeout(timer);
  }
}

export async function mountWorldMirror(host: HTMLElement, signal: AbortSignal) {
  if (!location.hash) history.replaceState(null, "", "#/");
  const names = ["media", "countries", "regions", "news",
    "community", "library", "courses"];
  const [{start}, entries] = await Promise.all([
    engine(),
    Promise.all(names.map(async name => {
      try {
        return [name, await readData(name)] as const;
      } catch (error) {
        if (["media", "countries", "regions"].includes(name)) throw error;
        console.error(error);
        return [name, null] as const;
      }
    }))
  ]);
  if (signal.aborted) return;
  const data = Object.fromEntries(entries);
  const media = data.media as Record<string,string>;
  function resolveMedia(key: string) {
    if (!Object.hasOwn(media, key) || !media[key]) throw Error("Missing media.json key " + key);
    return media[key];
  }
  data.countries = JSON.parse(JSON.stringify(data.countries),
    (_, v) => typeof v === "string" && v.startsWith("@media:")
      ? resolveMedia(v.slice(7)) : v);
  for (const k of ["news", "books", "authors"]) {
    document.documentElement.style.setProperty(
      "--wm-" + k, 'url("' + media[k] + '")');
  }
  const template = document.createElement("template");
  template.innerHTML = `<header class="app-strip">
  <button id="hamburgerBtn" class="icon-btn" aria-label="Menu" aria-controls="drawer" aria-expanded="false">
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M3 5.5H21M3 12H21M3 18.5H21"/></svg>
  </button>
  <button type="button" class="app-wordmark jlBrand" data-nav="" aria-label="WorldMirror"><span class="wmName">World<span>Mirror</span></span><sup id="countryCode">BD</sup></button>
  <button type="button" class="icon-btn" id="notebookBtn" data-nav="book" aria-label="Notebook" title="Notebook"></button>
  <button id="countryBtn" type="button" class="icon-btn" aria-haspopup="dialog" aria-controls="countryPicker" aria-label="Select country">
<svg width="24" height="24" viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><g transform="rotate(-14 14 14)"><path d="M14 2.8C20 2.4 25.6 7.3 25.2 14.2S20.2 25.1 14 25.3C7.6 25.4 2.4 20 2.8 13.7S8.4 2.9 14 2.8Z"/><path d="M14 3C7.4 6.7 7.7 21 14 25.2C20 21.8 20.8 7.6 14 3ZM3 13.7Q13 15 25 13.7M5.5 7Q14 10.5 22.5 7M5 20.5Q14 17.1 23 20.4"/></g></svg></button>
  <div class="icon-btn" data-nav="account" tabindex="0" role="link" aria-label="Account">
    <svg width="25" height="25" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 4-6 8-6s8 2 8 6"/></svg>
  </div>
</header>
<dialog id="countryPicker" aria-labelledby="countryTitle"><form>
<div><h2 id="countryTitle">Select country</h2><button type="button" id="closeCountry" aria-label="Close">×</button></div>
<p>Choose the language for place names.</p>
<input type="search" id="countrySearch" aria-label="Search countries" placeholder="Search country or code" autocomplete="off" autofocus>
<section id="countryList"></section></form></dialog>

<button id="jlUp" aria-label="Back to top" title="Back to top" hidden><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"><path d="M12 20V4M5 11l7-7 7 7"/></svg></button>
<div id="drawerOverlay" class="drawer-overlay" hidden></div>
<nav id="drawer" class="drawer" hidden>
  <div class="drawer-brand jlBrand"><span class="wmName">World<span>Mirror</span></span></div>
  <div class="drawer-links">
    <div class="drawer-link" data-nav="">🏠&nbsp; Home</div>
    <div class="drawer-link" data-nav="search">🔎&nbsp; Search</div>
    <div class="drawer-link" data-nav="admin">🛠️&nbsp; Admin panel</div>
  </div>
</nav>

<div id="modeBanner"></div>
<div id="app"><p class="loading">Loading...</p></div>

<nav class="bottom-tabbar" id="bottomTabbar" aria-label="Main navigation"><button class="tab-item" aria-label="World News" data-route="world-news" data-nav="world-news"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M5 20h14a2 2 0 0 0 2-2V5H6v13a2 2 0 0 1-4 0V9h4M10 9h7m-7 4h7m-7 4h4"/></svg>World News</button><button class="tab-item" aria-label="Community" data-route="community" data-nav="community"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M15 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0M3 20a8 6 0 0 1 16 0M18 5q5 3 0 6m1 3q3 1 3 5"/></svg>Community</button><button class="tab-item" aria-label="Home" data-route="home" data-nav=""><img src="{{logo}}" alt=""></button><button class="tab-item" aria-label="Library" data-route="library" data-nav="library"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 4h4v16H3zM10 4v16m3-15 4-1 4 15-4 1z"/></svg>Library</button><button class="tab-item" aria-label="Courses" data-route="study" data-nav="study"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M2 9l10-5 10 5-10 5zM6 11v6q6 5 12 0v-6m4-2v8"/></svg>Courses</button></nav>

<div id="modalRoot"></div>`;
  template.content.querySelector<HTMLImageElement>('[data-route="home"] img')!.src = media.logo;
  host.replaceChildren(template.content);
  for (const id of ["jlUp","app","bottomTabbar","modalRoot","countryPicker"]) {
    if (!document.getElementById(id)) throw Error("Missing element: " + id);
  }
  await start(data, readData);
}

