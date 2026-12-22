window.addEventListener('error', (e) => {
    let el = document.getElementById('immediate-loading');
    if (el) {
        let msg = (e.message || e.error || '');
        let stack = (e.error && e.error.stack) ? e.error.stack : '';
        el.textContent = 'Erro: ' + msg + '\n' + stack;
        el.classList.remove('hidden');
        el.style.whiteSpace = 'pre-wrap';
        el.style.fontSize = '12px';
        el.style.padding = '20px';
        el.style.alignItems = 'flex-start';
    }
});
window.addEventListener('unhandledrejection', (e) => {
    let el = document.getElementById('immediate-loading');
    if (el) {
        el.textContent = 'Erro: ' + ((e.reason && e.reason.message) ? e.reason.message : e.reason);
        el.classList.remove('hidden');
    }
});

import { status_planeje, TOTAL_HORAS_EXIGIDO, ESTE_PERIODO, PROX_PERIODO, get_alocacao } from './cgcc-dados.js';
import './plano-matriculas.js';
import './grade.js';

get_alocacao();

let $body = document.body;
let $main = document.querySelector("main");
let $nome = document.querySelector("#nome");
let $matricula = document.querySelector("#matricula");
let $immediate_loading = document.querySelector("#immediate-loading");

function hide_loading() {
    if ($immediate_loading) {
        $immediate_loading.classList.add('hidden');
    }
}

document.querySelector("#logout-button").addEventListener("click", () => {
    alert("Modo local: sem logout");
});

function setup_help() {
    const help_template = document.getElementById("help-template");
    if (help_template) {
        $body.appendChild(help_template.content.cloneNode(true));
        let $help = document.getElementById("help-overlay");
        if ($help) {
            if (!localStorage.getItem("help-lido")) {
                $help.classList.toggle("visible");
            }
            $help.addEventListener("click", function() {
                $help.classList.remove("visible");
                localStorage.setItem("help-lido", "true");
            });
        }
    }
    document.addEventListener("keydown", function(event) {
        if (event.key === "h") {
            let $help = document.getElementById("help-overlay");
            if ($help) {
                $help.classList.toggle("visible");
                localStorage.setItem("help-lido", "true");
            }
        }
    });
}

function make_mock_historico() {
    return {
        nome: "Aluno(a) Teste (Modo Local)",
        matricula_do_estudante: "0000000",
        codigo_do_curriculo: 2023,
        situacao: "ATIVO",
        _migrou: false,
        historico_de_matriculas: []
    };
}

function make_mock_plano() {
    return { plano: [], eh_vazio: false };
}

const STORAGE_KEY = 'prematricula-estado';

function salvar_estado($grade) {
    let disciplinas = Array.from($grade.querySelectorAll('cgcc-grade-disc'))
        .filter($d => $d.model && $d.model.codigo && !String($d.model.codigo).startsWith('0000'))
        .filter($d => $d.model.status === 'APROVADO' || $d.model.status === 'PLANEJADA')
        .map($d => ({ codigo: $d.model.codigo, status: $d.model.status, periodo: $d.model.periodo || '' }));
    localStorage.setItem(STORAGE_KEY, JSON.stringify(disciplinas));
}

function restaurar_estado($grade) {
    let raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
        let lista = [];
        try {
            lista = JSON.parse(raw);
        } catch (e) {
            lista = [];
        }
        let i = 0;
        while (i < lista.length) {
            let item = lista[i];
            if (item && item.codigo) {
                let $disc = $grade.querySelector(`#d${item.codigo}`);
                if (!$disc && $grade.$opcionais) {
                    $disc = $grade.$opcionais.querySelector(`#opt${item.codigo}`);
                }
                if ($disc) {
                    $disc.model.status = item.status || 'PENDENTE';
                    $disc.model.periodo = item.periodo || '';
                    $disc.classList.remove('PENDENTE', 'APROVADO', 'PLANEJADA', 'EM_CURSO');
                    $disc.classList.add($disc.model.status);
                    $disc.update();
                }
            }
            i = i + 1;
        }
    }
}

async function render_main_view() {
  try {
    let historico = make_mock_historico();
    let matricula = historico.matricula_do_estudante;

    $nome.innerText = historico.nome;
    $matricula.innerText = historico.matricula_do_estudante;
    $main.innerHTML = `
        <div id="migrou" style="display:none"></div>
        <cgcc-grade ano="${historico.codigo_do_curriculo}"></cgcc-grade>
        <cgcc-plano-matriculas></cgcc-plano-matriculas>
    `;

    let $grade = $main.querySelector("cgcc-grade");
    window.g = $grade;

    let $plano_matriculas = $main.querySelector("cgcc-plano-matriculas");
    window.p = $plano_matriculas;

    let plano_object = make_mock_plano();

    $grade.historico = historico;
    $grade.plano = plano_object.plano;
    $grade.periodo = PROX_PERIODO;
    try {
        await $grade.promise_historico;
        restaurar_estado($grade);
        $grade.atualiza_status_opcionais();
        $grade.sincroniza_slots_optativas();
        $grade.filtra_opcionais();
        let plano_inicial = Array.from($grade.querySelectorAll('cgcc-grade-disc'))
            .filter($d => $d.model && $d.model.status === 'PLANEJADA' && !String($d.model.codigo).startsWith('0000'))
            .map($d => ({ codigo: $d.model.codigo, status: $d.model.status, periodo: $d.model.periodo || '', turma: '' }));
        $grade.plano = plano_inicial;
        window.saved_plano_object = JSON.parse(JSON.stringify(plano_object));
        $plano_matriculas.plano_object = { eh_vazio: false, matricula: matricula, plano: plano_inicial };

        $grade.addEventListener("status-change", (ev) => {
            let plano_filtrado = Array.from($grade.querySelectorAll('cgcc-grade-disc'))
                .filter($d => $d.model && $d.model.status === 'PLANEJADA' && !String($d.model.codigo).startsWith('0000'))
                .map($d => ({ codigo: $d.model.codigo, status: $d.model.status, periodo: $d.model.periodo || '', turma: '' }));
            $grade.plano = plano_filtrado;
            $plano_matriculas.plano_object = {
                eh_vazio: false,
                matricula: matricula,
                plano: plano_filtrado
            };
            salvar_estado($grade);
        });

        $grade.addEventListener("change", (ev) => {
            if (ev.target && ev.target.classList && ev.target.classList.contains('periodo-select')) {
                salvar_estado($grade);
            }
        });
    } finally {
        hide_loading();
    }
  } catch (e) {
    let el = document.getElementById('immediate-loading');
    if (el) {
      el.textContent = 'Erro: ' + (e.message || e) + '\n' + (e.stack || '');
      el.classList.remove('hidden');
      el.style.whiteSpace = 'pre-wrap';
      el.style.fontSize = '12px';
      el.style.padding = '20px';
      el.style.display = 'block';
    }
  }
}

setup_help();
render_main_view();
