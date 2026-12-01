type Row = Record<string, unknown>;

const humanize = (key: string) => key.replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase());

// jspdf and xlsx are heavy. Importing them inside the handlers keeps them out of the
// initial bundle — they are only fetched when the user actually clicks export.
export async function exportToPdf(rows: Row[], title: string, filename: string) {
    if (rows.length === 0) throw new Error('No hay datos para exportar');

    const [{ default: jsPDF }, { default: autoTable }] = await Promise.all([
        import('jspdf'),
        import('jspdf-autotable'),
    ]);

    const doc = new jsPDF({ orientation: 'landscape' });
    const headers = Object.keys(rows[0]);

    doc.setFontSize(16);
    doc.text(title, 14, 16);
    doc.setFontSize(9);
    doc.setTextColor(120);
    doc.text(`Generado el ${new Date().toLocaleString('es-EC')} · StockFlow`, 14, 22);

    autoTable(doc, {
        startY: 28,
        head: [headers.map(humanize)],
        body: rows.map((row) => headers.map((h) => String(row[h] ?? ''))),
        styles: { fontSize: 8, cellPadding: 2.5 },
        headStyles: { fillColor: [2, 64, 199], textColor: 255, fontStyle: 'bold' },
        alternateRowStyles: { fillColor: [245, 248, 255] },
    });

    doc.save(`${filename}.pdf`);
}

export async function exportToExcel(rows: Row[], sheetName: string, filename: string) {
    if (rows.length === 0) throw new Error('No hay datos para exportar');

    const XLSX = await import('xlsx');
    const worksheet = XLSX.utils.json_to_sheet(rows);

    const headers = Object.keys(rows[0]);
    worksheet['!cols'] = headers.map((h) => ({
        wch: Math.min(40, Math.max(h.length + 2, ...rows.map((r) => String(r[h] ?? '').length + 2))),
    }));

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, sheetName.slice(0, 31));
    XLSX.writeFile(workbook, `${filename}.xlsx`);
}
