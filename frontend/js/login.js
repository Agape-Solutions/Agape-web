API_URL = "http://localhost:8080/usuarios";

function validarUser() {

    const email = document.getElementById("email").value;
    const senha_hash = document.getElementById("password").value;

    const button = document.getElementById("loginButton");
    const message = document.getElementById("loginMessage");

    limparMensagem();

    if(email.trim() === "") {
        mostrarErro("Informe seu e-mail para continuar.")
        return;
    }

    if(!email.includes("@")) {
        mostrarErro("Digite um e-mail válido.")
        return;
    }

    if(senha_hash.trim() === "") {
        mostrarErro("Informe sua senha para continuar.")
        return;
    }

try {
    button.classList.add("loading");
    button.disabled = true;

    fetch(`${API_URL}/login`, {
    method: "POST",
    headers: {
        'Content-Type': 'application/json'
    },
    body: JSON.stringify({email, senha_hash}),
})

.then(response => {
    if(response.status === 401) {
        mostrarErro("E-mail ou senha inválidos.");
        restaurarBotao();
        return;
    }

    if(response.status === 404) {
        mostrarErro("Usuário não encontrado.");
        restaurarBotao();
        return;
    }

    if(!response.ok) {
        mostrarErro("Não foi possível realizar o login.");
        restaurarBotao();
        return;
    }

    return response.json();
})
.then(usuario => {
    console.log(usuario)

    sessionStorage.setItem("id", JSON.stringify(usuario.id_usuario));
    sessionStorage.setItem("usuario", JSON.stringify(usuario.nome));
    sessionStorage.setItem("email", JSON.stringify(usuario.email));
    sessionStorage.setItem("cargo", JSON.stringify(usuario.cargo));

    setTimeout(() => {
        window.location.href = "crud.html";
    }, 2000);
})

} catch (error) {
    mostrarErro("Não foi possivel se conectar ao servidor.")
    restaurarBotão();
}
    

function restaurarBotao() {
        button.classList.remove("loading");
        button.disabled = false;
    }

function mostrarErro(texto) {
        message.textContent = texto;
        message.className = "login-message error show";
    }

function mostrarSucesso(texto) {
        message.textContent = texto;
        message.className = "login-message success show";
    }

function limparMensagem() {
        message.textContent = "";
        message.className = "login-message";
    }

}


