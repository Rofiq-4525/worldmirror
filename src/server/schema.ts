import {pgTable,uuid,text,date,integer,primaryKey} from 'drizzle-orm/pg-core'

export const profiles=pgTable('wm_profiles',{
  id:uuid().primaryKey(),display_name:text().notNull()
})
export const notes=pgTable('wm_notes',{
  owner_id:uuid().notNull().references(()=>profiles.id,{onDelete:'cascade'}),
  id:uuid().defaultRandom().notNull(),place:text().notNull(),date:date().notNull(),
  body:text().notNull(),version:integer().default(1).notNull()
},table=>[primaryKey({columns:[table.owner_id,table.id]})])
export type Profile=typeof profiles.$inferSelect
export type Note=typeof notes.$inferSelect
export type NewNote=typeof notes.$inferInsert
