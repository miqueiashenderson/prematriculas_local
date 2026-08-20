import { CSVMatrix } from 'https://cdn.jsdelivr.net/npm/csvmatrix@0.1.3/csvmatrix.js';

const GRADE_SPREADSHEET_ID = '1eMhue4891tuD8pUGYlB2fWpWXDtbGE2IEyNEgy28pHM';
const API_KEY = 'AIzaSyCICnO-rogG6gKCmzR4ZxDfaz8YVsXZta8';

export async function fetch_grade(curriculo) {
    const range = `grade${curriculo}!A:Z`;
    const url = `https://sheets.googleapis.com/v4/spreadsheets/${GRADE_SPREADSHEET_ID}/values/${range}?key=${API_KEY}`;
    let response;
    try {
        response = await fetch(url);
        if (response.status == "400") {
            return null;
        }
    } catch (err) {
        console.error('Error:', err);
        alert("ERRO FATAL: grade curricular não disponível");
        return;
    }

    let data = await response.json();
    const ordemIdx = data.values[0].indexOf('ordem');
    const sortedRows = data.values.slice(1).sort(
        (a, b) => parseInt(a[ordemIdx], 10) - parseInt(b[ordemIdx], 10)
    );
    const raw_csv = [data.values[0], ...sortedRows].map(row => row.join(',')).join('\n').trim();
    let grade = new CSVMatrix(raw_csv, {
        header: true,
        delim: ',',
        keys: [0],
    });
    return grade;
}
