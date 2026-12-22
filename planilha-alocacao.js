import { CSVMatrix } from 'https://cdn.jsdelivr.net/npm/csvmatrix@0.1.3/csvmatrix.js';

const SPREADSHEET_ID = '10kUHJNiyvzLC20LcIwiTdkDXkbAEy9mPUvr8gzwo688';

function fetch_gviz_table(sheet) {
    return new Promise((resolve, reject) => {
        const cbName = '_gviz_cb_' + Math.random().toString(36).slice(2);
        const script = document.createElement('script');
        const cleanup = () => {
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
        const base = `https://docs.google.com/spreadsheets/d/${SPREADSHEET_ID}/gviz/tq`;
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
    let alocacao_final = null;
    try {
        const table = await fetch_gviz_table(periodo);
        let rows = table_para_rows(table);
        if (rows.length > 0) {
            const raw_csv = rows_para_csv(rows);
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
    } catch (err) {
        console.error('Error:', err);
    }
    return alocacao_final;
}
