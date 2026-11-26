import "dotenv/config"; //npm install openai dotenv
import OpenAI from "openai";
import fs from "node:fs" //file system

/* Analisis de archivo utilizando modelo chatgpt 5.4-mini*/
//Accesos (lectura .env)
const endpoint = process.env.AZURE_ENDPOINT
const deploymentName = process.env.AZURE_DEPLOYMENT || "gpt-5.4-mini"
const apiKey = process.env.AZURE_API_KEY

//Validación de accesos
if (!endpoint || !apiKey) {
  console.error("Faltan variables en el archivo .env (AZURE_ENDPOINT, AZURE_API_KEY)")
  process.exit(1)
}

const openai = new OpenAI({
  baseURL: endpoint,
  apiKey: apiKey
})

//acceder al archivo que analizaremos
const imagenBase64 = fs.readFileSync("factura.png").toString("base64")

const res = await openai.responses.create({
  model: deploymentName,
  instructions: "Responde siempre en español",
  input: [
    {
      role: "user",
      content: [
        {type: "input_text", text:"¿que dice este documento ?, retorna los datos del cliente y el total de la factura"},
        { type: "input_image", image_url: `data:image/png;base64,${imagenBase64}` }  
      ]
    }
  ]
})

console.log(res.output_text)