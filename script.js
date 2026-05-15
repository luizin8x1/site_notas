let materias = [];
let materiaSelecionada = null;

// Carregar dados do localStorage
function carregarDados() {
    const dados = localStorage.getItem('materias-notas');
    if (dados) {
        materias = JSON.parse(dados);
        renderizarMaterias();
        if (materias.length > 0) {
            selecionarMateria(materias[0].id);
        }
    } else {
        renderizarEstadoVazio();
    }
}

// Salvar dados no localStorage
function salvarDados() {
    localStorage.setItem('materias-notas', JSON.stringify(materias));
}

// Mostrar/Esconder formulário de nova matéria
function mostrarFormMateria() {
    document.getElementById('formNovaMateria').classList.remove('hidden');
    document.getElementById('nomeMateria').focus();
}

function esconderFormMateria() {
    document.getElementById('formNovaMateria').classList.add('hidden');
    document.getElementById('nomeMateria').value = '';
    document.getElementById('notaEtapa').value = '35';
    document.getElementById('notaMinima').value = '';
}

// Adicionar matéria
function adicionarMateria() {
    const nome = document.getElementById('nomeMateria').value.trim();
    const notaEtapa = parseFloat(document.getElementById('notaEtapa').value);
    const notaMinima = parseFloat(document.getElementById('notaMinima').value) / 100;

    if (!nome) {
        alert('Digite o nome da matéria');
        return;
    }

    const novaMateria = {
    id: Date.now().toString(),
    nome,
    notaEtapa,
    notaMinima,
    avaliacoes: []
    };

    materias.push(novaMateria);
    salvarDados();
    renderizarMaterias();
    selecionarMateria(novaMateria.id);
    esconderFormMateria();
}

// Remover matéria
function removerMateria(id) {
    if (confirm('Tem certeza que deseja remover esta matéria?')) {
        materias = materias.filter(m => m.id !== id);
        salvarDados();
        renderizarMaterias();
        if (materiaSelecionada === id) {
            materiaSelecionada = null;
            renderizarEstadoVazio();
        }
    }
}

// Selecionar matéria
function selecionarMateria(id) {
    materiaSelecionada = id;
    renderizarMaterias();
    renderizarDetalhes();
}

// Calcular estatísticas
function calcularEstatisticas(materia) {
    const pesoTotal = materia.avaliacoes.reduce((acc, av) => acc + av.peso, 0);
    const faltamCadastrar = pesoTotal < materia.notaEtapa;
    const notaObtida = materia.avaliacoes.reduce((acc, av) => acc + (av.nota || 0), 0);
    const pesoRestante = materia.avaliacoes
        .filter(av => av.nota === undefined || av.nota === null || av.nota === '')
        .reduce((acc, av) => acc + av.peso, 0);

    const precisaParaPassar = Math.max(
        0,
        (materia.notaEtapa * materia.notaMinima) - notaObtida
    ); ///certo
    const restante = materia.notaEtapa - notaObtida;
    const porcentagemAtual = materia.notaEtapa > 0 ? (notaObtida / materia.notaEtapa) * 100 : 0;
    
    let chanceDePassar = 0;

    if (notaObtida <= 0) {
        chanceDePassar = 0;
    } else if (precisaParaPassar <= 0) {
        chanceDePassar = 100;
    } else if (precisaParaPassar > restante) {
        chanceDePassar = 0;
    } else {
        chanceDePassar = ((restante - precisaParaPassar) / restante) * 100;
    }

    return {
    pesoTotal,
    notaObtida,
    pesoRestante,
    precisaParaPassar,
    restante,
    porcentagemAtual,
    faltamCadastrar,
    chanceDePassar,
    jaPassou: precisaParaPassar <= 0
    };
    }

// Renderizar lista de matérias
function renderizarMaterias() {
    const lista = document.getElementById('listaMaterias');

    if (materias.length === 0) {
        lista.innerHTML = '<p class="empty-state">Nenhuma matéria adicionada.<br>Clique em + para começar!</p>';
        return;
    }

    lista.innerHTML = materias.map(materia => {
        const stats = calcularEstatisticas(materia);
        const ativo = materiaSelecionada === materia.id ? 'active' : '';
        const passou = stats.jaPassou ? 'passou' : '';

        return `
            <div class="materia-item ${ativo}" onclick="selecionarMateria('${materia.id}')">
                <div class="materia-info">
                    <div class="materia-nome">${materia.nome}</div>
                    <div class="materia-pontos">${stats.notaObtida.toFixed(1)} / ${stats.pesoTotal} pts</div>
                    <div class="progress-bar">
                        <div class="progress-fill ${passou}" style="width: ${Math.min(100, stats.porcentagemAtual)}%"></div>
                    </div>
                </div>
                <button class="btn btn-danger btn-small" onclick="event.stopPropagation(); removerMateria('${materia.id}')">🗑️</button>
            </div>
        `;
    }).join('');
}

// Renderizar detalhes da matéria
function renderizarDetalhes() {
    const conteudo = document.getElementById('conteudoPrincipal');
    const materia = materias.find(m => m.id === materiaSelecionada);

    if (!materia) {
        renderizarEstadoVazio();
        return;
    }

    const stats = calcularEstatisticas(materia);

    let corPrecisa = 'orange';
    if (stats.precisaParaPassar <= 0) corPrecisa = 'green';
    else if (stats.precisaParaPassar > stats.pesoRestante) corPrecisa = 'red';

    conteudo.innerHTML = `
        <div class="stats-grid">
            <div class="stat-card ${stats.jaPassou ? 'green' : 'blue'}">
                <div class="stat-label">🏆 Nota Atual</div>
                <div class="stat-value">${stats.notaObtida >= materia.notaEtapa ? `Nota Máxima 🎉🎉` : stats.notaObtida.toFixed(1)}</div>
                <div class="stat-detail"> ${stats.notaObtida >= materia.notaEtapa ? '' : `de ${materia.notaEtapa} pontos` } </div>
            </div>

            <div class="stat-card ${corPrecisa}">
                <div class="stat-label">📈 Precisa para Passar</div>
                <div class="stat-value">${stats.precisaParaPassar <= 0 ? '✓' : stats.precisaParaPassar.toFixed(1)}</div>
                <div class="stat-detail">${stats.precisaParaPassar <= 0 ? 'Já passou!' : `de ${stats.restante.toFixed(1)} restantes`}</div>
            </div>

            <div class="stat-card purple">
                <div class="stat-label">📊 Chance de Passar</div>
                <div class="stat-value">${stats.faltamCadastrar ? '...' : stats.chanceDePassar.toFixed(0) + '%'}</div>
                <div class="stat-detail">
                    ${stats.faltamCadastrar
                        ? 'Falta cadastrar notas'
                        : stats.chanceDePassar === 100
                            ? 'Garantido!'
                            : stats.chanceDePassar === 0
                                ? 'Impossível'
                                : 'Com notas máximas'}
                </div>
            </div>
        </div>

        <div class="card">
            <div class="card-header">
                <h2 class="card-title">Avaliações</h2>
                <button class="btn" onclick="mostrarFormAvaliacao()">+</button>
            </div>

            <div id="formNovaAvaliacao" class="hidden form-inline" style="margin-bottom: 15px;">
                <div class="form-group" style="flex: 1;">
                    <input type="text" id="nomeAvaliacao" placeholder="Nome da avaliação">
                </div>
                <div class="form-group" style="width: 100px;">
                    <input type="number" id="pesoAvaliacao" placeholder="Peso" value="10" step="0.1" min="0.1">
                </div>
                <button class="btn" onclick="adicionarAvaliacao()">OK</button>
                <button class="btn btn-secondary" onclick="esconderFormAvaliacao()">✕</button>
            </div>

            <div id="listaAvaliacoes"></div>
        </div>
    `;

    renderizarAvaliacoes();
}

// Renderizar estado vazio
function renderizarEstadoVazio() {
    const conteudo = document.getElementById('conteudoPrincipal');
    conteudo.innerHTML = `
        <div class="card empty-state">
            <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"/>
            </svg>
            <h2 style="font-size: 1.5rem; color: #6b7280; margin-bottom: 10px;">Selecione uma matéria</h2>
            <p>Escolha uma matéria na lista ao lado ou adicione uma nova para começar</p>
        </div>
    `;
}

// Mostrar/Esconder formulário de avaliação
function mostrarFormAvaliacao() {
    document.getElementById('formNovaAvaliacao').classList.remove('hidden');
    document.getElementById('nomeAvaliacao').focus();
}

function esconderFormAvaliacao() {
    document.getElementById('formNovaAvaliacao').classList.add('hidden');
    document.getElementById('nomeAvaliacao').value = '';
    document.getElementById('pesoAvaliacao').value = '10';
}

// Adicionar avaliação
function adicionarAvaliacao() {
    const nome = document.getElementById('nomeAvaliacao').value.trim();
    const peso = parseFloat(document.getElementById('pesoAvaliacao').value);

    if (!nome) {
        alert('Digite o nome da avaliação');
        return;
    }

    if (peso <= 0) {
        alert('O peso deve ser maior que zero');
        return;
    }

    const materia = materias.find(m => m.id === materiaSelecionada);
    materia.avaliacoes.push({
        id: Date.now().toString(),
        nome,
        peso,
        nota: null
    });

    salvarDados();
    renderizarDetalhes();
    renderizarMaterias();
    esconderFormAvaliacao();
}

// Atualizar nota
function atualizarNota(avaliacaoId, valor) {
    const materia = materias.find(m => m.id === materiaSelecionada);
    const avaliacao = materia.avaliacoes.find(av => av.id === avaliacaoId);

    if (valor === '') {
        avaliacao.nota = null;
    } else {
        const nota = parseFloat(valor);
        avaliacao.nota = Math.min(avaliacao.peso, Math.max(0, nota));
    }

    salvarDados();
    renderizarDetalhes();
    renderizarMaterias();
}

// Remover avaliação
function removerAvaliacao(avaliacaoId) {
    const materia = materias.find(m => m.id === materiaSelecionada);
    materia.avaliacoes = materia.avaliacoes.filter(av => av.id !== avaliacaoId);
    salvarDados();
    renderizarDetalhes();
    renderizarMaterias();
}

// Renderizar avaliações
function renderizarAvaliacoes() {
    const lista = document.getElementById('listaAvaliacoes');
    const materia = materias.find(m => m.id === materiaSelecionada);

    if (materia.avaliacoes.length === 0) {
        lista.innerHTML = '<p class="empty-state" style="padding: 40px 20px;">Nenhuma avaliação adicionada.<br>Clique em + para adicionar!</p>';
        return;
    }

    lista.innerHTML = materia.avaliacoes.map(av => `
        <div class="avaliacao-item">
            <div class="avaliacao-info">
                <div class="avaliacao-nome">${av.nome}</div>
                <div class="avaliacao-peso">Valor: ${av.peso} pontos</div>
            </div>
            <div class="avaliacao-input-group">
                <input
                    type="number"
                    min="0"
                    max="${av.peso}"
                    step="0.1"
                    value="${av.nota !== null && av.nota !== undefined ? av.nota : ''}"
                    placeholder="Nota"
                    onchange="atualizarNota('${av.id}', this.value)"
                >
                <span style="color: #6b7280;">/ ${av.peso}</span>
                <button class="btn btn-danger btn-small" onclick="removerAvaliacao('${av.id}')">🗑️</button>
            </div>
        </div>
    `).join('');
}

// Inicializar
carregarDados();
