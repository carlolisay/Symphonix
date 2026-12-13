export const schema='CREATE TABLE IF NOT EXISTS studio_v1 (k TEXT PRIMARY KEY NOT NULL, v TEXT NOT NULL)'
export const query='SELECT k,v FROM studio_v1'
export function commands(batch:[string,string|null][]){
 return batch.map(([k,v])=>v===null?{statement:'DELETE FROM studio_v1 WHERE k=?',values:[k]}:{statement:'INSERT OR REPLACE INTO studio_v1(k,v) VALUES(?,?)',values:[k,v]})
}
