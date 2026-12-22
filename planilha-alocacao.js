import { CSVMatrix } from 'https://cdn.jsdelivr.net/npm/csvmatrix@0.1.3/csvmatrix.js';

const SPREADSHEET_ID = '10kUHJNiyvzLC20LcIwiTdkDXkbAEy9mPUvr8gzwo688';

export async function fetch_alocacao(periodo) {
    const url = `https://docs.google.com/spreadsheets/d/${SPREADSHEET_ID}/export?format=csv&sheet=${encodeURIComponent(periodo)}`;
    let response;
    let alocacao_final = null;
    try {
        response = await fetch(url);
        if (response.ok) {
            let csvText = (await response.text()).trim();
            let alocacao = new CSVMatrix(csvText, {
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
            alocacao_final = new CSVMatrix(csv, {
                header: true,
                delim: ',',
                keys: [0, 6],
            });
        }
    } catch (err) {
        console.error('Error:', err);
    }
    return alocacao_final;
}
