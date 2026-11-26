    const chat = document.getElementById("chat");
    const form = document.getElementById("form");
    const texto = document.getElementById("texto");
    const enviar = document.getElementById("enviar");

    // Historial que se envía al servidor
    const historial = [];

    function agregar(clase, contenido) {
      const div = document.createElement("div");
      div.className = "msg " + clase;
      div.textContent = contenido; // textContent evita inyectar HTML
      chat.appendChild(div);
      chat.scrollTop = chat.scrollHeight;
      return div;
    }

    agregar("assistant", "¡Hola! Soy tu asistente de Historia del Perú. ¿Qué quieres saber?");

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const pregunta = texto.value.trim();
      if (!pregunta) return;

      agregar("user", pregunta);
      historial.push({ role: "user", content: pregunta });
      texto.value = "";
      enviar.disabled = true;
      texto.disabled = true;

      const pensando = agregar("assistant pensando", "Pensando...");

      try {
        const resp = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ messages: historial }),
        });
        const data = await resp.json();
        pensando.remove();

        if (!resp.ok) throw new Error(data.error || "Error del servidor");

        agregar("assistant", data.reply);
        historial.push({ role: "assistant", content: data.reply });
      } catch (err) {
        pensando.remove();
        historial.pop(); // quita la pregunta que falló para no desordenar el historial
        agregar("error", err.message);
      } finally {
        enviar.disabled = false;
        texto.disabled = false;
        texto.focus();
      }
    });
