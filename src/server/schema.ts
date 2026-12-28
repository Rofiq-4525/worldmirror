import {pgTable,uuid,text,date,integer,primaryKey,jsonb,timestamp,unique} from 'drizzle-orm/pg-core'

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

// The migration owns check constraints, role grants and policies.
export const catalog=pgTable('wm_catalog',{
  id:text().primaryKey(),kind:text().notNull(),slot:integer().notNull(),content:jsonb().notNull()
},t=>[unique().on(t.kind,t.slot)])
const ownerId=()=>uuid().notNull().references(()=>profiles.id,{onDelete:'cascade'})
const created=()=>timestamp({withTimezone:true}).notNull().defaultNow()
export const memberActivity=pgTable('wm_activity',{
  owner_id:ownerId(),section:text().notNull(),payload:jsonb().notNull(),version:integer().notNull().default(1)
},t=>[primaryKey({columns:[t.owner_id,t.section]})])
export const memberCards=pgTable('wm_member_cards',{
  owner_id:ownerId().primaryKey(),nickname:text().notNull(),bio:text().notNull().default(''),
  interests:text().array().notNull().default([]),version:integer().notNull().default(1)
})
export const posts=pgTable('wm_posts',{
  id:uuid().primaryKey().defaultRandom(),owner_id:ownerId(),topic_id:text().notNull().references(()=>catalog.id),
  title:text().notNull().default(''),body:text().notNull(),created_at:created()
})
export const comments=pgTable('wm_comments',{
  id:uuid().primaryKey().defaultRandom(),owner_id:ownerId(),
  post_id:uuid().references(()=>posts.id,{onDelete:'cascade'}),seed_id:text().references(()=>catalog.id),
  body:text().notNull(),created_at:created()
})
