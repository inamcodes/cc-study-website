import {describe,it,expect} from 'vitest';
import {firstFollow,eliminateImmediateLeftRecursion,leftFactor,parseGrammar} from './grammar';
import {buildMachine,ll1Table,ll1Trace,parseTrace} from './parsing';
import {dagNodes,generateTac,parseExpression} from './expression';

describe('grammar analysis',()=>{
 it('computes FIRST and FOLLOW through nullable symbols',()=>{const g=parseGrammar('S -> A b\nA -> a | ε');const sets=firstFollow(g);expect([...sets.first.A].sort()).toEqual(['a','ε']);expect([...sets.follow.A]).toEqual(['b']);expect([...sets.follow.S]).toEqual(['$']);});
 it('rejects malformed productions clearly',()=>expect(()=>parseGrammar('S a')).toThrow(/expected a production/));
 it('removes immediate left recursion and factors prefixes',()=>{expect(eliminateImmediateLeftRecursion('E -> E + T | T')).toContain("E' -> + T E' | ε");expect(leftFactor('A -> a b | a c')).toContain('A_1');});
});
describe('parsing table construction',()=>{
 const ll="E -> T E'\nE' -> + T E' | ε\nT -> id";
 it('builds a conflict-free LL(1) table and accepts a valid string',()=>{expect(ll1Table(ll).conflicts).toEqual([]);expect(ll1Trace(ll,'id + id').at(-1)?.action).toBe('Accept');});
 it('builds LR(0), SLR, canonical LR(1), and LALR collections',()=>{const g='S -> C C\nC -> c C | d';const lr0=buildMachine(g,'LR(0)'),slr=buildMachine(g,'SLR(1)'),clr=buildMachine(g,'CLR(1)'),lalr=buildMachine(g,'LALR(1)');expect(lr0.states.length).toBe(7);expect(slr.conflicts).toEqual([]);expect(clr.conflicts).toEqual([]);expect(lalr.conflicts).toEqual([]);expect(lalr.states.length).toBeLessThanOrEqual(clr.states.length);});
 it('parses a valid LR input using shift/reduce trace',()=>{const m=buildMachine('S -> C C\nC -> c C | d','SLR(1)');expect(parseTrace(m,'c d d').at(-1)?.action).toBe('Accept');});
 it('reports LR(0) conflicts for the expression grammar',()=>{const m=buildMachine('E -> E + T | T\nT -> T * F | F\nF -> ( E ) | id','LR(0)');expect(m.conflicts.length).toBeGreaterThan(0);});
});
describe('expression representations',()=>{
 it('respects precedence and emits TAC',()=>{const ast=parseExpression('a + b * c');const out=generateTac(ast);expect(out.code.map(x=>x.op)).toEqual(['*','+']);expect(out.result).toBe('t2');});
 it('shares common subexpressions in a DAG',()=>{const d=dagNodes(parseExpression('b * c + b * c'));expect(d.filter(x=>x.shared).length).toBeGreaterThan(0);});
 it('rejects malformed expressions',()=>expect(()=>parseExpression('a + * b')).toThrow());
});
