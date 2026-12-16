/** Whole Rupiah as the prototype writes it: Rp45.000. */
export const rp = (n: number): string => 'Rp' + String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.')
