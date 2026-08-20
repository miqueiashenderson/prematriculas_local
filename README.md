# Pré-Matrícula CC UFCG (Modo Local)

Visualização offline da grade curricular do curso de Ciência da Computação UFCG (PPC 2023), baseada no site [cgcc.ufcg.edu.br/pre-matricula](https://cgcc.ufcg.edu.br/pre-matricula/).

## Como rodar

```bash
python3 -m http.server 8080
```

Acesse http://localhost:8080 no navegador.

Ou com Node.js:

```bash
npx serve -l 8080
```

## Como usar

1. **Marcar disciplinas pagas**: navegue pelo período desejado (tabs2023.1 até 2026.2) e clique nas disciplinas para alternar o status:
   - branco = pendente
   - cinza = aprovado/pago
   - azul = planejado para matrícula

2. **Planejar matrícula 2026.2**: marque disciplinas como **azul (planejado)** na aba2026.2. Elas aparecem na tabela "Plano de matrícula" embaixo do fluxograma.

3. **Filtrar optativas**: use os botões "Habilitadas pra você" / "Todas" na seção de optativas.

4. **Ajuda**: tecle `h` para abrir/fechar o overlay de ajuda.

## O que funciona offline

- Fluxograma visual com todas as disciplinas obrigatórias e optativas
- Pré-requisitos e co-requisitos destacados no hover
- Seleção de status (pendente/aprovado/planejado)
- Tabs de períodos (2023.1 a2026.2)

## O que depende de internet

- **Grade curricular**: carregada do Google Sheets (mesma API do site original)
- **Oferta de turmas**: carregada do Google Sheets

## Arquivos

| Arquivo | Função |
|---|---|
| `index.html` | Página principal |
| `app-local.js` | Entrada local (sem login) |
| `cgcc-dados.js` | Constantes, equivalências entre grades |
| `grade.js` | Web component do fluxograma |
| `disciplina-element.js` | Web component de cada disciplina |
| `plano-matriculas.js` | Tabela do plano de matrícula |
| `planilha-grade.js` | Busca grade do Google Sheets |
| `planilha-alocacao.js` | Busca oferta/turmas |
| `turma-store.js` | Gerenciamento de turmas |
| `utils.js` | Funções utilitárias |
| `api.js` | API (stub local) |
| `estilos.css` | Estilos |

## Créditos

Código base do site oficial de pré-matrícula da CGCC/UFCG.
