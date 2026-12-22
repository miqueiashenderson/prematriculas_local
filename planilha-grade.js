import { CSVMatrix } from 'https://cdn.jsdelivr.net/npm/csvmatrix@0.1.3/csvmatrix.js';

const GRADE_SPREADSHEET_ID = '1eMhue4891tuD8pUGYlB2fWpWXDtbGE2IEyNEgy28pHM';

export async function fetch_grade(curriculo) {
    const url = `https://docs.google.com/spreadsheets/d/${GRADE_SPREADSHEET_ID}/export?format=csv&sheet=grade${curriculo}`;
    let response;
    let grade = null;
    try {
        response = await fetch(url);
        if (response.ok) {
            let csvText = (await response.text()).trim();
            let rows = csvText.split('\n').map(row => row.split(','));
            const header = rows[0];
            const ordemIdx = header.indexOf('ordem');
            let dataRows = rows.slice(1);
            if (ordemIdx >= 0) {
                dataRows.sort((a, b) => parseInt(a[ordemIdx], 10) - parseInt(b[ordemIdx], 10));
            }
            const raw_csv = [header, ...dataRows].map(row => row.join(',')).join('\n').trim();
            grade = new CSVMatrix(raw_csv, {
                header: true,
                delim: ',',
                keys: [0],
            });
        }
    } catch (err) {
        console.error('Error:', err);
        alert("ERRO FATAL: grade curricular não disponível");
    }
    return grade;
}
