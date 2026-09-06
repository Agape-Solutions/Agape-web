API_URL = "http://localhost:8080";

const tabelaPacientes = document.getElementById("tabelaPacientes");
const hospital = document.getElementById("hospital");
const ra = document.getElementById("ra");
const nomePaciente = document.getElementById("nomePaciente");
const dataNascimento = document.getElementById("dataNascimento");
const especialidade = document.getElementById("especialidade");
const dataInternacao = document.getElementById("dataInternacao");
const dataInternacaoUci = document.getElementById("dataInternacaoUci");
const hipoteseDiagnostica = document.getElementById("hipoteseDiagnostica");
const pacienteMessage = document.getElementById("pacienteMessage");
const btnCadastrarPaciente = document.getElementById("btnCadastrarPaciente");

window.onload = function() {
    carregarPacientes();
}

function carregarPacientes() {
    try {
        fetch(`${API_URL}/pacientes`)
        .then(response => {
            if(!response.ok) {
                console.error("Erro ao buscar pacientes.")
                return;
            }
            return response.json();
        })
        .then(pacientes => {
            tabelaPacientes.innerHTML = "";

            for(i = 0; i < pacientes.length; i++) {
                const paciente = pacientes[i];

                const linha = document.createElement("tr");

                linha.innerHTML = `
                <td>${paciente.nome_paciente}</td>
                <td>${paciente.ra}</td>
                <td>${paciente.data_nascimento}</td>
                <td>${paciente.data_internacao || "-"}</td>
                <td>${paciente.data_internacao_uci || "-"}</td>
                <td>${paciente.hipotese_diagnostica}</td>
                <td>${paciente.especialidade}</td>
                `
                tabelaPacientes.appendChild(linha);
            }
        })
    } catch (error) {
        console.error("Não foi possivel se conectar ao servidor.")
    }
}

function abrirModalPaciente() {
    document
        .getElementById("pacienteModal")
        .classList.add("active");

    document.body.style.overflow = "hidden";

    carregarSelect()
}

function fecharModalPaciente() {
    document
        .getElementById("pacienteModal")
        .classList.remove("active");

    document.body.style.overflow = "";
}

function carregarSelect() {
    try {
        fetch(`${API_URL}/hospitais`)
        .then(response => {
            if(!response.ok) {
        mostrarErroPaciente("Não foi possível obter os dados.");
            }
        return response.json();
        }) .then(hospitais => {
            for(i = 0; i < hospitais.length; i++) {
                const opt = new Option(hospitais[i].nome_hospital, hospitais[i].id_hospital);
                hospital.add(opt);
            }
        })
    }catch (error) {
    mostrarErroPaciente("Não foi possivel se conectar ao servidor.")
    return false;
}
}

function cadastrarPaciente() {
    if (!validarPaciente()) {
        return;
    }

    const paciente = {
    id_hospital: Number(hospital.value),
    ra: ra.value.trim(),
    nome_paciente: nomePaciente.value.trim(),
    data_nascimento: dataNascimento.value,
    data_internacao: dataInternacao.value || null,
    data_internacao_uci: dataInternacaoUci.value || null,
    hipotese_diagnostica: hipoteseDiagnostica.value.trim(),
    especialidade: especialidade.value.trim()
    };


try {
    btnCadastrarPaciente.classList.add("loading");
    btnCadastrarPaciente.disabled = true;

    fetch(`${API_URL}/pacientes`, {
        method: "POST",
        headers: {
        'Content-Type': 'application/json'
    },
    body: JSON.stringify(paciente)
    })
    .then(response => {
    if(response.status === 400) {
        mostrarErroPaciente("Informações inválidas.");
        return;
    }

    if(response.status === 409) {
        mostrarErroPaciente("Paciente já cadastrado.");
        return;
    }

    if(!response.ok) {
        mostrarErroPaciente("Não foi possível realizar o cadastro.");
        return;
    }

    return response.json();
}).then(paciente => {
    setTimeout(() => {
        fecharModalPaciente();
    }, 2000);
})
}catch (error) {
    mostrarErroPaciente("Não foi possivel se conectar ao servidor.")
    return false;
}
    
}

function validarPaciente() {
    limparMensagemPaciente();

    if (!hospital.value) {
        mostrarErroPaciente("Selecione um hospital.");
        return false;
    }

    if (ra.value.trim() === "") {
        mostrarErroPaciente("Informe o RA do paciente.");
        return false;
    }

    if (nomePaciente.value.trim() === "") {
        mostrarErroPaciente("Informe o nome do paciente.");
        return false;
    }

    if (!dataNascimento.value) {
        mostrarErroPaciente("Informe a data de nascimento.");
        return false;
    }

    const nascimento = new Date(dataNascimento.value);
    const hoje = new Date();

    nascimento.setHours(0, 0, 0, 0);
    hoje.setHours(0, 0, 0, 0);

    if (nascimento > hoje) {
        mostrarErroPaciente("A data de nascimento não pode estar no futuro.");
        return false;
    }

    if (especialidade.value.trim() === "") {
        mostrarErroPaciente("Informe a especialidade.");
        return false;
    }

    if (hipoteseDiagnostica.value.trim() === "") {
        mostrarErroPaciente("Informe a hipótese diagnóstica.");
        return false;
    }

    if (dataInternacao.value) {
        const internacao = new Date(dataInternacao.value);

        if (internacao < nascimento) {
            mostrarErroPaciente(
                "A internação hospitalar não pode ser anterior ao nascimento."
            );
            return false;
        }
    }

    if (dataInternacaoUci.value) {
        const internacaoUci = new Date(dataInternacaoUci.value);

        if (internacaoUci < nascimento) {
            mostrarErroPaciente(
                "A internação na UCI não pode ser anterior ao nascimento."
            );
            return false;
        }

        if (
            dataInternacao.value &&
            internacaoUci < new Date(dataInternacao.value)
        ) {
            mostrarErroPaciente(
                "A internação na UCI não pode ser anterior à internação hospitalar."
            );
            return false;
        }
    }

    return true;
}

function mostrarErroPaciente(texto) {
    pacienteMessage.textContent = texto;
    pacienteMessage.className = "modal-message error show";
}

function mostrarSucessoPaciente(texto) {
    pacienteMessage.textContent = texto;
    pacienteMessage.className = "modal-message success show";
}

function limparMensagemPaciente() {
    pacienteMessage.textContent = "";
    pacienteMessage.className = "modal-message";
}