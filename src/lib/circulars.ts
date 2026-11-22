import type { Tables } from '@/integrations/supabase/types';
export type Circular = Tables<'announcements'> & { ref: string; year: number; kind: string };
/** Reference numbers are derived from publication order within each year (oldest = 01). */
export function toCirculars(items: Tables<'announcements'>[]): Circular[] {
  const sorted = [...items].sort((a, b) => a.created_at.localeCompare(b.created_at));
  const counters: Record<number, number> = {};
  const out = sorted.map(n => {
    const year = new Date(n.created_at).getFullYear();
    counters[year] = (counters[year] ?? 0) + 1;
    return { ...n, year, ref: `TASSA/SEC/CIR/${year}/${String(counters[year]).padStart(2, '0')}`, kind: n.priority === 'high' ? 'Directive' : 'General circular' };
  });
  return out.reverse();
}
