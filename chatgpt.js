import "dotenv/config"; //npm install openai dotenv express
import OpenAI from "openai";
import express from "express";

//Accesos (lectura .env)
const endpoint = process.env.AZURE_ENDPOINT;
const deploymentName = process.env.AZURE_DEPLOYMENT;
const apiKey = process.env.AZURE_API_KEY;
const port = process.env.PORT || 3000;

//Validación de accesos
if (!endpoint || !deploymentName || !apiKey) {
  console.error("Faltan variables en el archivo .env (AZURE_ENDPOINT, AZURE_DEPLOYMENT, AZURE_API_KEY)");
  process.exit(1);
}

//Construir objeto del SDK OPENAI
const openai = new OpenAI({
  baseURL: endpoint,
  apiKey: apiKey
});

//Contexto del asistente
const CONTEXTO =
  'Eres un asistente experto en "Historia del Perú": culturas preincaicas (Caral, Chavín, Nazca, Moche), ' +
  "el Tahuantinsuyo, la conquista y el virreinato, la independencia, la República, la Guerra del Pacífico " +
  "y el Perú contemporáneo. Responde en español de forma clara y breve, con fechas y datos concretos. " +
  "Si la pregunta no es de Historia del Perú, responde amablemente que solo puedes ayudar con ese tema. " +
  "Si no estás seguro de un dato, dilo en lugar de inventarlo.";

const MAX_MENSAJES = 20; //límite del historial que se envía al modelo

//Servidor web (interfaz en la carpeta public)
const app = express();
app.use(express.json({ limit: "100kb" }));
app.use(express.static("public", { index: "inicio.html" }));

app.post("/api/chat", async (req, res) => {
  const { messages } = req.body ?? {};

  if (!Array.isArray(messages) || messages.length === 0) {
    return res.status(400).json({ error: "Se requiere un arreglo 'messages'." });
  }

  //Solo se aceptan roles user/assistant; el contexto lo pone el servidor
  const historial = messages
    .filter((m) => m && ["user", "assistant"].includes(m.role) && typeof m.content === "string" && m.content.trim() !== "")
    .slice(-MAX_MENSAJES)
    .map((m) => ({ role: m.role, content: m.content }));

  if (historial.length === 0) {
    return res.status(400).json({ error: "No hay mensajes válidos." });
  }

  try {
    //instrucciones      : contexto
    //input              : historial de la conversación
    //max_output_tokens  : cantidad máxima de tokens
    //text               : extensión del texto
    //reasoning          : razonamiento (tiempo)
    const result = await openai.responses.create({
      model: deploymentName,
      instructions: CONTEXTO,
      input: historial,
      max_output_tokens: 1500,
      text: { verbosity: "low" },
      reasoning: { effort: "low" }
    });

    console.log("Tokens utilizados: ", result.usage);
    res.json({ reply: result.output_text });
  } catch (err) {
    console.error("Error al llamar al modelo:", err.message);
    res.status(500).json({ error: "No se pudo obtener respuesta del modelo." });
  }
});

app.listen(port, () => {
  console.log(`Servidor en http://localhost:${port}`);
});