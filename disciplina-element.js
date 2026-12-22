import { Status, statusValues, esta_na_oferta } from './cgcc-dados.js';
import { ESTE_PERIODO, PROX_PERIODO } from './cgcc-dados.js';
import { _assert } from './utils.js';

const CICLO_STATUS = {
    'PERIODO_PASSADO': [Status.APROVADO],
    'PERIODO_CORRENTE': [Status.EM_CURSO, Status.APROVADO, Status.PENDENTE],
    'PERIODO_FUTURO': [Status.PENDENTE, Status.PLANEJADA]
};

class DisciplinaGradeElement extends HTMLElement {

    constructor() {
        super();
        this.codigo = '';
        this.nome = '';
        this.model = {
            codigo: '',
            nome: '',
            obs: '',
            periodo: '',
            tipo: '',
            status: Status.PENDENTE,
            equivalente: false,
            classes: [],
        };
        this.pre = new Set();
        this.pos = new Set();
        this.$corrs = new Set();
        this.$grade = null;
    }

    connectedCallback() {
        _assert(this.model, "DisciplinaGradeElement conectado ao DOM sem model");
        this.$grade = this.closest("cgcc-grade");
        if (this.$grade === null) {
            throw new Error("DisciplinaGradeElement não descende de um GradeElement ");
            return;
        }
        this.innerHTML = `
            <style>
                cgcc-grade-disc {
                    padding: 0.8em;
                    border: 2px solid var(--cor-PENDENTE);
                    border-radius: 5px;
                    font-size: 8pt;
                    line-clamp: 2;
                    text-overflow: ellipsis;
                    color: lightgray;
                    user-select: none;
                }
                cgcc-grade-disc p { margin: 0; overflow: hidden; }
                cgcc-grade-disc.PENDENTE { background: white; border-color: var(--cor-PENDENTE); color: lightgray; }
                cgcc-grade-disc.PLANEJADA { background: var(--cor-PLANEJADA); border-color: black; color: black; }
                .MATRICULADA { position: relative; }
                .MATRICULADA::after { content: "*"; position: absolute; top: 0; right: 0; font-size: 14px; color: red; background-color: transparent; padding: 2px 4px; border-radius: 3px; z-index: 10; }
                cgcc-grade-disc.EM_CURSO { background: var(--cor-EM_CURSO); border-color: black; color: black; }
                cgcc-grade-disc.APROVADO { background: var(--cor-APROVADO); border-color: white; color: white; }
                cgcc-grade-disc.APROVADO.OPT_GERAL, cgcc-grade-disc.APROVADO.OPT_ESPECIFICA { background: #98AFC7; }
                cgcc-grade-disc:hover { transform: scale(1.12); z-index: 100; border: 2px black solid; color: black; box-shadow: 0px 0px 5px 0px rgba(0,0,0,0.75); }
                cgcc-grade-disc.pre, cgcc-grade-disc.pos { transform: scale(1.06); border: 3px darkred solid; filter: brightness(110%); color: black; }
                cgcc-grade-disc.pos { transform: scale(1.06); filter: brightness(110%); color: black; border: 3px darkgreen solid; }
                cgcc-grade-disc { display: grid; grid-template-rows: 1fr auto; }
                disc-rodape { display: flex; justify-content: space-between; font-size: 85%; filter: brightness(110%); gap: 4px; }
                .disc-periodo { font-weight: 700; font-size: 110%; }
                .periodo-select { width: auto; max-width: 100%; font-size: 10px; padding: 1px 2px; border: 1px solid #999; border-radius: 4px; background: rgba(255,255,255,0.8); color: #222; }
                .APROVADO.OPTATIVA, .APROVADO.OPTATIVA_GERAL { background-color: #a0b0c0 !important; }
                .APROVADO.OPTATIVA_ESPECIFICA { background-color: #a0c0a0 !important; }
                cgcc-grade-disc.dis-PLANEJADA { background: color-mix(in srgb, var(--cor-PLANEJADA), white 60%); border-color: black; color: black; }
                cgcc-grade-disc.EQUIVALENTE { border: 2px dashed black; }
                cgcc-grade-disc.PENDENTE.dis-NA_OFERTA, cgcc-grade-disc.PENDENTE.NA_OFERTA { border-color: #444; }
            </style>
            <cgcc-grade-disc-nome>${this.nome}</cgcc-grade-disc-nome>
            <disc-rodape></disc-rodape>
        `;

        this.$nome = this.querySelector("cgcc-grade-disc-nome");
        this.$rodape = this.querySelector("disc-rodape");

        this.update_model({ codigo: this.codigo, nome: this.nome });

        this.model.saved_status = this.model.saved_status || this.model.status;
        if (this.model.saved_status === Status.EM_CURSO) {
            this.model.classes.push("A_CONFIRMAR");
        }
        if (this.model.eh_equivalente) {
            this.model.classes.push("EQUIVALENTE");
        }

        this.update();

        this._clickTimeout = null;
        this.addEventListener("status-change", (ev) => {
            let new_status = ev.detail.new_status;
            let old_status = ev.detail.old_status;
            this.classList.add(new_status);
            this.classList.remove(old_status);
            this.model.status = new_status;
        });
        this.addEventListener("click", (ev) => {
            let clicou_select = ev.target && ev.target.closest && ev.target.closest('.periodo-select');
            if (!clicou_select) {
                if (this._clickTimeout) {
                    clearTimeout(this._clickTimeout);
                    this._clickTimeout = null;
                }
                this._clickTimeout = setTimeout(() => {
                    let tentou_marcar_sem_pre = this.tentou_marcar_sem_prereqs();
                    if (tentou_marcar_sem_pre) {
                        let pulou = this.pular_bloqueio_para_pendente();
                        if (!pulou) {
                            this.$grade.piscar_prereqs_faltantes(this);
                        }
                    } else {
                        if (this.model.disabled) {
                            alert(this.model.obs || "Disciplina não disponível para planejamento.");
                        } else {
                            this.toggle_status();
                            this.update();
                        }
                    }
                }, 200);
            }
        });

        this.addEventListener("mouseover", () => {
            let pres = this.obter_pres_recursivos();
            let i = 0;
            while (i < pres.length) {
                pres[i].classList.add("pre");
                i = i + 1;
            }
            this.pos?.forEach($e => { $e.classList.add("pos"); });
        });

        this.addEventListener("mouseleave", () => {
            let pres = this.obter_pres_recursivos();
            let i = 0;
            while (i < pres.length) {
                pres[i].classList.remove("pre");
                i = i + 1;
            }
            this.pos?.forEach($e => { $e.classList.remove("pos"); });
        });
    }

    update_model(data) {
        Object.assign(this.model, data);
    }

    get_periodos_opcoes() {
        return [
            "2023.1", "2023.2",
            "2024.1", "2024.2",
            "2025.1", "2025.2",
            "2026.1", "2026.2",
            "2027.1", "2027.2"
        ];
    }

    update() {
        if (["OPTATIVA", "OPTATIVA_GERAL", "OPTATIVA_ESPECIFICA"].includes(this.model.tipo)) {
            this.$nome.innerHTML = `${this.model.nome}`;
            if (this.model.nome != this.nome) {
                this.$nome.innerHTML += `<br>(${this.nome})`;
            }
        } else {
            this.$nome.innerText = `${this.model.nome}`;
        }
        this.classList.add(this.model.status);
        if (this.model.tipo) {
            this.classList.add(this.model.tipo);
        }
        if (this.model.saved_status == "EM_CURSO") {
            this.classList.add("A_CONFIRMAR");
            this.classList.add("MATRICULADA");
        }
        if (this.model.status == "PLANEJADA") {
            this.model.periodo = this.model.periodo || this.$grade?.periodo || PROX_PERIODO;
        }
        let periodoTxt = this.model.periodo || "";
        let seletorPeriodo = "";
        if (this.model.status === Status.APROVADO || this.model.status === Status.PLANEJADA) {
            let opcoes = this.get_periodos_opcoes();
            let optionsHtml = `<option value="">semestre</option>`;
            let i = 0;
            while (i < opcoes.length) {
                let p = opcoes[i];
                let selected = this.model.periodo === p ? " selected" : "";
                optionsHtml += `<option value="${p}"${selected}>${p}</option>`;
                i = i + 1;
            }
            seletorPeriodo = `<select class="periodo-select">${optionsHtml}</select>`;
        }
        this.$rodape.innerHTML = `<div>${this.model.horas || ""}</div><div class="disc-periodo">${seletorPeriodo || periodoTxt}</div>`;

        let $select = this.$rodape.querySelector('.periodo-select');
        if ($select) {
            $select.addEventListener('click', (ev) => {
                ev.stopPropagation();
            });
            $select.addEventListener('change', (ev) => {
                this.model.periodo = ev.target.value;
            });
        }
        if (this.model.eh_equivalente) {
            this.classList.add("EQUIVALENTE");
        }
        if (esta_na_oferta && esta_na_oferta(this.model.codigo)) {
            this.classList.add("NA_OFERTA");
        }
        if (this.model.trilhas) {
            this.model.trilhas.forEach(trilha => {
                this.classList.add(`trilha-${trilha}`);
            });
        }
    }

    eh_slot_optativa() {
        return this.codigo.startsWith("0000");
    }

    set_status(new_status) {
        let old_status = this.model.status;
        this.model.status = new_status;
        const status_change = new CustomEvent("status-change", {
            bubbles: true,
            detail: {
                codigo: this.model.codigo,
                nome: this.model.nome,
                new_status: new_status,
                old_status: old_status,
            }
        });
        this.dispatchEvent(status_change);
    }

    ciclo_status() {
        let ciclo = [Status.PENDENTE, Status.APROVADO, Status.PLANEJADA];
        return ciclo;
    }

    proximo_status() {
        let ciclo = this.ciclo_status();
        let idx = ciclo.indexOf(this.model.status);
        let proximo = ciclo[0];
        if (idx >= 0) {
            proximo = ciclo[(idx + 1) % ciclo.length];
        }
        return proximo;
    }

    tentou_marcar_sem_prereqs() {
        let resultado = false;
        if (!this.model.codigo.startsWith('0000')) {
            let new_status = this.proximo_status();
            let exige_pre = new_status === Status.PLANEJADA || new_status === Status.APROVADO;
            resultado = exige_pre && this.$grade && !this.$grade.prereqs_satisfeitos(this);
        }
        return resultado;
    }

    pular_bloqueio_para_pendente() {
        let resultado = false;
        let ciclo = this.ciclo_status();
        let idx = ciclo.indexOf(this.model.status);
        if (idx >= 0) {
            let seguinte = ciclo[(idx + 2) % ciclo.length];
            let bloqueado = this.tentou_marcar_sem_prereqs();
            if (bloqueado && seguinte === Status.PENDENTE && this.model.status !== Status.PENDENTE) {
                this.set_status(Status.PENDENTE);
                this.update();
                resultado = true;
            }
        }
        return resultado;
    }

    toggle_status() {
        if (this.model.codigo.startsWith('0000')) {
            alert("Para planejar optativas, escolha no quadro de optativas abaixo.");
        } else {
            let new_status = this.proximo_status();
            if (new_status === Status.APROVADO) {
                this.model.periodo = ESTE_PERIODO;
            }
            if (new_status === Status.PLANEJADA) {
                this.model.periodo = PROX_PERIODO;
            }
            if (new_status === Status.PENDENTE) {
                this.model.periodo = "";
            }
            this.set_status(new_status);
        }
    }

    obter_pres_recursivos() {
        let resultado = [];
        let visitados = new Set();
        let pilha = Array.from(this.pre || []);
        let indice = 0;
        while (indice < pilha.length) {
            let $pre = pilha[indice];
            let codigo = $pre.model?.codigo;
            if (codigo && !visitados.has(codigo)) {
                visitados.add(codigo);
                resultado.push($pre);
                let proximos = Array.from($pre.pre || []);
                let j = 0;
                while (j < proximos.length) {
                    pilha.push(proximos[j]);
                    j = j + 1;
                }
            }
            indice = indice + 1;
        }
        return resultado;
    }

    has_changed() {
        return this.model.saved_status != this.model.status;
    }

}

customElements.define('cgcc-grade-disc', DisciplinaGradeElement);
