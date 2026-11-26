export function strukturKopie(wert){ return typeof structuredClone==='function' ? structuredClone(wert) : JSON.parse(JSON.stringify(wert)); }
