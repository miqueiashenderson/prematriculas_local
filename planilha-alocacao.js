import { CSVMatrix } from 'https://cdn.jsdelivr.net/npm/csvmatrix@0.1.3/csvmatrix.js';

const SPREADSHEET_ID = '10kUHJNiyvzLC20LcIwiTdkDXkbAEy9mPUvr8gzwo688';

function parse_csv_line(line) {
    let resultado = [];
    let atual = '';
    let dentro_aspas = false;
    let i = 0;
    while (i < line.length) {
        let ch = line[i];
        if (ch === '"') {
            if (dentro_aspas && line[i + 1] === '"') {
                atual = atual + '"';
                i = i + 1;
            } else {
                dentro_aspas = !dentro_aspas;
            }
        } else {
            if (ch === ',' && !dentro_aspas) {
                resultado.push(atual);
                atual = '';
            } else {
                atual = atual + ch;
            }
        }
        i = i + 1;
    }
    resultado.push(atual);
    return resultado;
}

function parse_csv(texto) {
    let linhas = texto.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n');
    let rows = [];
    let i = 0;
    while (i < linhas.length) {
        let linha = linhas[i];
        if (linha.trim() !== '') {
            rows.push(parse_csv_line(linha));
        }
        i = i + 1;
    }
    return rows;
}

function rows_para_csv(rows) {
    let resultado = '';
    let i = 0;
    while (i < rows.length) {
        let row = rows[i];
        let linha = row.map(v => {
            let valor = String(v ?? '');
            let precisa_aspas = valor.includes(',') || valor.includes('"') || valor.includes('\n');
            let saida = valor;
            if (precisa_aspas) {
                saida = `"${valor.replace(/"/g, '""')}"`;
            }
            return saida;
        }).join(',');
        if (i > 0) {
            resultado = resultado + '\n';
        }
        resultado = resultado + linha;
        i = i + 1;
    }
    return resultado;
}

export async function fetch_alocacao(periodo) {
    const url = `https://docs.google.com/spreadsheets/d/${SPREADSHEET_ID}/gviz/tq?tqx=out:csv&headers=1&sheet=${encodeURIComponent(periodo)}`;
    let response;
    let alocacao_final = null;
    try {
        response = await fetch(url);
        if (response.ok) {
            let csvText = await response.text();
            let rows = parse_csv(csvText);
            if (rows.length > 0) {
                const header = rows[0];
                const dataRows = rows.slice(1);
                const raw_csv = rows_para_csv([header, ...dataRows]);
                let alocacao = new CSVMatrix(raw_csv, {
                    header: true,
                    delim: ',',
                });

                let defaults = (row) => {
                    let codigo = row.codigo || row.código || "—";
                    let sigla = row.sigla || "—";
                    let prof = row.prof || row.professor || "—";
                    let local = row.local || row.sala || "—";
                    let periodo_val = row.periodo || row.período || "E";
                    let aulas = row.aulas || "X18";
                    let nturma = row.nturma || row.turma || "—";
                    return [codigo, sigla, prof, local, periodo_val, aulas, nturma];
                };

                const fixed_headers = ["codigo", "sigla", "prof", "local", "periodo", "aulas", "nturma"];
                const csv = rows_para_csv([fixed_headers, ...alocacao.array.map(defaults)]);
                alocacao_final = new CSVMatrix(csv, {
                    header: true,
                    delim: ',',
                    keys: [0, 6],
                });
            }
        }
    } catch (err) {
        console.error('Error:', err);
    }
    return alocacao_final;
}
