import {createActivity} from './activity'
import {remote} from './remote'
import type {ShellBridge} from './shell'
type Dataset = Record<string, unknown>
type DataReader = (name: string) => Promise<Dataset>
type Engine = {start: (data: Dataset, read: DataReader, shell: ShellBridge) => Promise<void>}
type Identity = {validateDataset:(name:string,data:Dataset)=>void, bindCatalog: (data: Dataset) => Promise<Dataset>}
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
      const list = data[key]; const optional = ['cmSeed','wmStories','wmBooks','wmCourses'].includes(key)
      if (!Array.isArray(list) || (!optional && !list.length)) throw Error("Invalid " + key);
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
    const catalog=await identity()
    catalog.validateDataset(name,data)
    return await catalog.bindCatalog(data);
  } catch (cause) {
    throw Error(path + ": " + (cause instanceof Error ? cause.message : String(cause)), {cause});
  } finally {
    clearTimeout(timer);
  }
}

export async function prepareWorldMirror(signal: AbortSignal) {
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
  Object.assign(data,{createActivity})
  if(process.env.NEXT_PUBLIC_WM_REMOTE==='true')Object.assign(data,{remote,pilot:process.env.NEXT_PUBLIC_WM_PILOT==='true'})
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
  return {logo: media.logo, start: (shell: ShellBridge) => start(data, readData, shell)}
}

export type PreparedApp = NonNullable<Awaited<ReturnType<typeof prepareWorldMirror>>>
