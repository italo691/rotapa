function parseDay(day: string): Date {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) throw new Error("Data inválida.");
  const date = new Date(`${day}T12:00:00Z`);
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0,10) !== day) throw new Error("Data inválida.");
  return date;
}
export function addDays(day:string, amount:number):string {
  const date = parseDay(day);
  date.setUTCDate(date.getUTCDate()+amount);
  return date.toISOString().slice(0,10);
}
export function weekStart(day:string):string {
  const date = parseDay(day);
  return addDays(day,-((date.getUTCDay()+6)%7));
}
export function weekDays(day:string):string[] {
  const first=weekStart(day);
  return Array.from({length:7},(_,index)=>addDays(first,index));
}
