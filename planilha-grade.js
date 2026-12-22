import { CSVMatrix } from 'https://cdn.jsdelivr.net/npm/csvmatrix@0.1.3/csvmatrix.js';

const GRADE_SPREADSHEET_ID = '1eMhue4891tuD8pUGYlB2fWpWXDtbGE2IEyNEgy28pHM';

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

export async function fetch_grade(curriculo) {
    const url = `https://docs.google.com/spreadsheets/d/${GRADE_SPREADSHEET_ID}/gviz/tq?tqx=out:csv&headers=1&sheet=grade${curriculo}`;
    let response;
    let grade = null;
    try {
        response = await fetch(url);
        if (response.ok) {
            let csvText = await response.text();
            let rows = parse_csv(csvText);
            if (rows.length > 0) {
                const header = rows[0];
                const ordemIdx = header.indexOf('ordem');
                let dataRows = rows.slice(1);
                if (ordemIdx >= 0) {
                    dataRows.sort((a, b) => parseInt(a[ordemIdx], 10) - parseInt(b[ordemIdx], 10));
                }
                const raw_csv = [header, ...dataRows].map(row => row.map(v => {
                    let valor = String(v ?? '');
                    let precisa_aspas = valor.includes(',') || valor.includes('"') || valor.includes('\n');
                    let saida = valor;
                    if (precisa_aspas) {
                        saida = `"${valor.replace(/"/g, '""')}"`;
                    }
                    return saida;
                }).join(',')).join('\n').trim();
                grade = new CSVMatrix(raw_csv, {
                    header: true,
                    delim: ',',
                    keys: [0],
                });
            }
        }
    } catch (err) {
        console.error('Error:', err);
        alert("ERRO FATAL: grade curricular não disponível");
    }
    return grade;
}
