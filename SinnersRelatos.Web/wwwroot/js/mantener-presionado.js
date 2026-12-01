// Mantener presionado (dedo o mouse) un elemento con data-mantener="<id>" avisa al componente
// .NET registrado, y se anula el click que el navegador dispara al soltar: así un toque normal
// sigue haciendo lo de siempre y el gesto largo hace otra cosa. Se resuelve aquí, en el
// navegador, para que responda al instante aunque la conexión con el servidor vaya lenta.
window.mantenerPresionado = (() => {
    const ESPERA_MS = 500;
    // Si el dedo se mueve más que esto, se asume que el usuario está desplazando la pantalla.
    const TOLERANCIA_PX = 10;

    let componente = null;
    let temporizador = null;
    let inicio = null;
    let disparado = false;

    function cancelar() {
        clearTimeout(temporizador);
        temporizador = null;
    }

    document.addEventListener("pointerdown", e => {
        const elemento = e.target.closest("[data-mantener]");
        if (!elemento || !componente || e.button > 0)
            return;

        disparado = false;
        inicio = { x: e.clientX, y: e.clientY };
        temporizador = setTimeout(() => {
            disparado = true;
            componente.invokeMethodAsync("OnMantenerPresionado", Number(elemento.dataset.mantener));
        }, ESPERA_MS);
    });

    document.addEventListener("pointermove", e => {
        if (temporizador && inicio && Math.hypot(e.clientX - inicio.x, e.clientY - inicio.y) > TOLERANCIA_PX)
            cancelar();
    });

    document.addEventListener("pointerup", cancelar);
    document.addEventListener("pointercancel", cancelar);

    // En captura sobre window: corre antes que los manejadores de Blazor y les corta el click.
    window.addEventListener("click", e => {
        if (disparado && e.target.closest("[data-mantener]")) {
            e.stopPropagation();
            e.preventDefault();
            disparado = false;
        }
    }, true);

    // En celulares, mantener presionado abre el menú contextual del navegador: se evita ahí.
    document.addEventListener("contextmenu", e => {
        if (e.target.closest("[data-mantener]"))
            e.preventDefault();
    });

    return {
        registrar: referencia => { componente = referencia; },
        liberar: () => { componente = null; cancelar(); }
    };
})();
