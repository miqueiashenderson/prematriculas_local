import { CSVMatrix } from 'https://cdn.jsdelivr.net/npm/csvmatrix@0.1.3/csvmatrix.js';

const GRADE_SPREADSHEET_ID = '1eMhue4891tuD8pUGYlB2fWpWXDtbGE2IEyNEgy28pHM';

function fetch_gviz_table(sheet) {
    return new Promise((resolve, reject) => {
        const cbName = '_gviz_cb_' + Math.random().toString(36).slice(2);
        const script = document.createElement('script');
        let timer = null;
        const cleanup = () => {
            if (timer) {
                clearTimeout(timer);
            }
            delete window[cbName];
            script.remove();
        };
        window[cbName] = (resp) => {
            cleanup();
            if (resp && resp.status === 'ok' && resp.table) {
                resolve(resp.table);
            } else {
                reject(new Error('gviz response inválida'));
            }
        };
        script.onerror = () => {
            cleanup();
            reject(new Error('falha ao carregar gviz'));
        };
        timer = setTimeout(() => {
            cleanup();
            reject(new Error('timeout ao carregar gviz'));
        }, 10000);
        const base = `https://docs.google.com/spreadsheets/d/${GRADE_SPREADSHEET_ID}/gviz/tq`;
        const params = new URLSearchParams({
            sheet: sheet,
            headers: '1',
            tqx: `out:json;responseHandler:${cbName}`
        });
        script.src = `${base}?${params.toString()}`;
        document.head.appendChild(script);
    });
}

function table_para_rows(table) {
    let header = [];
    let i = 0;
    while (i < table.cols.length) {
        let label = table.cols[i].label;
        if (label === null || label === undefined) {
            label = '';
        }
        header.push(String(label));
        i = i + 1;
    }

    let rows = [header];
    let r = 0;
    while (r < table.rows.length) {
        let row = [];
        let c = 0;
        while (c < table.rows[r].c.length) {
            let cell = table.rows[r].c[c];
            let valor = '';
            if (cell && cell.v !== null && cell.v !== undefined) {
                valor = String(cell.v);
            }
            row.push(valor);
            c = c + 1;
        }
        rows.push(row);
        r = r + 1;
    }
    return rows;
}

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

async function obter_rows_grade(curriculo) {
    let rows = null;
    try {
        const table = await fetch_gviz_table(`grade${curriculo}`);
        rows = table_para_rows(table);
    } catch (e1) {
        const url = `https://docs.google.com/spreadsheets/d/${GRADE_SPREADSHEET_ID}/gviz/tq?tqx=out:csv&headers=1&sheet=grade${curriculo}`;
        const proxyUrl = `https://api.allorigins.win/raw?url=${encodeURIComponent(url)}`;
        const response = await fetch(proxyUrl);
        if (response.ok) {
            const csvText = await response.text();
            rows = parse_csv(csvText);
        } else {
            throw e1;
        }
    }
    return rows;
}

export async function fetch_grade(curriculo) {
    let grade = null;
    try {
        let rows = await obter_rows_grade(curriculo);
        if (rows && rows.length > 0) {
            const header = rows[0];
            const ordemIdx = header.indexOf('ordem');
            let dataRows = rows.slice(1);
            if (ordemIdx >= 0) {
                dataRows.sort((a, b) => parseInt(a[ordemIdx], 10) - parseInt(b[ordemIdx], 10));
            }
            const raw_csv = rows_para_csv([header, ...dataRows]).trim();
            grade = new CSVMatrix(raw_csv, {
                header: true,
                delim: ',',
                keys: [0],
            });
        }
    } catch (err) {
        console.error('Error:', err);
        alert("ERRO FATAL: grade curricular não disponível: " + (err && err.message ? err.message : err));
    }
    return grade;
}
