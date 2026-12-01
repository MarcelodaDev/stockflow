import { format, parseISO, isValid } from 'date-fns';
import { es } from 'date-fns/locale';

function toDate(value: string | Date | null | undefined): Date | null {
    if (!value) return null;
    const d = value instanceof Date ? value : parseISO(value.replace(' ', 'T'));
    return isValid(d) ? d : null;
}

export function formatDate(value: string | Date | null | undefined, fallback = '—') {
    const d = toDate(value);
    return d ? format(d, "d 'de' MMM, yyyy", { locale: es }) : fallback;
}

export function formatDateTime(value: string | Date | null | undefined, fallback = '—') {
    const d = toDate(value);
    return d ? format(d, "d MMM yyyy, HH:mm", { locale: es }) : fallback;
}

export function formatShortDate(value: string | Date | null | undefined, fallback = '—') {
    const d = toDate(value);
    return d ? format(d, 'dd/MM/yy', { locale: es }) : fallback;
}

// Timeline buckets are either YYYY-MM-DD or YYYY-MM depending on the selected range.
export function formatBucket(bucket: string) {
    const d = toDate(bucket.length === 7 ? `${bucket}-01` : bucket);
    if (!d) return bucket;
    return bucket.length === 7 ? format(d, 'MMM yy', { locale: es }) : format(d, 'd MMM', { locale: es });
}

export const todayIso = () => new Date().toISOString().split('T')[0];

export function isoDaysAgo(days: number) {
    const d = new Date();
    d.setDate(d.getDate() - days);
    return d.toISOString().split('T')[0];
}
