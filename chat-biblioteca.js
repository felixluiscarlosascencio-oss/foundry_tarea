
import "dotenv/config";
import OpenAI from "openai";
import readline from "node:readline/promises";

const openai = new OpenAI({
  baseURL: process.env.AZURE_ENDPOINT,
  apiKey: process.env.AZURE_API_KEY
});

const modelo = process.env.OPENAI_MODEL || "gpt-5.4-mini";

const clientes = [
  { dni: "61060206", nombre: "Felix Ascencio Magallanes", deuda: 800 },
  { dni: "61060207", nombre: "Diego Aramys Barrios", deuda: 12 },
  { dni: "62060206", nombre: "Brayan Alexis", deuda: 56.50 }
];

// CONSULTAR DEUDA
function consultarDeuda({ dni }) {
  const cliente = clientes.find(c => c.dni === dni);

  if (!cliente)
    return { error: "Cliente no registrado" };

  return {
    nombre: cliente.nombre,
    dni: cliente.dni,
    deuda: cliente.deuda,
    mensaje: cliente.deuda === 0
      ? "No tiene deudas pendientes"
      : `Debe S/ ${cliente.deuda.toFixed(2)}`
  };
}

// PAGAR DEUDA
function pagarDeuda({ dni, monto }) {
  const cliente = clientes.find(c => c.dni === dni);

  if (!cliente)
    return { error: "Cliente no registrado" };

  if (cliente.deuda <= 0)
    return { error: "No tiene deudas pendientes" };

  if (!Number.isFinite(monto) || monto <= 0)
    return { error: "Ingrese un monto válido" };

  if (monto > cliente.deuda)
    return { error: "El monto supera la deuda actual" };

  cliente.deuda = Number((cliente.deuda - monto).toFixed(2));

  return {
    exito: true,
    nombre: cliente.nombre,
    pagado: monto,
    deudaRestante: cliente.deuda
  };
}

// FUNCIONES DISPONIBLES PARA LA IA
const funciones = { consultarDeuda, pagarDeuda };

const tools = [
  {
    type: "function",
    name: "consultarDeuda",
    description: "Verifica si el cliente existe por su DNI y consulta su deuda actual. Debe llamarse siempre que el usuario proporcione un DNI antes de mostrar opciones.",
    parameters: {
      type: "object",
      properties: {
        dni: { type: "string" }
      },
      required: ["dni"],
      additionalProperties: false
    },
    strict: true
  },
  {
    type: "function",
    name: "pagarDeuda",
    description: "Registrar un pago después de confirmar el monto con el cliente",
    parameters: {
      type: "object",
      properties: {
        dni: { type: "string" },
        monto: { type: "number" }
      },
      required: ["dni", "monto"],
      additionalProperties: false
    },
    strict: true
  }
];

// CONVERSACIÓN CON OPENAI
let historial = null;

async function preguntar(mensaje) {
  let entrada = mensaje;

  for (let i = 0; i < 5; i++) {
    const respuesta = await openai.responses.create({
      model: modelo,
      instructions: `
        Eres un asistente de cobranzas.
        1. Saluda y solicita el DNI del cliente antes de ofrecer cualquier opción.
        2. Cuando el usuario ingrese un DNI, llama PRIMERO a consultarDeuda con ese DNI para verificar si existe.
        3. Si consultarDeuda devuelve { error: "Cliente no registrado" }:
            - NO ofrezcas las opciones de consultar o pagar deuda.
            - Informa que el DNI no está registrado y pide que ingrese un DNI válido.
        4. Solo si el cliente existe, salúdalo por su nombre y ofrece las dos opciones: (1) Consultar deuda o (2) Pagar deuda.
        5. Antes de ejecutar pagarDeuda, pide confirmación explícita del monto exacto.
        6. Responde siempre en español.
      `,
      input: entrada,
      previous_response_id: historial || undefined,
      tools
    });

    historial = respuesta.id;

    const llamadas = respuesta.output.filter(
      item => item.type === "function_call"
    );

    if (llamadas.length === 0)
      return respuesta.output_text;

    entrada = llamadas.map(llamada => {
      const datos = JSON.parse(llamada.arguments);
      const resultado = funciones[llamada.name](datos);

      console.log("Resultado:", resultado);

      return {
        type: "function_call_output",
        call_id: llamada.call_id,
        output: JSON.stringify(resultado)
      };
    });
  }

  return "No se pudo completar la operación.";
}

// INICIO DEL PROGRAMA
const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

console.log(" SISTEMA DE COBRANZAS Y PAGOS ");
console.log("Escribe salir para terminar.\n");

while (true) {
  const mensaje = await rl.question("Tu: ");

  if (mensaje.toLowerCase().trim() === "salir")
    break;

  if (!mensaje.trim())
    continue;

  try {
    const respuesta = await preguntar(mensaje);
    console.log("\nAsistente:", respuesta, "\n");
  } catch (error) {
    console.log("Error:", error.message);
  }
}

rl.close();