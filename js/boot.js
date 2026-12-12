/* Executa antes da pintura (script externo: a CSP proíbe scripts inline). */
document.documentElement.classList.add("js");
if (/[?&]still\b/.test(location.search)) document.documentElement.classList.add("still");
