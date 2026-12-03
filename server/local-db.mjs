import {DatabaseSync} from 'node:sqlite';
export class LocalD1{
 constructor(filename=':memory:'){this.sqlite=new DatabaseSync(filename);this.sqlite.exec('PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL;')}
 prepare(sql){const database=this;return{values:[],bind(...values){this.values=values.map(v=>v instanceof ArrayBuffer?new Uint8Array(v):v);return this},async all(){return{results:database.sqlite.prepare(sql).all(...this.values)}},async first(){return database.sqlite.prepare(sql).get(...this.values)||null},async run(){const r=database.sqlite.prepare(sql).run(...this.values);return{success:true,meta:{changes:Number(r.changes)}}},sql}}
 async batch(statements){this.sqlite.exec('BEGIN IMMEDIATE');try{const results=[];for(const statement of statements)results.push(await statement.run());this.sqlite.exec('COMMIT');return results}catch(e){this.sqlite.exec('ROLLBACK');throw e}}
 async exec(sql){this.sqlite.exec(sql)}close(){this.sqlite.close()}
}
