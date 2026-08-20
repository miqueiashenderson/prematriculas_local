import { CSVMatrix } from 'https://cdn.jsdelivr.net/npm/csvmatrix@0.1.3/csvmatrix.js';

const SPREADSHEET_ID = '10kUHJNiyvzLC20LcIwiTdkDXkbAEy9mPUvr8gzwo688';
const API_KEY = 'AIzaSyCICnO-rogG6gKCmzR4ZxDfaz8YVsXZta8';

export async function fetch_alocacao(periodo) {
    const range = `${periodo}!A:Z`;
    const url = `https://sheets.googleapis.com/v4/spreadsheets/${SPREADSHEET_ID}/values/${range}?key=${API_KEY}`;
    let response;
    try {
        response = await fetch(url);
    } catch (err) {
      console.error('Error:', err);
      return null;
    }

    let data = await response.json();
    if (!data.values) return null;
    const raw_csv = data.values.map(row => row.join(',')).join('\n');
    let alocacao = new CSVMatrix(raw_csv, {
        header: true,
        delim: ',',
    });

    let defaults = (row) => {
        let codigo = row.codigo || row.código || "—";
        let sigla = row.sigla || "—";
        let prof = row.prof || row.professor || "—";
        let local = row.local || row.sala || "—";
        let periodo = row.periodo || row.período || "E";
        let aulas = row.aulas || "X18";
        let nturma = row.nturma || row.turma || "—";
        return [codigo, sigla, prof, local, periodo, aulas, nturma];
    };

    const fixed_headers = ["codigo", "sigla", "prof", "local", "periodo", "aulas", "nturma"];
    const csv = [fixed_headers, ...alocacao.array.map(defaults)].map(row => row.join(',')).join('\n');
    let alocacao_final = new CSVMatrix(csv, {
        header: true,
        delim: ',',
        keys: [0, 6],
    });
    return alocacao_final;
}
