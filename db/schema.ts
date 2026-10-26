import {sqliteTable,text,integer,index,uniqueIndex} from 'drizzle-orm/sqlite-core';
export const racers=sqliteTable('racers',{
 id:text('id').primaryKey(),secret:text('secret').notNull(),name:text('name').notNull(),speed:integer('speed'),room:text('room'),lastPassage:text('last_passage'),seen:integer('seen').notNull(),joined:integer('joined').notNull(),lastRequest:integer('last_request').notNull().default(0)
},t=>[index('racers_room').on(t.room)]);
export const rooms=sqliteTable('race_rooms',{
 id:text('id').primaryKey(),created:integer('created').notNull(),start:integer('start'),passage:text('passage').notNull(),inviteCode:text('invite_code'),host:text('host'),solo:integer('solo').notNull().default(0)
},t=>[index('rooms_start_created').on(t.start,t.created),uniqueIndex('rooms_invite_code').on(t.inviteCode)]);
export const entries=sqliteTable('race_entries',{
 id:text('id').primaryKey(),room:text('room').notNull(),racer:text('racer').notNull(),name:text('name').notNull(),position:integer('position').notNull().default(0),attempts:integer('attempts').notNull().default(0),mistake:integer('mistake').notNull().default(0),sequence:integer('sequence').notNull().default(0),updated:integer('updated').notNull(),finished:integer('finished'),left:integer('left_at')
},t=>[index('entries_room').on(t.room)]);
export const limits=sqliteTable('race_limits',{id:text('id').primaryKey(),count:integer('count').notNull(),expires:integer('expires').notNull()});
