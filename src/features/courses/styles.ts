import styles from './Courses.module.css'

// Keep the existing selectors for the shared shell and integration tests.
export const css = (name:string)=>name+' '+styles[name]
