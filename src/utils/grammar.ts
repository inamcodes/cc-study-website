export type Grammar = { start: string; productions: { lhs: string; rhs: string[] }[]; nonterminals: string[]; terminals: string[] };
export const EPSILON = 'ε';
export function parseGrammar(source: string): Grammar {
  const productions: Grammar['productions'] = [];
  const lhsList: string[] = [];
  for (const [i, raw] of source.split(/\n/).entries()) {
    const line = raw.trim(); if (!line || line.startsWith('#')) continue;
    const match = line.match(/^([^\s→-]+)\s*(?:->|→)\s*(.+)$/);
    if (!match) throw new Error(`Line ${i + 1}: expected a production such as E -> E + T | T`);
    const lhs = match[1]; if (!lhsList.includes(lhs)) lhsList.push(lhs);
    for (const alt of match[2].split('|')) {
      const rhs = alt.trim() === EPSILON || alt.trim() === 'epsilon' || alt.trim() === '空' ? [] : alt.trim().match(/[A-Za-z_][A-Za-z0-9_']*|\$|[^\s]/g) ?? [];
      productions.push({ lhs, rhs });
    }
  }
  if (!productions.length) throw new Error('Enter at least one production.');
  const nts = lhsList;
  const terms = [...new Set(productions.flatMap(p => p.rhs).filter(s => !nts.includes(s) && s !== EPSILON))];
  return { start: productions[0].lhs, productions, nonterminals: nts, terminals: [...terms, '$'] };
}
export type Sets = { first: Record<string, Set<string>>; follow: Record<string, Set<string>> };
export function firstFollow(g: Grammar): Sets {
  const first: Record<string, Set<string>> = Object.fromEntries(g.nonterminals.map(n => [n, new Set<string>()]));
  for (const t of g.terminals) first[t] = new Set([t]);
  first[EPSILON] = new Set([EPSILON]);
  let changed = true;
  while (changed) { changed = false; for (const {lhs,rhs} of g.productions) {
    if (!rhs.length) { if (!first[lhs].has(EPSILON)) { first[lhs].add(EPSILON); changed = true; } continue; }
    let nullable = true;
    for (const sym of rhs) { const fs = first[sym] ?? new Set([sym]); for (const x of fs) if (x !== EPSILON && !first[lhs].has(x)) { first[lhs].add(x); changed = true; } if (!fs.has(EPSILON)) { nullable = false; break; } }
    if (nullable && !first[lhs].has(EPSILON)) { first[lhs].add(EPSILON); changed = true; }
  }}
  const follow: Record<string, Set<string>> = Object.fromEntries(g.nonterminals.map(n => [n, new Set<string>()])); follow[g.start].add('$');
  changed = true;
  while (changed) { changed = false; for (const {lhs,rhs} of g.productions) for (let i=0;i<rhs.length;i++) { const b=rhs[i]; if (!follow[b]) continue; const beta=rhs.slice(i+1); let nullable=true; for (const s of beta) { const fs=first[s] ?? new Set([s]); for(const x of fs) if(x!==EPSILON&&!follow[b].has(x)){follow[b].add(x);changed=true;} if(!fs.has(EPSILON)){nullable=false;break;} } if(nullable) for(const x of follow[lhs]) if(!follow[b].has(x)){follow[b].add(x);changed=true;} }}
  return {first,follow};
}
export function firstOfSequence(seq:string[], sets:Sets, _g:Grammar):Set<string>{if(!seq.length)return new Set([EPSILON]);const out=new Set<string>();let nullable=true;for(const s of seq){const f=sets.first[s]??new Set([s]);for(const x of f)if(x!==EPSILON)out.add(x);if(!f.has(EPSILON)){nullable=false;break;}}if(nullable)out.add(EPSILON);return out;}
export function eliminateImmediateLeftRecursion(source:string):string { const g=parseGrammar(source), out:string[]=[]; for(const A of g.nonterminals){const ps=g.productions.filter(p=>p.lhs===A), rec=ps.filter(p=>p.rhs[0]===A), rest=ps.filter(p=>p.rhs[0]!==A);if(!rec.length){out.push(`${A} -> ${ps.map(p=>p.rhs.join(' ')||EPSILON).join(' | ')}`);continue;}if(!rest.length)throw new Error(`${A} has left recursion but no non-recursive alternative.`);const Apr=A+"'";out.push(`${A} -> ${rest.map(p=>(p.rhs.length?p.rhs.join(' ')+' ':'')+Apr).join(' | ')}`);out.push(`${Apr} -> ${rec.map(p=>[...p.rhs.slice(1),Apr].join(' ')).join(' | ')} | ${EPSILON}`);}return out.join('\n'); }
export function leftFactor(source:string):string { const g=parseGrammar(source), rules=new Map(g.nonterminals.map(n=>[n,g.productions.filter(p=>p.lhs===n).map(p=>p.rhs)])); let serial=1; for(const A of [...g.nonterminals]){let alts=rules.get(A)!;while(true){let best:string[]=[];for(let i=0;i<alts.length;i++)for(let j=i+1;j<alts.length;j++){const x=alts[i],y=alts[j];let k=0;while(k<x.length&&k<y.length&&x[k]===y[k])k++;if(k>best.length)best=x.slice(0,k);}if(!best.length)break;const B=A+'_'+serial++, selected=alts.filter(x=>best.every((v,i)=>x[i]===v)), rest=alts.filter(x=>!selected.includes(x));alts=[...rest,[...best,B]];rules.set(A,alts);rules.set(B,selected.map(x=>x.slice(best.length)));} }return [...rules].map(([n,a])=>`${n} -> ${a.map(x=>x.join(' ')||EPSILON).join(' | ')}`).join('\n'); }
